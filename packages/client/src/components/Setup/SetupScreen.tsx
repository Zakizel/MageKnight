/**
 * Pre-game setup — "The Muster".
 *
 * Supports local flows (Solo / Hotseat: I. Adventure → II. Party → III. March)
 * and Online Room Creation (I. Adventure & player count → II. Your Hero → Lobby).
 *
 * IMPORTANT (do not change without updating tests):
 *   The exported pure helpers `createGameConfigForSetup` and
 *   `getSetupScenarioLaunchConfig`, the `SetupScenarioKey` union, and every
 *   entry in `SETUP_SCENARIOS` (keys, categories, min/max players,
 *   launchConfig / launchVariants → engine scenario ids) are load-bearing.
 *   `__tests__/hotseatSetup.test.tsx` imports them.
 */

import { useCallback, useMemo, useState } from "react";
import type { ExpansionId, GameConfig, HeroId } from "@mage-knight/shared";
import {
  ALL_EXPANSIONS,
  GAME_LAUNCH_MODE_HOTSEAT,
  GAME_LAUNCH_MODE_SOLO,
  GAME_SEAT_CONTROLLER_LOCAL,
  SCENARIO_BLITZ_CONQUEST_2P,
  SCENARIO_BLITZ_CONQUEST_3P,
  SCENARIO_BLITZ_CONQUEST_4P,
  SCENARIO_DISPLAY_NAMES,
  SCENARIO_FIRST_RECONNAISSANCE,
  SCENARIO_FULL_CONQUEST_2P,
  SCENARIO_FULL_CONQUEST_3P,
  SCENARIO_FULL_CONQUEST_4P,
  SCENARIO_SOLO_CONQUEST,
  getAvailableHeroes,
  isHeroAvailable,
} from "@mage-knight/shared";
import {
  SETUP_STEP_ADVENTURE,
  SETUP_STEP_MARCH,
  SETUP_STEP_PARTY,
  SetupSpine,
  type SetupSpineStep,
  type SetupStepKey,
} from "./SetupSpine";
import { AdventureStep } from "./AdventureStep";
import { MusterStep } from "./MusterStep";
import { MarchReview } from "./MarchReview";
import { SCENARIO_MAPS, type ScenarioMapTile } from "../../rust/generated/scenarioMaps";
import "./SetupScreen.css";

const SETUP_MAX_PLAYERS = 4;
const SETUP_PLAYER_ID_PREFIX = "player_" as const;
const SETUP_SCENARIO_STANDARD = "standard" as const;
const SETUP_SCENARIO_SOLO_CONQUEST = "solo_conquest" as const;
const SETUP_SCENARIO_FULL_CONQUEST = "full_conquest" as const;
const SETUP_SCENARIO_BLITZ_CONQUEST = "blitz_conquest" as const;
const SETUP_SCENARIO_RECON_EXPLORE = "recon_explore" as const;
const SETUP_SCENARIO_EXPLORATION = "exploration" as const;
const SETUP_SCENARIO_EXPLORATION_TINY = "exploration_tiny" as const;
const SETUP_CATEGORY_LEARNING = "learning" as const;
const SETUP_CATEGORY_CONQUEST = "conquest" as const;
const SETUP_CATEGORY_DRILLS = "drills" as const;

export const SETUP_MODE_LOCAL = "local" as const;
export const SETUP_MODE_CREATE_ONLINE = "create-online" as const;
export type SetupMode = typeof SETUP_MODE_LOCAL | typeof SETUP_MODE_CREATE_ONLINE;

export const SETUP_FILTER_ALL = "all" as const;
export const SETUP_FILTER_SOLO = "solo" as const;
export const SETUP_FILTER_HOTSEAT = "hotseat" as const;
export type SetupScenarioFilter =
  | typeof SETUP_FILTER_ALL
  | typeof SETUP_FILTER_SOLO
  | typeof SETUP_FILTER_HOTSEAT;

export type SetupScenarioKey =
  | typeof SETUP_SCENARIO_STANDARD
  | typeof SETUP_SCENARIO_SOLO_CONQUEST
  | typeof SETUP_SCENARIO_FULL_CONQUEST
  | typeof SETUP_SCENARIO_BLITZ_CONQUEST
  | typeof SETUP_SCENARIO_RECON_EXPLORE
  | typeof SETUP_SCENARIO_EXPLORATION
  | typeof SETUP_SCENARIO_EXPLORATION_TINY;

type SetupScenarioCategory =
  | typeof SETUP_CATEGORY_LEARNING
  | typeof SETUP_CATEGORY_CONQUEST
  | typeof SETUP_CATEGORY_DRILLS;

type SetupPlayerCount = 1 | 2 | 3 | 4;

/** Scenarios and drills the engine can set up. */
type EngineScenarioId = keyof typeof SCENARIO_MAPS;

export interface SetupScenarioLaunchConfig {
  readonly scenarioId: GameConfig["scenarioId"] & EngineScenarioId;
  /** A drill the server sets up in place of the scenario's own rules. */
  readonly serverScenario?: EngineScenarioId;
}

/** Player-facing grouping label for each category, shown in the adventure rail. */
export const SETUP_CATEGORY_LABELS: Record<SetupScenarioCategory, string> = {
  [SETUP_CATEGORY_LEARNING]: "熟悉战场",
  [SETUP_CATEGORY_CONQUEST]: "征服",
  [SETUP_CATEGORY_DRILLS]: "训练场",
};

export interface SetupScenarioOption {
  readonly key: SetupScenarioKey;
  readonly category: SetupScenarioCategory;
  readonly title: string;
  /** One-line objective + length, shown in the rail list. */
  readonly tagline: string;
  /** Player-facing premise paragraph, shown in the featured panel. */
  readonly premise: string;
  readonly launchConfig?: SetupScenarioLaunchConfig;
  readonly launchVariants?: Partial<Record<SetupPlayerCount, SetupScenarioLaunchConfig>>;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  readonly rounds: string;
  readonly tableLength: string;
  readonly objective: string;
}

/**
 * Scenario catalog. Keys, categories, player bounds, and launch mappings are
 * the engine contract — copy (title/tagline/premise/length) is free to edit.
 */
export const SETUP_SCENARIOS: readonly SetupScenarioOption[] = [
  {
    key: SETUP_SCENARIO_STANDARD,
    category: SETUP_CATEGORY_LEARNING,
    title: SCENARIO_DISPLAY_NAMES[SCENARIO_FIRST_RECONNAISSANCE],
    tagline: "4 轮内揭示一座城市",
    premise:
      "一名孤身斥候潜入王国的荒野边缘。在回合耗尽之前，体会昼夜节律、驾驭你的牌组，并揭开第一座大城的真面目。",
    launchConfig: { scenarioId: SCENARIO_FIRST_RECONNAISSANCE },
    minPlayers: 1,
    maxPlayers: 1,
    rounds: "4 回合",
    tableLength: "约 45 分钟",
    objective: "揭示一座城市",
  },
  {
    key: SETUP_SCENARIO_SOLO_CONQUEST,
    category: SETUP_CATEGORY_CONQUEST,
    title: SCENARIO_DISPLAY_NAMES[SCENARIO_SOLO_CONQUEST],
    tagline: "6 轮内征服两座城市",
    premise:
      "你独自上路，但议会仍需有人攻城。在三昼三夜中与 Dummy 玩家赛跑，然后攻下一座 5 级城和一座 8 级城。提前完成可获得丰厚奖励。",
    launchConfig: { scenarioId: SCENARIO_SOLO_CONQUEST },
    minPlayers: 1,
    maxPlayers: 1,
    rounds: "6 回合",
    tableLength: "约 2 小时",
    objective: "征服所有城市",
  },
  {
    key: SETUP_SCENARIO_FULL_CONQUEST,
    category: SETUP_CATEGORY_CONQUEST,
    title: "完全征服",
    tagline: "6 轮内征服所有城市",
    premise:
      "议会的完整战役。两到四名法师骑士在广阔地图上竞速，积攒实力，在对手之前攻下并守住棋盘上的每一座城。",
    launchVariants: {
      2: { scenarioId: SCENARIO_FULL_CONQUEST_2P },
      3: { scenarioId: SCENARIO_FULL_CONQUEST_3P },
      4: { scenarioId: SCENARIO_FULL_CONQUEST_4P },
    },
    minPlayers: 2,
    maxPlayers: 4,
    rounds: "6 回合",
    tableLength: "2 至 3 小时",
    objective: "征服所有城市",
  },
  {
    key: SETUP_SCENARIO_BLITZ_CONQUEST,
    category: SETUP_CATEGORY_CONQUEST,
    title: "闪电征服",
    tagline: "4 轮内竞逐城市",
    premise:
      "更短、更烈的战争。声望与法力来源在这里流转得更快——早出手、下狠手，在别人攒够力量之前夺下城池。",
    launchVariants: {
      2: { scenarioId: SCENARIO_BLITZ_CONQUEST_2P },
      3: { scenarioId: SCENARIO_BLITZ_CONQUEST_3P },
      4: { scenarioId: SCENARIO_BLITZ_CONQUEST_4P },
    },
    minPlayers: 2,
    maxPlayers: 4,
    rounds: "4 回合",
    tableLength: "60 至 90 分钟",
    objective: "率先征服者",
  },
  {
    key: SETUP_SCENARIO_RECON_EXPLORE,
    category: SETUP_CATEGORY_DRILLS,
    title: "探索楔地",
    tagline: "勘探荒野，无敌人",
    premise:
      "没有敌人，没有时间压力——只有你、地图和你的移动牌组。适合从容练习地块揭示与地形解读。",
    launchConfig: {
      scenarioId: SCENARIO_FIRST_RECONNAISSANCE,
      serverScenario: SETUP_SCENARIO_RECON_EXPLORE,
    },
    minPlayers: 1,
    maxPlayers: 1,
    rounds: "开放式演练",
    tableLength: "约 20 分钟",
    objective: "抵达城市",
  },
  {
    key: SETUP_SCENARIO_EXPLORATION,
    category: SETUP_CATEGORY_DRILLS,
    title: "郊野演练",
    tagline: "以短路径揭示一座城市",
    premise:
      "紧凑的乡野路线，适合快速检验地图与移动——短小、无敌人的演练，却完整覆盖每一次揭示决策。",
    launchConfig: {
      scenarioId: SCENARIO_FIRST_RECONNAISSANCE,
      serverScenario: SETUP_SCENARIO_EXPLORATION,
    },
    minPlayers: 1,
    maxPlayers: 1,
    rounds: "短演练",
    tableLength: "约 12 分钟",
    objective: "揭示一座城市",
  },
  {
    key: SETUP_SCENARIO_EXPLORATION_TINY,
    category: SETUP_CATEGORY_DRILLS,
    title: "微缩探索",
    tagline: "最小的地图",
    premise:
      "最小的可用配置——从集结到真实棋盘交互的最快路径，适合快速冒烟测试。",
    launchConfig: {
      scenarioId: SCENARIO_FIRST_RECONNAISSANCE,
      serverScenario: SETUP_SCENARIO_EXPLORATION_TINY,
    },
    minPlayers: 1,
    maxPlayers: 1,
    rounds: "微演练",
    tableLength: "约 5 分钟",
    objective: "揭示一座城市",
  },
] as const;

function getSetupScenario(key: SetupScenarioKey): SetupScenarioOption {
  return SETUP_SCENARIOS.find((scenario) => scenario.key === key) ?? SETUP_SCENARIOS[0]!;
}

function clampPlayerCount(count: number, scenario: SetupScenarioOption): number {
  return Math.min(Math.max(count, scenario.minPlayers), scenario.maxPlayers);
}

function toSetupPlayerCount(count: number): SetupPlayerCount {
  return Math.min(Math.max(count, 1), SETUP_MAX_PLAYERS) as SetupPlayerCount;
}

export function getSetupScenarioLaunchConfig(
  scenarioKey: SetupScenarioKey,
  playerCount: number
): SetupScenarioLaunchConfig | undefined {
  return getLaunchConfig(getSetupScenario(scenarioKey), playerCount);
}

function getLaunchConfig(
  scenario: SetupScenarioOption,
  playerCount: number
): SetupScenarioLaunchConfig | undefined {
  return scenario.launchVariants?.[toSetupPlayerCount(playerCount)] ?? scenario.launchConfig;
}

/** An example of the map this scenario is played on. */
export function getSetupScenarioMap(
  scenarioKey: SetupScenarioKey,
  playerCount: number
): readonly ScenarioMapTile[] | undefined {
  const launchConfig = getSetupScenarioLaunchConfig(scenarioKey, playerCount);
  return launchConfig && SCENARIO_MAPS[launchConfig.serverScenario ?? launchConfig.scenarioId];
}

export function createGameConfigForSetup(
  playerCount: number,
  selectedHeroes: readonly (HeroId | null)[],
  launchConfig: SetupScenarioLaunchConfig,
  enabledExpansions: readonly ExpansionId[] = []
): GameConfig | null {
  const heroIds = selectedHeroes.slice(0, playerCount);
  if (
    heroIds.length !== playerCount ||
    heroIds.some((hero) => hero == null || !isHeroAvailable(hero, enabledExpansions))
  ) {
    return null;
  }

  const playerIds = Array.from(
    { length: playerCount },
    (_, i) => `${SETUP_PLAYER_ID_PREFIX}${i}`
  );
  const seats = heroIds.map((heroId, index) => ({
    playerId: playerIds[index]!,
    heroId: heroId!,
    controller: GAME_SEAT_CONTROLLER_LOCAL,
  }));

  return {
    launchMode: playerCount > 1 ? GAME_LAUNCH_MODE_HOTSEAT : GAME_LAUNCH_MODE_SOLO,
    playerIds,
    heroIds: heroIds as HeroId[],
    seats,
    scenarioId: launchConfig.scenarioId,
    ...(launchConfig.serverScenario ? { serverScenario: launchConfig.serverScenario } : {}),
    ...(enabledExpansions.length > 0 ? { enabledExpansions } : {}),
  };
}

export interface CreateOnlineRoomParams {
  readonly playerCount: number;
  readonly scenarioId: GameConfig["scenarioId"];
  readonly heroId: HeroId;
}

interface SetupScreenProps {
  /** Callback when local setup is complete and game should start. */
  readonly onComplete?: (config: GameConfig) => void;
  /** Local (solo/hotseat) or online room creation flow. */
  readonly mode?: SetupMode;
  /** Filter available scenarios for Solo vs Hotseat flows. */
  readonly scenarioFilter?: SetupScenarioFilter;
  /** Optional callback to return to Main Menu. */
  readonly onBackToMenu?: () => void;
  /** Callback when online room creation is confirmed. */
  readonly onCreateOnlineRoom?: (params: CreateOnlineRoomParams) => void | Promise<void>;
  /** Whether an online room creation request is currently in flight. */
  readonly isCreatingRoom?: boolean;
  /** Inline error from online room creation. */
  readonly createError?: string | null;
}

const STEP_ORDER: readonly SetupStepKey[] = [
  SETUP_STEP_ADVENTURE,
  SETUP_STEP_PARTY,
  SETUP_STEP_MARCH,
];

const CREATE_ONLINE_STEPS: readonly SetupSpineStep[] = [
  { key: SETUP_STEP_ADVENTURE, numeral: "I", label: "冒险" },
  { key: SETUP_STEP_PARTY, numeral: "II", label: "你的英雄" },
];

export function filterScenariosForSetup(
  mode: SetupMode,
  scenarioFilter: SetupScenarioFilter
): readonly SetupScenarioOption[] {
  if (mode === SETUP_MODE_CREATE_ONLINE || scenarioFilter === SETUP_FILTER_HOTSEAT) {
    return SETUP_SCENARIOS.filter((scenario) => scenario.maxPlayers > 1);
  }
  if (scenarioFilter === SETUP_FILTER_SOLO) {
    return SETUP_SCENARIOS.filter((scenario) => scenario.minPlayers === 1);
  }
  return SETUP_SCENARIOS;
}

export function SetupScreen({
  onComplete,
  mode = SETUP_MODE_LOCAL,
  scenarioFilter = SETUP_FILTER_ALL,
  onBackToMenu,
  onCreateOnlineRoom,
  isCreatingRoom = false,
  createError = null,
}: SetupScreenProps) {
  const isOnlineCreate = mode === SETUP_MODE_CREATE_ONLINE;
  const availableScenarios = useMemo(
    () => filterScenariosForSetup(mode, scenarioFilter),
    [mode, scenarioFilter]
  );
  const initialScenario = availableScenarios[0] ?? SETUP_SCENARIOS[0]!;
  const initialCount = initialScenario.minPlayers;
  const initialSeatCount = isOnlineCreate ? 1 : initialCount;

  const [step, setStep] = useState<SetupStepKey>(SETUP_STEP_ADVENTURE);
  /** Highest step the player has unlocked — gates spine navigation. */
  const [maxStep, setMaxStep] = useState(0);
  const [selectedScenarioKey, setSelectedScenarioKey] = useState<SetupScenarioKey>(
    initialScenario.key
  );
  const [playerCount, setPlayerCount] = useState(initialCount);
  const [selectedHeroes, setSelectedHeroes] = useState<(HeroId | null)[]>(() =>
    Array.from({ length: initialSeatCount }, () => null)
  );
  const [enabledExpansions, setEnabledExpansions] = useState<ExpansionId[]>([]);
  /** Which seat the next hero picked goes to. */
  const [activeSeatIndex, setActiveSeatIndex] = useState(0);

  const effectiveExpansions = useMemo(
    () => (isOnlineCreate ? [] : enabledExpansions),
    [isOnlineCreate, enabledExpansions]
  );
  const availableHeroes = useMemo(
    () => getAvailableHeroes(effectiveExpansions),
    [effectiveExpansions]
  );

  const scenario = getSetupScenario(selectedScenarioKey);
  const requiredSeatCount = isOnlineCreate ? 1 : playerCount;
  const stepOrder = isOnlineCreate ? CREATE_ONLINE_STEPS : undefined;
  const stepIndex = STEP_ORDER.indexOf(step);

  const allSelected = useMemo(
    () =>
      selectedHeroes.length === requiredSeatCount &&
      selectedHeroes.every((h) => h !== null),
    [selectedHeroes, requiredSeatCount]
  );
  /** A party that has since gained an empty seat cannot jump ahead to March. */
  const reachableStep = allSelected ? maxStep : Math.min(maxStep, 1);
  const launchConfig = getLaunchConfig(scenario, playerCount);
  const isLaunchable = Boolean(launchConfig);
  const mapTiles = getSetupScenarioMap(selectedScenarioKey, playerCount);

  const resizeSeats = useCallback(
    (count: number) => {
      const targetLength = isOnlineCreate ? 1 : count;
      setSelectedHeroes((prev) =>
        Array.from({ length: targetLength }, (_, index) => prev[index] ?? null)
      );
    },
    [isOnlineCreate]
  );

  const handleScenarioChange = useCallback(
    (key: SetupScenarioKey) => {
      const next = getSetupScenario(key);
      setSelectedScenarioKey(key);
      setPlayerCount((current) => {
        const nextCount = clampPlayerCount(current, next);
        resizeSeats(nextCount);
        return nextCount;
      });
    },
    [resizeSeats]
  );

  const handlePlayerCountChange = useCallback(
    (count: number) => {
      const nextCount = clampPlayerCount(count, scenario);
      setPlayerCount(nextCount);
      resizeSeats(nextCount);
    },
    [scenario, resizeSeats]
  );

  /** Advance from Adventure → Party / Your Hero, focusing the first open seat. */
  const enterParty = useCallback(() => {
    resizeSeats(playerCount);
    setActiveSeatIndex(
      Math.max(
        selectedHeroes.findIndex((hero) => hero === null),
        0
      )
    );
    setStep(SETUP_STEP_PARTY);
    setMaxStep((m) => Math.max(m, 1));
  }, [playerCount, resizeSeats, selectedHeroes]);

  const assignHero = useCallback(
    (hero: HeroId) => {
      const next = selectedHeroes.map((seated, index) =>
        index === activeSeatIndex ? hero : seated
      );
      const firstFree = next.findIndex((seated) => seated === null);
      setSelectedHeroes(next);
      // Once the party is full, the last seat stays active so it can be changed.
      if (firstFree >= 0) setActiveSeatIndex(firstFree);
    },
    [activeSeatIndex, selectedHeroes]
  );

  const clearSeat = useCallback((index: number) => {
    setSelectedHeroes((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    setActiveSeatIndex(index);
  }, []);

  const enterMarchOrCreate = useCallback(() => {
    if (isOnlineCreate) {
      const heroId = selectedHeroes[0];
      if (!heroId || !launchConfig || !onCreateOnlineRoom) return;
      void onCreateOnlineRoom({
        playerCount,
        scenarioId: launchConfig.scenarioId,
        heroId,
      });
      return;
    }

    setStep(SETUP_STEP_MARCH);
    setMaxStep((m) => Math.max(m, 2));
  }, [isOnlineCreate, launchConfig, onCreateOnlineRoom, playerCount, selectedHeroes]);

  const goToStep = useCallback(
    (index: number) => {
      if (index === stepIndex || index > reachableStep) return;
      const target = STEP_ORDER[index]!;
      if (target === SETUP_STEP_PARTY) enterParty();
      else setStep(target);
    },
    [enterParty, reachableStep, stepIndex]
  );

  const toggleExpansion = useCallback(
    (expansionId: ExpansionId) => {
      const nextSet = new Set(enabledExpansions);
      if (nextSet.has(expansionId)) {
        nextSet.delete(expansionId);
      } else {
        nextSet.add(expansionId);
      }
      const nextExpansions = ALL_EXPANSIONS.filter((exp) => nextSet.has(exp));
      const nextAvailable = getAvailableHeroes(nextExpansions);
      const hasDisallowed = selectedHeroes.some(
        (hero) => hero !== null && !nextAvailable.includes(hero)
      );
      setEnabledExpansions(nextExpansions);
      if (hasDisallowed) {
        const nextSeats = selectedHeroes.map((hero) =>
          hero && !nextAvailable.includes(hero) ? null : hero
        );
        setSelectedHeroes(nextSeats);
      }
    },
    [enabledExpansions, selectedHeroes]
  );

  const handleLaunch = useCallback(() => {
    if (!allSelected || !launchConfig || !onComplete) return;
    const config = createGameConfigForSetup(
      playerCount,
      selectedHeroes,
      launchConfig,
      enabledExpansions
    );
    if (config) onComplete(config);
  }, [allSelected, enabledExpansions, launchConfig, playerCount, selectedHeroes, onComplete]);

  return (
    <div className="setup-screen">
      <SetupSpine
        stepIndex={stepIndex}
        maxStep={reachableStep}
        scenarioTitle={scenario.title}
        steps={stepOrder}
        subtitle={isOnlineCreate ? "创建联机游戏" : "集结"}
        isLocked={isCreatingRoom}
        onGoToStep={goToStep}
        onBackToMenu={onBackToMenu}
      />

      {step === SETUP_STEP_ADVENTURE && (
        <AdventureStep
          scenarios={availableScenarios}
          categoryLabels={SETUP_CATEGORY_LABELS}
          selectedScenarioKey={selectedScenarioKey}
          scenario={scenario}
          playerCount={playerCount}
          mapTiles={mapTiles}
          isLaunchable={isLaunchable}
          nextLabel={isOnlineCreate ? "选择你的英雄" : undefined}
          enabledExpansions={!isOnlineCreate ? enabledExpansions : undefined}
          onToggleExpansion={!isOnlineCreate ? toggleExpansion : undefined}
          onSelectScenario={handleScenarioChange}
          onPlayerCountChange={handlePlayerCountChange}
          onNext={enterParty}
        />
      )}

      {step === SETUP_STEP_PARTY && (
        <MusterStep
          availableHeroes={availableHeroes}
          seats={selectedHeroes}
          activeSeatIndex={activeSeatIndex}
          allSelected={allSelected}
          onlineRoomSize={isOnlineCreate ? playerCount : undefined}
          isSubmitting={isCreatingRoom}
          errorMessage={createError}
          onSelectSeat={setActiveSeatIndex}
          onAssignHero={assignHero}
          onClearSeat={clearSeat}
          onNext={enterMarchOrCreate}
        />
      )}

      {step === SETUP_STEP_MARCH && !isOnlineCreate && (
        <MarchReview
          scenario={scenario}
          seats={selectedHeroes}
          mapTiles={mapTiles}
          enabledExpansions={enabledExpansions}
          isLaunchable={isLaunchable}
          onBack={enterParty}
          onLaunch={handleLaunch}
        />
      )}
    </div>
  );
}
