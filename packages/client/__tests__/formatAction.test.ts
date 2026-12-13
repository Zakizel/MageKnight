import { describe, expect, it } from "bun:test";
import { formatAction } from "../src/utils/formatAction";

describe("formatAction", () => {
  it("formats card play variants using typed fields", () => {
    expect(formatAction({ PlayCardBasic: { hand_index: 0, card_id: "march" } })).toBe(
      "打出 March（基础）"
    );
    expect(
      formatAction({ PlayCardPowered: { hand_index: 1, card_id: "swiftness", mana_color: "white" } })
    ).toBe("打出 Swiftness（white 充能）");
    expect(
      formatAction({ PlayCardSideways: { hand_index: 2, card_id: "rage", sideways_as: "move" } })
    ).toBe("Rage sideways → Move");
  });

  it("formats BuySpell and LearnAdvancedAction using card_id", () => {
    expect(
      formatAction({ BuySpell: { card_id: "fireball", offer_index: 0, mana_color: "red" } })
    ).toBe("购买法术：Fireball");
    expect(
      formatAction({ LearnAdvancedAction: { card_id: "ice_bolt", offer_index: 1 } })
    ).toBe("学习进阶行动：Ice Bolt");
  });

  it("formats movement, level-up, unit variants, and fallback variants", () => {
    expect(formatAction({ Move: { target: { q: 2, r: -1 }, cost: 2 } })).toBe("移动到 (2,-1)");
    expect(
      formatAction({ ChooseLevelUpSkill: { skill_index: 0, from_common_pool: true } })
    ).toBe("升级技能 #0（公共）");
    expect(formatAction("EndTurn")).toBe("结束回合");
    expect(formatAction("BurnMonastery")).toBe("焚毁修道院");
    expect(formatAction({ SelectArtifact: { card_id: "banner_of_glory" } })).toBe(
      "Select Artifact: Banner Of Glory"
    );
  });

  it("formats cooperative assault actions", () => {
    expect(
      formatAction({
        ProposeCooperativeAssault: {
          hex_coord: { q: 2, r: -1 },
          invited_player_idxs: [1],
          distribution: [
            [0, 1],
            [1, 1],
          ],
        },
      })
    ).toBe("提议协同攻城 (2,-1)");
    expect(formatAction({ RespondToCooperativeProposal: { accept: true } })).toBe("接受协同攻城"
    );
    expect(formatAction({ RespondToCooperativeProposal: { accept: false } })).toBe("拒绝协同攻城"
    );
    expect(formatAction("CancelCooperativeProposal")).toBe("取消协同攻城");
  });
});
