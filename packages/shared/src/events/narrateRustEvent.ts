/**
 * Rust Event Narration
 *
 * Handles Rust engine events in their native format.
 * Rust events come from serde with `#[serde(tag = "type", rename_all = "camelCase")]`
 * so the **type tag** is camelCase (e.g. "cardPlayed") but **fields** remain snake_case
 * (e.g. `player_id`, `card_id`).
 *
 * @module events/narrateRustEvent
 */

import {
  COMBAT_PHASE_ASSIGN_DAMAGE,
  COMBAT_PHASE_ATTACK,
  COMBAT_PHASE_BLOCK,
  COMBAT_PHASE_RANGED_SIEGE,
} from "../combatPhases.js";
import { EVENT_CATEGORY, type EventCategory } from "./categories.js";

// ============================================================================
// NARRATION & RUST EVENT TYPES
// ============================================================================

export interface ActivityMessage {
  /** Human-readable narration text */
  readonly text: string;
  /** Event category for color-coding in the UI */
  readonly category: EventCategory;
  /** Player who caused the event (if applicable) */
  readonly playerId?: string;
  /** True for turnStarted — rendered as a separator in the feed */
  readonly isTurnBoundary?: boolean;
}

/** Player info needed for narration (hero name lookup) */
export interface NarrationPlayer {
  readonly id: string;
  readonly hero: string;
}

/** A Rust engine event in its native serde-serialized shape. */
export interface RustEvent {
  readonly type: string;
  readonly [key: string]: unknown;
}

// ============================================================================
// HELPERS
// ============================================================================

/** Read a field from a RustEvent, trying snake_case first then camelCase. */
function field(event: RustEvent, snakeCase: string, camelCase: string): unknown {
  return event[snakeCase] ?? event[camelCase];
}

/** Capitalize first letter: "arythea" → "Arythea" */
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Turn a snake_case id into Title Case: "orc_warriors" → "Orc Warriors" */
function formatId(id: string): string {
  return id
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Look up hero display name from player list */
function heroName(
  players: readonly NarrationPlayer[],
  playerId: string,
): string {
  const player = players.find((p) => p.id === playerId);
  return player ? capitalize(player.hero) : playerId;
}

/** Format time of day for display */
function formatTimeOfDay(tod: string): string {
  switch (tod) {
    case "day":
      return "白天";
    case "night":
      return "夜晚";
    default:
      return formatId(tod);
  }
}

/** Format a subset selection kind for display */
function formatSubsetKind(kind: string | undefined): string {
  switch (kind) {
    case "rethink":
      return "重新思考（重抽牌）";
    case "midnight_meditation":
      return "午夜冥想";
    case "mana_search":
      return "法力搜寻（重掷骰子）";
    case "attack_targets":
      return "选择攻击目标";
    case "rest_wound_discard":
      return "弃创伤牌（休整）";
    default:
      return kind ? formatId(kind) : "a selection";
  }
}

/** Format an action type string into a human-readable description */
function formatActionType(actionType: string): string {
  switch (actionType) {
    case "BeginInteraction":
      return "开始地点交互";
    case "EnterSite":
      return "进入地点";
    case "InteractSite":
      return "与地点交互";
    case "PlunderSite":
      return "劫掠了该地点";
    case "DeclinePlunder":
      return "放弃劫掠";
    case "SparingPowerStash":
      return "暂存了一张牌（蓄力节俭）";
    case "SparingPowerTake":
      return "取回暂存的牌（蓄力节俭）";
    case "PreparationSelect":
      return "选择了一张牌（战备）";
    case "ManaSteal":
      return "偷取了法力骰（法力窃取）";
    case "EndCombatPhase":
      return "结束战斗阶段";
    case "ResolveAttack":
      return "结算攻击";
    case "ActivateTactic":
      return "激活战术";
    case "InitiateManaSearch":
      return "开始搜寻法力";
    case "AnnounceEndOfRound":
      return "宣布回合结束";
    case "ForfeitTurn":
      return "认输了本回合";
    case "BuyArtifact":
      return "购买了一件神器";
    case "BurnMonastery":
      return "烧毁了修道院！";
    case "AddEliteToOffer":
      return "将精英单位加入报价";
    case "BuyCityAdvancedActionFromDeck":
      return "抽取了一张进阶行动牌";
    case "PayHeroesAssaultInfluence":
      return "为英雄们支付了影响力";
    case "MeditationDoneSelecting":
      return "完成冥想选择";
    case "ResolveTraining":
      return "结算训练";
    case "ResolveBookOfWisdom":
      return "结算智慧之书";
    case "ResolveTomeOfAllSpells":
      return "结算万咒之典";
    case "ResolveCircletOfProficiency":
      return "结算精通之冠";
    case "ResolveMaximalEffect":
      return "结算极效";
    case "ResolveMeditation":
      return "结算冥想";
    case "ConvertMoveToAttack":
      return "将移动转换为攻击";
    case "ConvertInfluenceToBlock":
      return "将影响力转换为格挡";
    case "SpendMoveOnCumbersome":
      return "在笨重单位上消耗了移动力";
    case "ResolveGladeWound":
      return "结算林地创伤";
    case "ResolveBannerProtection":
      return "战旗保护";
    case "AssignDamageToHero":
      return "分配伤害";
    case "AssignDamageToUnit":
      return "分配伤害";
    case "ResolveSourceOpeningReroll":
      return "来源开局";
    case "ResolveCardEndTurnEffect":
      return "卡牌回合结束效果";
    case "ForfeitUnitReward":
      return "放弃了单位奖励";
    case "ResolveCrystalRollColor":
      return "选择水晶颜色";
    case "ResolveTerrainCostReduction":
      return "降低地形消耗";
    case "ResolveHexCostReduction":
      return "降低地块消耗";
    case "ApplyBlockBoost":
      return "施加格挡强化";
    case "DeclareBlock":
      return "宣告格挡";
    case "Move":
      return "moved";
    case "Explore":
      return "explored";
    case "SelectArtifact":
      return "选择神器";
    case "AltarTribute":
      return "支付祭坛贡品";
    case "PayThugsDamageInfluence":
      return "为恶棍的伤害支付了影响力";
    default:
      return formatId(actionType);
  }
}

const PASCAL_PHASE_RANGED_SIEGE = "RangedSiege" as const;
const PASCAL_PHASE_BLOCK = "Block" as const;
const PASCAL_PHASE_ASSIGN_DAMAGE = "AssignDamage" as const;
const PASCAL_PHASE_ATTACK = "Attack" as const;

/** Format combat phase for display */
export function formatCombatPhase(phase: string): string {
  switch (phase) {
    case COMBAT_PHASE_RANGED_SIEGE:
    case PASCAL_PHASE_RANGED_SIEGE:
      return "远程与攻城";
    case COMBAT_PHASE_BLOCK:
    case PASCAL_PHASE_BLOCK:
      return "格挡";
    case COMBAT_PHASE_ASSIGN_DAMAGE:
    case PASCAL_PHASE_ASSIGN_DAMAGE:
      return "分配伤害";
    case COMBAT_PHASE_ATTACK:
    case PASCAL_PHASE_ATTACK:
      return "攻击";
    default:
      return formatId(phase);
  }
}

/** Build an ActivityMessage, only including playerId when defined. */
function msg(
  text: string,
  category: ActivityMessage["category"],
  pid?: string,
  isTurnBoundary?: true,
): ActivityMessage {
  return {
    text,
    category,
    ...(pid != null ? { playerId: pid } : {}),
    ...(isTurnBoundary ? { isTurnBoundary } : {}),
  };
}

// ============================================================================
// DETECTION
// ============================================================================

const RUST_EVENT_TYPE_PATTERN = /^[a-z][a-zA-Z0-9]*$/;

/**
 * Check if a value is a Rust engine event (camelCase `type` tag).
 *
 * Rust events have camelCase types like "cardPlayed", "turnStarted".
 * Legacy TS events have UPPER_CASE types like "CARD_PLAYED", "TURN_STARTED".
 */
export function isRustEvent(event: unknown): event is RustEvent {
  if (typeof event !== "object" || event === null) {
    return false;
  }
  const typeTag = (event as { type?: unknown }).type;
  return typeof typeTag === "string" && RUST_EVENT_TYPE_PATTERN.test(typeTag);
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

/**
 * Convert a Rust engine event into a player-facing activity message.
 *
 * Returns null for events that should not appear in the activity feed.
 *
 * Note: Rust serde serializes field names as snake_case (e.g. player_id, card_id)
 * even though the type tag is camelCase.
 */
export function narrateRustEvent(
  event: RustEvent,
  players: readonly NarrationPlayer[],
): ActivityMessage | null {
  const pid = field(event, "player_id", "playerId") as string | undefined;

  switch (event.type) {
    // ---- Lifecycle ----

    case "gameStarted": {
      const hero = event["hero"] as string | undefined;
      const heroLabel = hero ? capitalize(hero) : "法师骑士";
      return msg(`故事从${heroLabel}开始。`, EVENT_CATEGORY.LIFECYCLE);
    }

    case "turnStarted": {
      const name = pid ? heroName(players, pid) : "英雄";
      const round = event["round"] as number | undefined;
      const tod = field(event, "time_of_day", "timeOfDay") as string | undefined;
      const todLabel = tod ? formatTimeOfDay(tod) : "";
      const when =
        round != null
          ? todLabel
            ? `轮次${round}, ${todLabel}`
            : `轮次${round}`
          : todLabel || "";
      const text = when ? `${when}：${name}的回合` : `${name}的回合`;
      return msg(text, EVENT_CATEGORY.LIFECYCLE, pid, true);
    }

    case "turnEnded": {
      const name = pid ? heroName(players, pid) : "英雄";
      return msg(`${name} 结束了回合`, EVENT_CATEGORY.LIFECYCLE, pid);
    }

    case "roundEnded": {
      const round = event["round"] as number | undefined;
      return msg(
        round != null ? `轮次${round} 结束` : "轮次结束",
        EVENT_CATEGORY.LIFECYCLE,
      );
    }

    case "gameEnded": {
      const reason = event["reason"] as string | undefined;
      return msg(
        reason ? `游戏结束 — ${formatId(reason)}` : "游戏结束",
        EVENT_CATEGORY.LIFECYCLE,
      );
    }

    // ---- Tactics ----

    case "tacticSelected": {
      const name = pid ? heroName(players, pid) : "英雄";
      const tacticId = field(event, "tactic_id", "tacticId") as string | undefined;
      const tacticLabel = tacticId ? formatId(tacticId) : "一个战术";
      return msg(`${name} 选择了战术：${tacticLabel}`, EVENT_CATEGORY.TACTICS, pid);
    }

    // ---- Cards ----

    case "cardPlayed": {
      const name = pid ? heroName(players, pid) : "英雄";
      const cardId = field(event, "card_id", "cardId") as string | undefined;
      const mode = event["mode"] as string | { sideways: string } | undefined;
      const effectDesc = field(event, "effect_description", "effectDescription") as string | undefined;
      const manaColor = field(event, "mana_color", "manaColor") as string | undefined;
      const cardLabel = cardId ? formatId(cardId) : "一张牌";
      let modeLabel = "";
      if (mode === "basic") {
        modeLabel = effectDesc ? ` — ${effectDesc}` : "";
      } else if (mode === "powered") {
        const colorLabel = manaColor ? ` 使用 ${formatId(manaColor)}` : "";
        modeLabel = effectDesc ? `（充能${colorLabel}）— ${effectDesc}` : `（充能${colorLabel}）`;
      } else if (typeof mode === "object" && mode !== null && "sideways" in mode) {
        const sidewaysAs = (mode as { sideways: string }).sideways;
        modeLabel = effectDesc ? ` → ${effectDesc}` : ` → ${formatId(sidewaysAs)} 1`;
      }
      return msg(`${name} 打出 ${cardLabel}${modeLabel}`, EVENT_CATEGORY.CARDS, pid);
    }

    case "cardGained": {
      const name = pid ? heroName(players, pid) : "英雄";
      const cardId = field(event, "card_id", "cardId") as string | undefined;
      const cardLabel = cardId ? formatId(cardId) : "一张牌";
      return msg(`${name} 获得 ${cardLabel}`, EVENT_CATEGORY.CARDS, pid);
    }

    // ---- Movement ----

    case "playerMoved": {
      const name = pid ? heroName(players, pid) : "英雄";
      const to = event["to"] as { q: number; r: number } | undefined;
      const toLabel = to ? `(${to.q}, ${to.r})` : "新地块";
      return msg(`${name} 移动到 ${toLabel}`, EVENT_CATEGORY.MOVEMENT, pid);
    }

    case "tileExplored": {
      const name = pid ? heroName(players, pid) : "英雄";
      const direction = event["direction"] as string | undefined;
      const tileId = field(event, "tile_id", "tileId") as string | undefined;
      const tileLabel = tileId ? formatId(tileId) : "new territory";
      const dirLabel = direction ? ` (${direction})` : "";
      return msg(`${name} explored ${tileLabel}${dirLabel}`, EVENT_CATEGORY.MOVEMENT, pid);
    }

    // ---- Combat ----

    case "combatStarted": {
      const name = pid ? heroName(players, pid) : "英雄";
      const hex = event["hex"] as { q: number; r: number } | undefined;
      const enemyIds = field(event, "enemy_ids", "enemyIds") as string[] | undefined;
      const hexLabel = hex ? ` at (${hex.q}, ${hex.r})` : "";
      const enemyList = enemyIds?.length ? ` vs ${enemyIds.map(formatId).join(", ")}` : "";
      return msg(`${name} enters combat${hexLabel}${enemyList}!`, EVENT_CATEGORY.COMBAT, pid);
    }

    case "combatEnded": {
      const totalFame = field(event, "total_fame_gained", "totalFameGained") as number | undefined;
      const defeated = field(event, "enemies_defeated", "enemiesDefeated") as number | undefined;
      let summary = "战斗结束";
      if (totalFame != null && totalFame > 0) summary += ` — +${totalFame} fame`;
      if (defeated != null) summary += ` (${defeated} defeated)`;
      return msg(summary, EVENT_CATEGORY.COMBAT, pid);
    }

    case "combatPhaseChanged": {
      const phase = event["phase"] as string | undefined;
      const phaseLabel = phase ? formatCombatPhase(phase) : "next phase";
      const summary = event["summary"] as string | undefined;
      return msg(
        summary ? `— ${phaseLabel} Phase — ${summary}` : `— ${phaseLabel} Phase —`,
        EVENT_CATEGORY.COMBAT,
      );
    }

    case "combatPhaseEnded": {
      const name = pid ? heroName(players, pid) : "英雄";
      const phase = event["phase"] as string | undefined;
      const summary = event["summary"] as string | undefined;
      if (summary) {
        if (summary.startsWith("Skipped ")) {
          return msg(`${name} s${summary.slice(1)}`, EVENT_CATEGORY.COMBAT, pid);
        }
        return msg(`${name}: ${summary}`, EVENT_CATEGORY.COMBAT, pid);
      }
      const phaseLabel = phase ? formatCombatPhase(phase) : "combat";
      return msg(`${name} ended ${phaseLabel} phase`, EVENT_CATEGORY.COMBAT, pid);
    }

    case "blockDeclared": {
      const name = pid ? heroName(players, pid) : "英雄";
      const enemyId = field(event, "enemy_id", "enemyId") as string | undefined;
      const enemyLabel = enemyId ? formatId(enemyId) : "enemy";
      const attackIndex = field(event, "attack_index", "attackIndex") as number | undefined;
      const blockUsed = field(event, "block_used", "blockUsed") as number | undefined;
      const requiredBlock = field(event, "required_block", "requiredBlock") as number | undefined;
      const success = event["success"] as boolean | undefined;
      const enemyFullyBlocked = field(event, "enemy_fully_blocked", "enemyFullyBlocked") as boolean | undefined;
      const blockStats =
        blockUsed != null && requiredBlock != null ? ` (${blockUsed}/${requiredBlock} block)` : "";
      if (success && enemyFullyBlocked) {
        const detail =
          blockUsed != null && requiredBlock != null
            ? ` (${blockUsed}/${requiredBlock} block — fully blocked)`
            : " (fully blocked)";
        return msg(`${name} blocked ${enemyLabel}${detail}`, EVENT_CATEGORY.COMBAT, pid);
      }
      if (success) {
        const atkNum = attackIndex != null ? ` attack ${attackIndex + 1}` : "";
        return msg(`${name} blocked ${enemyLabel}${atkNum}${blockStats}`, EVENT_CATEGORY.COMBAT, pid);
      }
      return msg(`${name} failed to block ${enemyLabel}${blockStats}`, EVENT_CATEGORY.COMBAT, pid);
    }

    case "attackResolved": {
      const name = pid ? heroName(players, pid) : "英雄";
      const attackType = field(event, "attack_type", "attackType") as string | undefined;
      const enemyIds = field(event, "enemy_ids", "enemyIds") as string[] | undefined;
      const effectiveAttack = field(event, "effective_attack", "effectiveAttack") as number | undefined;
      const totalArmor = field(event, "total_armor", "totalArmor") as number | undefined;
      const defeated = event["defeated"] as boolean | undefined;
      const fameGained = field(event, "fame_gained", "fameGained") as number | undefined;
      const attackLabel =
        attackType === "ranged"
          ? "ranged attack"
          : attackType === "siege"
            ? "siege attack"
            : "attack";
      const targets = enemyIds?.length ? enemyIds.map(formatId).join(", ") : "enemies";
      const stats =
        effectiveAttack != null && totalArmor != null
          ? `: ${effectiveAttack} ${attackLabel} vs ${totalArmor} armor`
          : "";
      if (defeated) {
        const fameSuffix = fameGained != null && fameGained > 0 ? ` (+${fameGained} fame)` : "";
        return msg(`${name} attacked ${targets}${stats} — DEFEATED${fameSuffix}`, EVENT_CATEGORY.COMBAT, pid);
      }
      return msg(`${name} attacked ${targets}${stats} — insufficient`, EVENT_CATEGORY.COMBAT, pid);
    }

    case "damageAssigned": {
      const name = pid ? heroName(players, pid) : "英雄";
      const enemyId = field(event, "enemy_id", "enemyId") as string | undefined;
      const enemyLabel = enemyId ? formatId(enemyId) : "enemy";
      const damage = event["damage"] as number | undefined;
      const targetUnitId = field(event, "target_unit_id", "targetUnitId") as string | undefined;
      const wounds = (event["wounds"] as number | undefined) ?? 0;
      const unitDestroyed = Boolean(field(event, "unit_destroyed", "unitDestroyed"));
      const poison = Boolean(event["poison"]);
      const paralyze = Boolean(event["paralyze"]);
      const traits: string[] = [];
      if (poison) traits.push("Poison");
      if (paralyze) traits.push("Paralyze");
      const traitNote = traits.length > 0 ? `, ${traits.join(", ")}` : "";
      const dmgLabel = damage != null ? `${damage} ` : "";
      if (targetUnitId) {
        const unitLabel = formatId(targetUnitId);
        const outcome = unitDestroyed
          ? "destroyed"
          : wounds > 0
            ? poison
              ? "poisoned"
              : "wounded"
            : "resisted";
        const unitTraits: string[] = [];
        if (poison && outcome !== "poisoned") unitTraits.push("Poison");
        if (paralyze) unitTraits.push("Paralyze");
        const unitTraitNote = unitTraits.length > 0 ? `, ${unitTraits.join(", ")}` : "";
        return msg(
          `${name} assigned ${dmgLabel}damage from ${enemyLabel} to ${unitLabel} (${outcome}${unitTraitNote})`,
          EVENT_CATEGORY.COMBAT,
          pid,
        );
      }
      return msg(
        `${name} took ${dmgLabel}damage from ${enemyLabel} (${wounds} wound${wounds === 1 ? "" : "s"}${traitNote})`,
        EVENT_CATEGORY.HEALTH,
        pid,
      );
    }

    case "enemyDefeated": {
      const enemyId = field(event, "enemy_id", "enemyId") as string | undefined;
      const enemyLabel = enemyId ? formatId(enemyId) : "Enemy";
      const fameGained = field(event, "fame_gained", "fameGained") as number | undefined;
      const fameSuffix = fameGained != null && fameGained > 0 ? ` (+${fameGained} fame)` : "";
      return msg(`${enemyLabel} defeated!${fameSuffix}`, EVENT_CATEGORY.COMBAT, pid);
    }

    // ---- Sites ----

    case "siteEntered": {
      const name = pid ? heroName(players, pid) : "英雄";
      const hex = event["hex"] as { q: number; r: number } | undefined;
      const siteType = field(event, "site_type", "siteType") as string | undefined;
      const siteLabel = siteType ? formatId(siteType) : "a site";
      const hexLabel = hex ? ` at (${hex.q}, ${hex.r})` : "";
      return msg(`${name} entered ${siteLabel}${hexLabel}`, EVENT_CATEGORY.SITES, pid);
    }

    case "siteInteractionStarted": {
      const name = pid ? heroName(players, pid) : "英雄";
      const siteType = field(event, "site_type", "siteType") as string | undefined;
      const siteLabel = siteType ? formatId(siteType) : "site";
      return msg(`${name} began interacting with ${siteLabel}`, EVENT_CATEGORY.SITES, pid);
    }

    case "siteInteractionCompleted": {
      const name = pid ? heroName(players, pid) : "英雄";
      const siteType = field(event, "site_type", "siteType") as string | undefined;
      const interaction = event["interaction"] as string | undefined;
      const cardId = field(event, "card_id", "cardId") as string | undefined;
      const healing = event["healing"] as number | undefined;
      const siteLabel = siteType ? formatId(siteType) : "site";
      const cardLabel = cardId ? formatId(cardId) : null;

      switch (interaction) {
        case "BuySpell":
          return msg(
            `${name} learned spell${cardLabel ? `: ${cardLabel}` : ""} at ${siteLabel}`,
            EVENT_CATEGORY.SITES,
            pid,
          );
        case "LearnAdvancedAction":
          return msg(
            `${name} learned advanced action${cardLabel ? `: ${cardLabel}` : ""} at ${siteLabel}`,
            EVENT_CATEGORY.SITES,
            pid,
          );
        case "Heal":
          return msg(
            `${name} healed ${healing ?? "?"} wound${healing !== 1 ? "s" : ""} at ${siteLabel}`,
            EVENT_CATEGORY.SITES,
            pid,
          );
        case "HealUnit":
          return msg(
            `${name} healed a unit (${healing ?? "?"} HP) at ${siteLabel}`,
            EVENT_CATEGORY.SITES,
            pid,
          );
        default:
          return msg(
            `${name} interacted with ${siteLabel}${cardLabel ? ` (${cardLabel})` : ""}`,
            EVENT_CATEGORY.SITES,
            pid,
          );
      }
    }

    case "siteConquered": {
      const name = pid ? heroName(players, pid) : "英雄";
      const siteType = field(event, "site_type", "siteType") as string | undefined;
      const siteLabel = siteType ? formatId(siteType) : "a site";
      return msg(`${name} conquered ${siteLabel}!`, EVENT_CATEGORY.SITES, pid);
    }

    case "rewardSelected": {
      const name = pid ? heroName(players, pid) : "英雄";
      const cardId = field(event, "card_id", "cardId") as string | undefined;
      const cardLabel = cardId ? formatId(cardId) : "a reward";
      return msg(`${name} selected reward: ${cardLabel}`, EVENT_CATEGORY.SITES, pid);
    }

    // ---- Choices ----

    case "choiceResolved": {
      const name = pid ? heroName(players, pid) : "英雄";
      const choiceCardId = field(event, "card_id", "cardId") as string | undefined;
      const choiceSkillId = field(event, "skill_id", "skillId") as string | undefined;
      let source = "";
      if (choiceCardId) {
        source = ` (${formatId(choiceCardId)})`;
      } else if (choiceSkillId) {
        source = ` (${formatId(choiceSkillId)})`;
      }
      const chosenDesc = field(event, "chosen_description", "chosenDescription") as string | undefined;
      if (chosenDesc) {
        return msg(`${name} chose ${chosenDesc}${source}`, EVENT_CATEGORY.LIFECYCLE, pid);
      }
      return msg(`${name} resolved a choice${source}`, EVENT_CATEGORY.LIFECYCLE, pid);
    }

    // ---- Progression ----

    case "fameGained": {
      const name = pid ? heroName(players, pid) : "英雄";
      const amount = event["amount"] as number | undefined;
      return msg(`${name} +${amount ?? "?"} fame`, EVENT_CATEGORY.PROGRESSION, pid);
    }

    case "levelUp": {
      const name = pid ? heroName(players, pid) : "英雄";
      const newLevel = field(event, "new_level", "newLevel") as number | undefined;
      return msg(
        newLevel != null ? `${name} reached level ${newLevel}!` : `${name} leveled up!`,
        EVENT_CATEGORY.PROGRESSION,
        pid,
      );
    }

    case "skillGained": {
      const name = pid ? heroName(players, pid) : "英雄";
      const skillId = field(event, "skill_id", "skillId") as string | undefined;
      const skillLabel = skillId ? formatId(skillId) : "a skill";
      return msg(`${name} learned ${skillLabel}`, EVENT_CATEGORY.PROGRESSION, pid);
    }

    case "reputationChanged": {
      const name = pid ? heroName(players, pid) : "英雄";
      const oldVal = field(event, "old_value", "oldValue") as number | undefined;
      const newVal = field(event, "new_value", "newValue") as number | undefined;
      if (oldVal != null && newVal != null) {
        const delta = newVal - oldVal;
        const arrow = delta > 0 ? "+" : "";
        return msg(
          `${name} reputation ${arrow}${delta} (now ${newVal})`,
          EVENT_CATEGORY.PROGRESSION,
          pid,
        );
      }
      return msg(`${name} reputation changed`, EVENT_CATEGORY.PROGRESSION, pid);
    }

    // ---- Health ----

    case "woundTaken": {
      const name = pid ? heroName(players, pid) : "英雄";
      return msg(`${name} took a wound`, EVENT_CATEGORY.HEALTH, pid);
    }

    // ---- Units ----

    case "unitRecruited": {
      const name = pid ? heroName(players, pid) : "英雄";
      const unitId = field(event, "unit_id", "unitId") as string | undefined;
      const unitLabel = unitId ? formatId(unitId) : "a unit";
      return msg(`${name} recruited ${unitLabel}`, EVENT_CATEGORY.UNITS, pid);
    }

    case "unitActivated": {
      const name = pid ? heroName(players, pid) : "英雄";
      const unitId = field(event, "unit_id", "unitId") as string | undefined;
      const unitLabel = unitId ? formatId(unitId) : "a unit";
      const effectDesc = field(event, "effect_description", "effectDescription") as string | undefined;
      const suffix = effectDesc ? ` — ${effectDesc}` : "";
      return msg(`${name} activated ${unitLabel}${suffix}`, EVENT_CATEGORY.UNITS, pid);
    }

    case "unitWounded": {
      const unitId = field(event, "unit_id", "unitId") as string | undefined;
      const unitLabel = unitId ? formatId(unitId) : "Unit";
      return msg(`${unitLabel} was wounded`, EVENT_CATEGORY.UNITS, pid);
    }

    case "unitDestroyed": {
      const unitId = field(event, "unit_id", "unitId") as string | undefined;
      const unitLabel = unitId ? formatId(unitId) : "Unit";
      return msg(`${unitLabel} was destroyed`, EVENT_CATEGORY.UNITS, pid);
    }

    // ---- Mana ----

    case "crystalGained": {
      const name = pid ? heroName(players, pid) : "英雄";
      const color = event["color"] as string | undefined;
      return msg(
        `${name} gained ${color ? `a ${color}` : "a"} crystal`,
        EVENT_CATEGORY.CARDS,
        pid,
      );
    }

    // ---- Rest ----

    case "rested": {
      const name = pid ? heroName(players, pid) : "英雄";
      return msg(`${name} declared rest`, EVENT_CATEGORY.LIFECYCLE, pid);
    }

    case "restCompleted": {
      const name = pid ? heroName(players, pid) : "英雄";
      return msg(`${name} discarded a card for rest`, EVENT_CATEGORY.LIFECYCLE, pid);
    }

    // ---- Skills ----

    case "skillUsed": {
      const name = pid ? heroName(players, pid) : "英雄";
      const skillId = field(event, "skill_id", "skillId") as string | undefined;
      const skillLabel = skillId ? formatId(skillId) : "a skill";
      const effectDesc = field(event, "effect_description", "effectDescription") as string | undefined;
      const suffix = effectDesc ? ` — ${effectDesc}` : "";
      return msg(`${name} used ${skillLabel}${suffix}`, EVENT_CATEGORY.PROGRESSION, pid);
    }

    case "interactiveSkillReturned": {
      const name = pid ? heroName(players, pid) : "英雄";
      const skillId = field(event, "skill_id", "skillId") as string | undefined;
      const skillLabel = skillId ? formatId(skillId) : "a skill";
      return msg(`${name} returned ${skillLabel}`, EVENT_CATEGORY.PROGRESSION, pid);
    }

    // ---- Subset Selection ----

    case "subsetSelectionStarted": {
      const name = pid ? heroName(players, pid) : "英雄";
      const kind = event["kind"] as string | undefined;
      const label = formatSubsetKind(kind);
      return msg(`${name} started ${label}`, EVENT_CATEGORY.TACTICS, pid);
    }

    case "subsetSelectionConfirmed": {
      const name = pid ? heroName(players, pid) : "英雄";
      const kind = event["kind"] as string | undefined;
      const count = event["count"] as number | undefined;
      const label = formatSubsetKind(kind);
      const countLabel = count != null ? ` (${count} selected)` : "";
      return msg(`${name} confirmed ${label}${countLabel}`, EVENT_CATEGORY.TACTICS, pid);
    }

    // ---- Generic fallback ----

    case "actionTaken": {
      const name = pid ? heroName(players, pid) : "英雄";
      const actionTypeStr = field(event, "action_type", "actionType") as string | undefined;
      const detail = event["detail"] as string | undefined;
      const label = actionTypeStr ? formatActionType(actionTypeStr) : "took an action";
      const suffix = detail ? ` — ${detail}` : "";
      return msg(`${name} ${label}${suffix}`, EVENT_CATEGORY.LIFECYCLE, pid);
    }

    // ---- Undo ----

    case "undone": {
      const name = pid ? heroName(players, pid) : "英雄";
      return msg(`${name} undid last action`, EVENT_CATEGORY.UNDO, pid);
    }

    // ---- Everything else — show raw type so nothing is silently dropped ----
    default: {
      const name = pid ? heroName(players, pid) : "英雄";
      return msg(`${name}: ${formatId(event.type)}`, EVENT_CATEGORY.LIFECYCLE, pid);
    }
  }
}
