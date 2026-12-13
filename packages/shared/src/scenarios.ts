/**
 * Scenario types and constants for Mage Knight
 *
 * Scenarios define the rules, map shape, and win conditions for a game.
 */

// === Scenario IDs ===
export const SCENARIO_FIRST_RECONNAISSANCE = "first_reconnaissance" as const;
export const SCENARIO_FIRST_RECONNAISSANCE_2P = "first_reconnaissance_2p" as const;
export const SCENARIO_FIRST_RECONNAISSANCE_3P = "first_reconnaissance_3p" as const;
export const SCENARIO_FIRST_RECONNAISSANCE_4P = "first_reconnaissance_4p" as const;
export const SCENARIO_SOLO_CONQUEST = "solo_conquest" as const;
export const SCENARIO_FULL_CONQUEST = "full_conquest" as const;
export const SCENARIO_FULL_CONQUEST_2P = "full_conquest_2p" as const;
export const SCENARIO_FULL_CONQUEST_3P = "full_conquest_3p" as const;
export const SCENARIO_FULL_CONQUEST_4P = "full_conquest_4p" as const;
export const SCENARIO_BLITZ_CONQUEST = "blitz_conquest" as const;
export const SCENARIO_BLITZ_CONQUEST_2P = "blitz_conquest_2p" as const;
export const SCENARIO_BLITZ_CONQUEST_3P = "blitz_conquest_3p" as const;
export const SCENARIO_BLITZ_CONQUEST_4P = "blitz_conquest_4p" as const;

export type ScenarioId =
  | typeof SCENARIO_FIRST_RECONNAISSANCE
  | typeof SCENARIO_FIRST_RECONNAISSANCE_2P
  | typeof SCENARIO_FIRST_RECONNAISSANCE_3P
  | typeof SCENARIO_FIRST_RECONNAISSANCE_4P
  | typeof SCENARIO_SOLO_CONQUEST
  | typeof SCENARIO_FULL_CONQUEST
  | typeof SCENARIO_FULL_CONQUEST_2P
  | typeof SCENARIO_FULL_CONQUEST_3P
  | typeof SCENARIO_FULL_CONQUEST_4P
  | typeof SCENARIO_BLITZ_CONQUEST
  | typeof SCENARIO_BLITZ_CONQUEST_2P
  | typeof SCENARIO_BLITZ_CONQUEST_3P
  | typeof SCENARIO_BLITZ_CONQUEST_4P;

/** Human-readable scenario titles for UI copy */
export const SCENARIO_DISPLAY_NAMES: Record<ScenarioId, string> = {
  [SCENARIO_FIRST_RECONNAISSANCE]: "初次侦察",
  [SCENARIO_FIRST_RECONNAISSANCE_2P]: "初次侦察",
  [SCENARIO_FIRST_RECONNAISSANCE_3P]: "初次侦察",
  [SCENARIO_FIRST_RECONNAISSANCE_4P]: "初次侦察",
  [SCENARIO_SOLO_CONQUEST]: "独自征服",
  [SCENARIO_FULL_CONQUEST]: "完全征服",
  [SCENARIO_FULL_CONQUEST_2P]: "完全征服",
  [SCENARIO_FULL_CONQUEST_3P]: "完全征服",
  [SCENARIO_FULL_CONQUEST_4P]: "完全征服",
  [SCENARIO_BLITZ_CONQUEST]: "闪电征服",
  [SCENARIO_BLITZ_CONQUEST_2P]: "闪电征服",
  [SCENARIO_BLITZ_CONQUEST_3P]: "闪电征服",
  [SCENARIO_BLITZ_CONQUEST_4P]: "闪电征服",
};

// === Expansion IDs ===
export const EXPANSION_LOST_LEGION = "lost_legion" as const;
export const EXPANSION_KRANG = "krang" as const;
export const EXPANSION_SHADES_OF_TEZLA = "shades_of_tezla" as const;

export type ExpansionId =
  | typeof EXPANSION_LOST_LEGION
  | typeof EXPANSION_KRANG
  | typeof EXPANSION_SHADES_OF_TEZLA;

export const ALL_EXPANSIONS: readonly ExpansionId[] = [
  EXPANSION_LOST_LEGION,
  EXPANSION_KRANG,
  EXPANSION_SHADES_OF_TEZLA,
] as const;

export const EXPANSION_DISPLAY_NAMES: Record<ExpansionId, string> = {
  [EXPANSION_LOST_LEGION]: "失落军团",
  [EXPANSION_KRANG]: "克兰",
  [EXPANSION_SHADES_OF_TEZLA]: "特兹拉的阴影",
};
