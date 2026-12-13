import { describe, expect, it } from "bun:test";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  HERO_ARYTHEA,
  HERO_GOLDYX,
  HERO_TOVAK,
  SCENARIO_FULL_CONQUEST_2P,
  SCENARIO_FULL_CONQUEST_3P,
} from "@mage-knight/shared";
import { mountInDom, setClipboardMock } from "./helpers/domTestHarness";
import { mountGameProviderHarness } from "./helpers/gameProviderTestHarness";
import {
  ERR_GAME_ALREADY_STARTED,
  ERR_GAME_FULL,
  ERR_GAME_NOT_FOUND,
  ERR_HERO_ALREADY_TAKEN,
  ERR_HERO_NOT_AVAILABLE,
  LOBBY_STATUS_LOBBY,
  LOBBY_STATUS_STARTED,
  OnlineRoomApiError,
  buildGamePath,
  buildShareableGameUrl,
  clearOnlineSession,
  createOnlineRoom,
  extractGameIdFromPath,
  fetchOnlineRoomLobby,
  formatOnlineError,
  joinOnlineRoom,
  loadOnlineSession,
  parseGameCodeInput,
  saveOnlineSession,
  type ConnectionStatus,
  type LobbySlot,
  type LobbyState,
} from "../src/rust";
import { SERVER_MSG_LOBBY_UPDATE } from "../src/rust/types";
import {
  JoinGame,
  LobbyScreen,
  MainMenu,
  SETUP_MODE_CREATE_ONLINE,
  SetupScreen,
} from "../src/components/Setup";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("online room URL and code helpers", () => {
  it("extracts normalized game IDs from /game/<id> paths", () => {
    expect(extractGameIdFromPath("/game/abc123")).toBe("ABC123");
    expect(extractGameIdFromPath("/game/XYZ789/")).toBe("XYZ789");
    expect(extractGameIdFromPath("/")).toBeNull();
    expect(extractGameIdFromPath("/game/")).toBeNull();
    expect(extractGameIdFromPath("/other/abc123")).toBeNull();
  });

  it("parses raw codes and shareable URLs", () => {
    expect(parseGameCodeInput("abc123")).toBe("ABC123");
    expect(parseGameCodeInput("  k9m2pq  ")).toBe("K9M2PQ");
    expect(parseGameCodeInput("http://localhost:3000/game/ab34cd?serverUrl=ws://localhost:3030/ws")).toBe(
      "AB34CD"
    );
    expect(parseGameCodeInput("/game/xyz123")).toBe("XYZ123");
    expect(parseGameCodeInput("")).toBeNull();
    expect(parseGameCodeInput("not a valid code!")).toBeNull();
  });

  it("builds game paths and shareable URLs preserving serverUrl overrides", () => {
    expect(buildGamePath("abc123")).toBe("/game/ABC123");
    expect(buildGamePath("abc123", "?serverUrl=ws%3A%2F%2F127.0.0.1%3A3031%2Fws")).toBe(
      "/game/ABC123?serverUrl=ws%3A%2F%2F127.0.0.1%3A3031%2Fws"
    );
    expect(buildShareableGameUrl("abc123", "http://localhost:3000")).toBe(
      "http://localhost:3000/game/ABC123"
    );
  });
});

describe("online session storage", () => {
  it("saves, loads, and clears per-game session credentials", () => {
    const storage = createMemoryStorage();
    saveOnlineSession(
      {
        gameId: "abc123",
        playerId: "player_0",
        sessionToken: "secret_tok",
      },
      storage
    );

    expect(loadOnlineSession("ABC123", storage)).toEqual({
      gameId: "ABC123",
      playerId: "player_0",
      sessionToken: "secret_tok",
    });

    clearOnlineSession("abc123", storage);
    expect(loadOnlineSession("ABC123", storage)).toBeNull();
  });
});

describe("online room HTTP API", () => {
  const sampleLobby: LobbyState = {
    gameId: "ABC123",
    scenarioId: SCENARIO_FULL_CONQUEST_2P,
    playerCount: 2,
    status: LOBBY_STATUS_LOBBY,
    slots: [
      { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
      { playerId: null, heroId: null, ready: false },
    ],
  };

  it("creates, fetches, and joins rooms via HTTP", async () => {
    const calls: Array<{ url: string; method: string; body?: string }> = [];
    const mockFetch: typeof fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";
      calls.push({
        url,
        method,
        body: typeof init?.body === "string" ? init.body : undefined,
      });

      if (url.endsWith("/games") && method === "POST") {
        return new Response(
          JSON.stringify({
            gameId: "ABC123",
            playerId: "player_0",
            sessionToken: "tok_0",
            lobby: sampleLobby,
          }),
          { status: 201 }
        );
      }
      if (url.endsWith("/games/ABC123") && method === "GET") {
        return new Response(JSON.stringify({ lobby: sampleLobby }), { status: 200 });
      }
      if (url.endsWith("/games/ABC123/join") && method === "POST") {
        return new Response(
          JSON.stringify({
            gameId: "ABC123",
            playerId: "player_1",
            sessionToken: "tok_1",
            lobby: {
              ...sampleLobby,
              slots: [
                { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
                { playerId: "player_1", heroId: null, ready: false },
              ],
            },
          }),
          { status: 200 }
        );
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;

    const created = await createOnlineRoom(
      "ws://localhost:3030/ws",
      { playerCount: 2, scenarioId: SCENARIO_FULL_CONQUEST_2P, heroId: HERO_ARYTHEA },
      mockFetch
    );
    expect(created.gameId).toBe("ABC123");
    expect(created.playerId).toBe("player_0");

    const lobby = await fetchOnlineRoomLobby("ws://localhost:3030/ws", "abc123", mockFetch);
    expect(lobby.playerCount).toBe(2);

    const joined = await joinOnlineRoom("ws://localhost:3030/ws", "abc123", {}, mockFetch);
    expect(joined.playerId).toBe("player_1");
    expect(joined.sessionToken).toBe("tok_1");

    expect(calls[0]?.url).toBe("http://localhost:3030/games");
    expect(calls[1]?.url).toBe("http://localhost:3030/games/ABC123");
    expect(calls[2]?.url).toBe("http://localhost:3030/games/ABC123/join");
  });

  it("maps structured HTTP errors into OnlineRoomApiError", async () => {
    const errorCodes = [
      { status: 404, error: ERR_GAME_NOT_FOUND, message: "Game not found" },
      { status: 409, error: ERR_GAME_FULL, message: "Room full" },
      { status: 409, error: ERR_GAME_ALREADY_STARTED, message: "Started" },
      { status: 400, error: ERR_HERO_NOT_AVAILABLE, message: "Hero requires expansion" },
    ];

    for (const entry of errorCodes) {
      const mockFetch: typeof fetch = Object.assign(
        async () =>
          new Response(JSON.stringify({ error: entry.error, message: entry.message }), {
            status: entry.status,
          }),
        { preconnect: fetch.preconnect }
      );

      let caught: unknown;
      try {
        await joinOnlineRoom("ws://localhost:3030/ws", "ABC123", {}, mockFetch);
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(OnlineRoomApiError);
      expect((caught as OnlineRoomApiError).code).toBe(entry.error);
      expect((caught as OnlineRoomApiError).message).toBe(formatOnlineError(entry.error));
    }
  });
});

describe("online setup & lobby UI rendering", () => {
  it("renders MainMenu with Solo Game, Create Game, and Join Game", () => {
    const html = renderToStaticMarkup(
      <MainMenu
        onSelectSolo={() => {}}
        onSelectCreate={() => {}}
        onSelectJoin={() => {}}
        onSelectHotseat={() => {}}
      />
    );

    expect(html).toContain("单人游戏");
    expect(html).toContain("创建房间");
    expect(html).toContain("加入房间");
  });

  it("renders SetupScreen in create-online mode with multiplayer scenarios", () => {
    const html = renderToStaticMarkup(
      <SetupScreen
        mode={SETUP_MODE_CREATE_ONLINE}
        onBackToMenu={() => {}}
        onCreateOnlineRoom={() => {}}
      />
    );

    expect(html).toContain("完全征服");
    expect(html).toContain("闪电征服");
    expect(html).not.toContain("初次侦察");
  });

  it("renders JoinGame code entry screen when no lobby is loaded", () => {
    const html = renderToStaticMarkup(
      <JoinGame
        serverUrl="ws://localhost:3030/ws"
        onJoined={() => {}}
        onBackToMenu={() => {}}
      />
    );

    expect(html).toContain("加入房间");
    expect(html).toContain("房间码或邀请链接");
    expect(html).toContain("查找房间");
  });

  it("renders JoinGame hero picker with taken hero disabled", () => {
    const lobby: LobbyState = {
      gameId: "ABC123",
      scenarioId: SCENARIO_FULL_CONQUEST_2P,
      playerCount: 2,
      status: LOBBY_STATUS_LOBBY,
      slots: [
        { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
        { playerId: null, heroId: null, ready: false },
      ],
    };

    const html = renderToStaticMarkup(
      <JoinGame
        serverUrl="ws://localhost:3030/ws"
        initialLobby={lobby}
        onJoined={() => {}}
        onBackToMenu={() => {}}
      />
    );

    expect(html).toContain("ABC123");
    expect(html).toContain("艾丽丝娅");
    expect(html).toContain("玩家 1");
    expect(html).toContain("玩家 2（你）");
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(1);
  });

  describe("picking a hero to join with", () => {
    const lobbyWith = (hostHero: LobbySlot["heroId"]): LobbyState => ({
      gameId: "ABC123",
      scenarioId: SCENARIO_FULL_CONQUEST_2P,
      playerCount: 2,
      status: LOBBY_STATUS_LOBBY,
      slots: [
        { playerId: "player_0", heroId: hostHero, ready: true },
        { playerId: null, heroId: null, ready: false },
      ],
    });
    function mountJoin(hostHero: LobbySlot["heroId"]) {
      const dom = mountInDom(
        <JoinGame
          serverUrl="ws://localhost:3030/ws"
          initialLobby={lobbyWith(hostHero)}
          onJoined={() => {}}
          onBackToMenu={() => {}}
        />
      );
      const button = (label: string) =>
        dom.queryAll("button").find((b) => b.textContent?.startsWith(label)) as HTMLButtonElement;
      const mySeat = () => dom.query('.setup-party__seats [aria-current="true"]')?.textContent;
      return { dom, button, mySeat };
    }

    it("only lets a free hero join", () => {
      const { dom, button, mySeat } = mountJoin(HERO_ARYTHEA);
      try {
        act(() => button("艾丽丝娅").click());
        expect(button("加入游戏").disabled).toBe(true);
        expect(mySeat()).toContain("选择英雄");

        act(() => button("戈尔迪克斯").click());
        expect(button("加入游戏").disabled).toBe(false);
        expect(mySeat()).toContain("戈尔迪克斯");
      } finally {
        dom.unmount();
      }
    });

    it("gives up a hero someone else took while joining failed", async () => {
      const { dom, button, mySeat } = mountJoin(HERO_ARYTHEA);
      const origFetch = globalThis.fetch;
      globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) =>
        init?.method === "POST"
          ? Response.json({ error: "Try again." }, { status: 503 })
          : Response.json({ lobby: lobbyWith(HERO_GOLDYX) })) as typeof fetch;
      try {
        act(() => button("戈尔迪克斯").click());
        await act(async () => {
          button("加入游戏").click();
          await new Promise((resolve) => setTimeout(resolve, 0));
        });
        expect(mySeat()).toContain("选择英雄");
        expect(button("加入游戏").disabled).toBe(true);
        expect(dom.query('[role="alert"]')?.textContent).toBe(
          formatOnlineError(ERR_HERO_ALREADY_TAKEN)
        );
      } finally {
        globalThis.fetch = origFetch;
        dom.unmount();
      }
    });

    describe("while the room is watched for other players' picks", () => {
      /** Stands in for the timer, the server and the request time limit. */
      function watchRoom() {
        const original = {
          setInterval: globalThis.setInterval,
          fetch: globalThis.fetch,
          timeout: AbortSignal.timeout,
        };
        const ticks: Array<() => void> = [];
        const requests: Array<(response: Response) => void> = [];
        const timeLimits: AbortController[] = [];
        globalThis.setInterval = ((tick: () => void) =>
          ticks.push(tick)) as unknown as typeof setInterval;
        AbortSignal.timeout = () => {
          const limit = new AbortController();
          timeLimits.push(limit);
          return limit.signal;
        };
        globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((resolve, reject) => {
            requests.push(resolve);
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          })) as unknown as typeof fetch;
        const joining = mountJoin(HERO_ARYTHEA);
        const settle = (change: () => void) =>
          act(async () => {
            change();
            await new Promise((resolve) => setTimeout(resolve, 0));
          });
        return {
          ...joining,
          requests,
          hostSeat: () => joining.dom.query(".setup-party__seats li")?.textContent,
          tick: () => ticks[0]!(),
          answer: (index: number, hostHero: LobbySlot["heroId"]) =>
            settle(() => requests[index]!(Response.json({ lobby: lobbyWith(hostHero) }))),
          runOutOfTime: (index: number) => settle(() => timeLimits[index]!.abort()),
          stop: () => {
            joining.dom.unmount();
            globalThis.setInterval = original.setInterval;
            globalThis.fetch = original.fetch;
            AbortSignal.timeout = original.timeout;
          },
        };
      }

      it("waits for one answer before asking again, so none arrive out of order", async () => {
        const { tick, answer, requests, hostSeat, button, mySeat, stop } = watchRoom();
        try {
          act(() => button("戈尔迪克斯").click());
          tick();
          tick();
          expect(requests).toHaveLength(1);

          await answer(0, HERO_TOVAK);
          expect(hostSeat()).toContain("托瓦克");
          expect(mySeat()).toContain("戈尔迪克斯");

          tick();
          expect(requests).toHaveLength(2);
          await answer(1, HERO_GOLDYX);
          expect(hostSeat()).toContain("戈尔迪克斯");
          expect(mySeat()).toContain("选择英雄");
          expect(button("加入游戏").disabled).toBe(true);
        } finally {
          stop();
        }
      });

      it("gives up on a request that hangs and asks again", async () => {
        const { tick, answer, runOutOfTime, requests, hostSeat, stop } = watchRoom();
        try {
          tick();
          await runOutOfTime(0);
          tick();
          expect(requests).toHaveLength(2);
          await answer(1, HERO_TOVAK);
          expect(hostSeat()).toContain("托瓦克");
        } finally {
          stop();
        }
      });
    });
  });

  it("renders LobbyScreen with all player slots, waiting count, and copy link button", () => {
    const lobby: LobbyState = {
      gameId: "K9M2PQ",
      scenarioId: SCENARIO_FULL_CONQUEST_3P,
      playerCount: 3,
      status: LOBBY_STATUS_LOBBY,
      slots: [
        { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
        { playerId: "player_1", heroId: null, ready: false },
        { playerId: null, heroId: null, ready: false },
      ],
    };

    const html = renderToStaticMarkup(
      <LobbyScreen
        lobby={lobby}
        myPlayerId="player_0"
        connectionStatus="connected"
        errorMessage={null}
        onSelectHero={() => {}}
        onLeave={() => {}}
      />
    );

    expect(html).toContain("K9M2PQ");
    expect(html).toContain("等待 一 名玩家加入");
    expect(html).toContain("复制链接");
    expect(html).toContain("/game/K9M2PQ");
    expect(html).toContain("艾丽丝娅");
    expect(html).toContain("玩家 1");
    expect(html).toContain("玩家 2");
    expect(html).toContain("玩家 3");
    expect(html).toContain("选择英雄");
    expect(html).toContain("空座位");
  });

  it("wires LobbyScreen Copy link through writeToClipboard on success, failure, and reset timer", async () => {
    const lobby: LobbyState = {
      gameId: "K9M2PQ",
      scenarioId: SCENARIO_FULL_CONQUEST_3P,
      playerCount: 3,
      status: LOBBY_STATUS_LOBBY,
      slots: [
        { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
        { playerId: "player_1", heroId: null, ready: false },
        { playerId: null, heroId: null, ready: false },
      ],
    };

    const scheduledTimers: Array<{ fn: () => void; ms: number | undefined }> = [];
    const origSetTimeout = globalThis.setTimeout;
    globalThis.setTimeout = ((fn: () => void, ms?: number) => {
      scheduledTimers.push({ fn, ms });
      return scheduledTimers.length as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout;

    const dom = mountInDom(
      <LobbyScreen
        lobby={lobby}
        myPlayerId="player_0"
        connectionStatus="connected"
        errorMessage={null}
        onSelectHero={() => {}}
        onLeave={() => {}}
      />
    );

    try {
      // Clipboard failure leaves button label at "复制链接" without showing "已复制"
      setClipboardMock(dom.happyWindow, {
        writeText: async () => Promise.reject(new Error("denied")),
      });
      await act(async () => {
        const copyBtn = dom.queryAll("button").find((b) => b.textContent?.trim() === "复制链接");
        expect(copyBtn).toBeDefined();
        copyBtn?.click();
        await Promise.resolve();
      });
      expect(dom.container.textContent).toContain("复制链接");
      expect(dom.container.textContent).not.toContain("已复制");

      // Clipboard success copies share URL, updates label to "已复制", and resets after timer
      let copiedText = "";
      setClipboardMock(dom.happyWindow, {
        writeText: async (text: string) => {
          copiedText = text;
        },
      });
      await act(async () => {
        const copyBtn = dom.queryAll("button").find((b) => b.textContent?.trim() === "复制链接");
        copyBtn?.click();
        await Promise.resolve();
      });
      expect(copiedText).toContain("/game/K9M2PQ");
      expect(dom.container.textContent).toContain("已复制");
      expect(scheduledTimers).toHaveLength(1);
      expect(scheduledTimers[0]?.ms).toBe(2000);

      act(() => {
        scheduledTimers[0]?.fn();
      });
      expect(dom.container.textContent).toContain("复制链接");
      expect(dom.container.textContent).not.toContain("已复制");
    } finally {
      globalThis.setTimeout = origSetTimeout;
      dom.unmount();
    }
  });

  it("explains why a full or started room cannot be joined", () => {
    const fullLobby: LobbyState = {
      gameId: "ABC123",
      scenarioId: SCENARIO_FULL_CONQUEST_2P,
      playerCount: 2,
      status: LOBBY_STATUS_LOBBY,
      slots: [
        { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
        { playerId: "player_1", heroId: null, ready: false },
      ],
    };
    const render = (lobby: LobbyState) =>
      renderToStaticMarkup(
        <JoinGame
          serverUrl="ws://localhost:3030/ws"
          initialLobby={lobby}
          onJoined={() => {}}
          onBackToMenu={() => {}}
        />
      );

    expect(render(fullLobby)).toContain("房间已满");
    expect(render({ ...fullLobby, status: LOBBY_STATUS_STARTED })).toContain("游戏开始");
  });

  it("lets the local player switch to free heroes only, and only while connected", () => {
    const lobby: LobbyState = {
      gameId: "K9M2PQ",
      scenarioId: SCENARIO_FULL_CONQUEST_2P,
      playerCount: 2,
      status: LOBBY_STATUS_LOBBY,
      slots: [
        { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
        { playerId: "player_1", heroId: HERO_TOVAK, ready: true },
      ],
    };
    const picked: string[] = [];
    const lobbyScreen = (connectionStatus: ConnectionStatus) => (
      <LobbyScreen
        lobby={lobby}
        myPlayerId="player_0"
        connectionStatus={connectionStatus}
        errorMessage={null}
        onSelectHero={(heroId) => picked.push(heroId)}
        onLeave={() => {}}
      />
    );
    const dom = mountInDom(lobbyScreen("connected"));
    const hero = (name: string) =>
      dom.queryAll("button").find((b) => b.textContent?.startsWith(name)) as HTMLButtonElement;

    try {
      act(() => hero("托瓦克").click());
      expect(picked).toEqual([]);
      act(() => hero("戈尔迪克斯").click());
      expect(picked).toEqual([HERO_GOLDYX]);

      dom.render(lobbyScreen("reconnecting"));
      expect(hero("戈尔迪克斯").disabled).toBe(true);
    } finally {
      dom.unmount();
    }
  });

  it("says who the lobby is waiting for once every seat is filled", () => {
    const render = (heroIds: readonly LobbySlot["heroId"][]) =>
      renderToStaticMarkup(
        <LobbyScreen
          lobby={{
            gameId: "K9M2PQ",
            scenarioId: SCENARIO_FULL_CONQUEST_3P,
            playerCount: 3,
            status: LOBBY_STATUS_LOBBY,
            slots: heroIds.map((heroId, index) => ({
              playerId: `player_${index}`,
              heroId,
              ready: heroId !== null,
            })),
          }}
          myPlayerId="player_0"
          connectionStatus="connected"
          errorMessage={null}
          onSelectHero={() => {}}
          onLeave={() => {}}
        />
      );

    expect(render([HERO_ARYTHEA, null, null])).toContain("等待 两 名玩家选择英雄");
    expect(render([null, HERO_TOVAK, HERO_GOLDYX])).toContain("选择你的英雄");

    expect(render([HERO_ARYTHEA, null, null])).not.toContain("邀请链接");
  });

  it("leaves the lobby when the last pick starts the game", () => {
    const room = (heroId: LobbySlot["heroId"], status: LobbyState["status"]): LobbyState => ({
      gameId: "K9M2PQ",
      scenarioId: SCENARIO_FULL_CONQUEST_2P,
      playerCount: 2,
      status,
      slots: [
        { playerId: "player_0", heroId: HERO_ARYTHEA, ready: true },
        { playerId: "player_1", heroId, ready: heroId !== null },
      ],
    });
    const choosing = room(null, LOBBY_STATUS_LOBBY);
    const { dom, sockets, dispose } = mountGameProviderHarness({
      onlineSession: {
        gameId: choosing.gameId,
        playerId: "player_0",
        sessionToken: "token",
        initialLobby: choosing,
      },
      children: null,
    });
    try {
      sockets[0]!.open();
      expect(dom.container.textContent).toContain("等待 一 名玩家选择英雄");

      sockets[0]!.deliver({
        type: SERVER_MSG_LOBBY_UPDATE,
        lobby: room(HERO_TOVAK, LOBBY_STATUS_STARTED),
      });
      expect(dom.container.textContent).toBe("正在开始游戏……");
    } finally {
      dispose();
    }
  });
});
