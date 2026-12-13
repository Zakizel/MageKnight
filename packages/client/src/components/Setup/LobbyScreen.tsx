/**
 * Pre-game online lobby waiting screen.
 *
 * Says who the game is waiting for, offers the invite link while a seat is
 * open, and lets the local player change hero on the same tile they picked from
 * until every seat is ready and the server starts the game.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { HeroId } from "@mage-knight/shared";
import { getAvailableHeroes } from "@mage-knight/shared";
import type { ConnectionStatus, LobbyState } from "../../rust";
import { buildShareableGameUrl } from "../../rust";
import { writeToClipboard } from "../../utils/clipboard";
import { HeroChoices, SeatList } from "./HeroPicker";
import { getScenarioDisplayTitle } from "./heroMeta";
import { onlineSeatNote, onlineSeatRows } from "./seats";

interface LobbyScreenProps {
  readonly lobby: LobbyState;
  readonly myPlayerId: string;
  readonly connectionStatus: ConnectionStatus | null;
  readonly errorMessage: string | null;
  readonly onSelectHero: (heroId: HeroId) => void;
  readonly onLeave: () => void;
}

const COPY_RESET_MS = 2000;

function connectionLabel(status: ConnectionStatus | null): string {
  switch (status) {
    case "connected":
      return "已连接";
    case "reconnecting":
      return "正在重连";
    case "connecting":
    case null:
      return "连接中";
    case "error":
      return "连接错误";
    case "disconnected":
      return "已断开";
  }
}

/** In words, because the title typeface draws the figure 1 like a capital I. */
const COUNT_WORDS = ["零", "一", "两", "三", "四"] as const;

function getWaitingMessage(lobby: LobbyState, openSeats: number): string {
  if (openSeats > 0) {
    return `等待 ${COUNT_WORDS[openSeats] ?? openSeats} 名玩家加入`;
  }
  // The last pick starts the game, so here at least one player is still choosing.
  const choosing = lobby.slots.filter((slot) => slot.heroId === null).length;
  return `等待 ${COUNT_WORDS[choosing] ?? choosing} 名玩家选择英雄`;
}

export function LobbyScreen({
  lobby,
  myPlayerId,
  connectionStatus,
  errorMessage,
  onSelectHero,
  onLeave,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const shareUrl =
    typeof window !== "undefined"
      ? buildShareableGameUrl(lobby.gameId, window.location.origin, window.location.search)
      : `/game/${lobby.gameId}`;

  const handleCopyLink = useCallback(async () => {
    const result = await writeToClipboard(shareUrl);
    if (result.ok) {
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, COPY_RESET_MS);
    }
  }, [shareUrl]);

  const mySlotIndex = lobby.slots.findIndex((slot) => slot.playerId === myPlayerId);
  const hasHero = Boolean(lobby.slots[mySlotIndex]?.heroId);
  const openSeats = lobby.slots.filter((slot) => slot.playerId === null).length;
  const isConnected = connectionStatus === "connected";

  return (
    <div className="setup-screen">
      <header className="setup-spine">
        <div className="setup-spine__brand">
          <b>魔法骑士</b>
          <span>联机大厅</span>
        </div>
        <p className="setup-spine__room">
          房间 <b>{lobby.gameId}</b>
        </p>
        <div className="setup-spine__context">
          <span className="setup-spine__context-value">
            {getScenarioDisplayTitle(lobby.scenarioId)}
          </span>
          <span
            className={`setup-lobby__connection ${isConnected ? "is-connected" : ""}`}
            aria-live="polite"
          >
            {connectionLabel(connectionStatus)}
          </span>
          <button type="button" className="setup-button setup-button--ghost" onClick={onLeave}>
            离开
          </button>
        </div>
      </header>

      <main className="setup-beat setup-beat--enter setup-party setup-party--shared setup-lobby">
        <SeatList seats={onlineSeatRows(lobby.slots, mySlotIndex)} />

        <section className="setup-feature">
          <div role="status">
            <h1 className="setup-feature__title">
              {hasHero ? getWaitingMessage(lobby, openSeats) : "选择你的英雄"}
            </h1>
          </div>
          {errorMessage && (
            <div className="setup-alert" role="alert">
              {errorMessage}
            </div>
          )}
          <p className="setup-feature__premise">
            所有人选定英雄后游戏自动开始。在此之前，你可以切换到任何尚未被占用的英雄。
          </p>
          {openSeats > 0 && (
            <div className="setup-lobby__invite">
              <div className="setup-field">
                <label htmlFor="lobby-invite-link">邀请链接</label>
                <input
                  id="lobby-invite-link"
                  type="text"
                  value={shareUrl}
                  readOnly
                  onFocus={(event) => event.currentTarget.select()}
                />
              </div>
              <button
                type="button"
                className="setup-button setup-button--primary"
                onClick={handleCopyLink}
              >
                <span aria-live="polite">{copied ? "已复制" : "复制链接"}</span>
              </button>
            </div>
          )}
        </section>

        <HeroChoices
          heroes={getAvailableHeroes([])}
          seats={lobby.slots.map((slot) => slot.heroId)}
          mySeatIndex={mySlotIndex}
          seatNote={(seat) => onlineSeatNote(seat, mySlotIndex)}
          disabled={!isConnected}
          onPick={onSelectHero}
        />
      </main>
    </div>
  );
}
