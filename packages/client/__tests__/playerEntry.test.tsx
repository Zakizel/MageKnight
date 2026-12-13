import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { HERO_ARYTHEA, HERO_TOVAK } from "@mage-knight/shared";
import { PlayerEntry } from "../src/components/PlayerList/PlayerEntry";
import {
  TEST_PLAYER_0,
  TEST_PLAYER_1,
  createMinimalPlayer,
} from "./helpers/clientStateFixtures";

describe("PlayerEntry round-order token flipped indicator", () => {
  it("renders the SKIP NEXT badge and accessible title when roundOrderTokenFlipped is true", () => {
    const player = createMinimalPlayer({
      id: TEST_PLAYER_1,
      hero: HERO_TOVAK,
      roundOrderTokenFlipped: true,
    });

    const html = renderToStaticMarkup(
      <PlayerEntry player={player} isActive={false} isLocalPlayer={true} />
    );

    expect(html).toContain("player-entry--token-flipped");
    expect(html).toContain("player-entry__badge--flipped");
    expect(html).toContain("跳过下回合");
    expect(html).toContain("你");
    expect(html).toContain("回合顺序标记已翻转——跳过下一回合");
    expect(html).toContain(
      "tovak - 等待中 (回合顺序标记已翻转——跳过下一回合)"
    );
  });

  it("renders cleanly alongside active turn state (e.g., cooperative Step 8)", () => {
    const player = createMinimalPlayer({
      id: TEST_PLAYER_1,
      hero: HERO_ARYTHEA,
      roundOrderTokenFlipped: true,
    });

    const html = renderToStaticMarkup(
      <PlayerEntry player={player} isActive={true} isLocalPlayer={false} />
    );

    expect(html).toContain("player-entry--active");
    expect(html).toContain("player-entry--token-flipped");
    expect(html).toContain("跳过下回合");
    expect(html).toContain(
      "arythea - 当前回合 (回合顺序标记已翻转——跳过下一回合)"
    );
  });

  it("omits flipped badge and class when roundOrderTokenFlipped is false", () => {
    const player = createMinimalPlayer({
      id: TEST_PLAYER_0,
      hero: HERO_ARYTHEA,
      roundOrderTokenFlipped: false,
    });

    const html = renderToStaticMarkup(
      <PlayerEntry player={player} isActive={true} isLocalPlayer={true} />
    );

    expect(html).not.toContain("player-entry--token-flipped");
    expect(html).not.toContain("player-entry__badge--flipped");
    expect(html).not.toContain("跳过下回合");
    expect(html).toContain("你");
    expect(html).toContain('title="arythea - 当前回合"');
  });
});
