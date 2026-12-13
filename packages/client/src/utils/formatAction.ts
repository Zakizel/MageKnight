import {
  ACTION_CANCEL_COOPERATIVE_PROPOSAL,
  ACTION_PROPOSE_COOPERATIVE_ASSAULT,
  ACTION_RESPOND_TO_COOPERATIVE_PROPOSAL,
  type LegalAction,
  actionData,
  actionType,
} from "../rust/types";

/** Convert underscore_case ID to Title Case display name. */
function humanizeId(id: unknown): string {
  if (typeof id !== "string") return String(id ?? "?");
  return id
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Insert spaces before capitals in PascalCase: "EndTurn" → "End Turn". */
function humanizeVariant(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, "$1 $2");
}


/**
 * Chinese display names for legal-action variants that reach the UI directly.
 * These are protocol identifiers, so they are never translated in place.
 */
const ACTION_NAMES_ZH: Record<string, string> = {
  "BurnMonastery": "焚毁修道院",
  "BeginInteraction": "开始互动",
  "DeclareRest": "宣告休整",
  "ForfeitTurn": "放弃回合",
  "EndTurn": "结束回合",
  "Explore": "探索",
  "ChallengeRampaging": "挑战狂暴敌人",
  "ActivateUnit": "激活单位",
  "Undo": "撤销",
  "CancelCooperativeProposal": "取消协同攻城",
};

/** Format a LegalAction into a concise human-readable label. */
export function formatAction(action: LegalAction): string {
  if (typeof action === "string") {
    switch (action) {
      case "EndTurn":
        return "结束回合";
      case "BeginInteraction":
        return "开始互动";
      case "DeclareRest":
        return "宣告休整";
      case "ForfeitTurn":
        return "放弃回合";
      case ACTION_CANCEL_COOPERATIVE_PROPOSAL:
        return "取消协同攻城";
      default:
        return ACTION_NAMES_ZH[action] ?? humanizeVariant(action);
    }
  }

  if (ACTION_PROPOSE_COOPERATIVE_ASSAULT in action) {
    const coord = action.ProposeCooperativeAssault.hex_coord;
    return `提议协同攻城 (${coord.q},${coord.r})`;
  }
  if (ACTION_RESPOND_TO_COOPERATIVE_PROPOSAL in action) {
    return action.RespondToCooperativeProposal.accept
      ? "接受协同攻城"
      : "拒绝协同攻城";
  }

  if ("PlayCardBasic" in action) {
    return `打出 ${humanizeId(action.PlayCardBasic.card_id)}（基础）`;
  }
  if ("PlayCardPowered" in action) {
    return `打出 ${humanizeId(action.PlayCardPowered.card_id)}（${action.PlayCardPowered.mana_color} 充能）`;
  }
  if ("PlayCardSideways" in action) {
    const sideways = action.PlayCardSideways.sideways_as;
    const suffix = sideways ? ` → ${humanizeId(sideways)}` : "";
    return `${humanizeId(action.PlayCardSideways.card_id)} sideways${suffix}`;
  }
  if ("SelectTactic" in action) {
    return `战术：${humanizeId(action.SelectTactic.tactic_id)}`;
  }
  if ("Move" in action) {
    const t = action.Move.target;
    return `移动到 (${t.q},${t.r})`;
  }
  if ("Explore" in action) {
    return "探索";
  }
  if ("ResolveChoice" in action) {
    return `选择选项 ${action.ResolveChoice.choice_index}`;
  }
  if ("ChallengeRampaging" in action) {
    return "挑战狂暴敌人";
  }
  if ("UseSkill" in action) {
    return `技能：${humanizeId(action.UseSkill.skill_id)}`;
  }
  if ("RecruitUnit" in action) {
    return `招募 ${humanizeId(action.RecruitUnit.unit_id)}`;
  }
  if ("ActivateUnit" in action) {
    return "激活单位";
  }
  if ("BuySpell" in action) {
    return `购买法术：${humanizeId(action.BuySpell.card_id)}`;
  }
  if ("LearnAdvancedAction" in action) {
    return `学习进阶行动：${humanizeId(action.LearnAdvancedAction.card_id)}`;
  }
  if ("ChooseLevelUpSkill" in action) {
    const { skill_index, from_common_pool } = action.ChooseLevelUpSkill;
    return `升级技能 #${skill_index}${from_common_pool ? "（公共）" : ""}`;
  }
  if ("ChooseLevelUpAdvancedAction" in action) {
    return `升级进阶行动：${humanizeId(action.ChooseLevelUpAdvancedAction.advanced_action_id)}`;
  }

  // Fallback: humanize variant name + first string field value
  const type = actionType(action);
  const data = actionData(action);
  const label = ACTION_NAMES_ZH[type] ?? humanizeVariant(type);
  if (data) {
    const firstVal = Object.values(data).find((v) => typeof v === "string");
    if (firstVal) return `${label}: ${humanizeId(firstVal)}`;
  }
  return label;
}
