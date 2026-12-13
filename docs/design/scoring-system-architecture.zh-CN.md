> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/scoring-system-architecture.md)

<a id="scoring-system-architecture"></a>

# 扫描系统架构

此文档定义了一个处理所有Mage Knight 场景评分变化的灵活评分系统的架构。 它是第443期的交付品。

<a id="table-of-contents"></a>

## 目录

1. [问题说明](#problem-statement)
2. [分解图案分析](#scoring-patterns-analysis)
3. [建筑设计](#architecture-design)
4. [类型定义](#type-definitions)
5. [执行战略](#implementation-strategy)
6. [决定：问题440 范围](#decision-issue-440-scope)
7. [执行门票](#implementation-tickets)

---

<a id="problem-statement"></a>

## 问题说明

不同的场景有着截然不同的评分规则：
- 有些人用标准成绩，有些人用不了
- 有些奖项，有些不
- Solo/co-op 有不同的基准分数计算
- 许多方案都增加了针对特定目标的奖金
- 有些场景根本不使用评分(victory by position/condition).

我们需要一个架构，让情景编造评分规则而不重复逻辑。

---

<a id="scoring-patterns-analysis"></a>

## 分解图案分析

<a id="pattern-1-base-score-mode"></a>

### 模式1:基准计分模式

确定如何计算初始分数。

| 模式 | 计算 | 设想 |
|------|-------------|-----------|
| `individual_fame` | 每个玩家自己的名声 | 竞争性设想 |
| `lowest_fame` | 在所有玩家身上的最小名声 | 共同操作方案 |
| `none` | 名声不是最后的分数 | 其他胜利条件 |

<a id="pattern-2-standard-achievements"></a>

### 模式2:标准成就

6个类别具有基准计算+可选职称奖金：

| 类别 | 基数计算 | 标题奖金 | 带奖 |
|----------|------------------|-------------|-----------|
| 最伟大的知识 | + 2/Spell, + 1/Advanced 行动 | +3 | +1 |
| 最伟大的游轮 | + 2/Artifact, +1 每2个晶体 | +3 | +1 |
| 最伟大的领袖 | + 1/unit 级(受伤=半) | +3 | +1 |
| 伟大的征服者 | + 2/shield 上 keep/tower/monastery (中文(简体) ). | +3 | +1 |
| 最伟大的冒险家 | + 2/shield 在冒险网站上 | +3 | +1 |
| 最棒的击打 | - 2/wound 在甲板上 | -3 | -1 |

**实现模式变化：**

| 模式 | 行为 | 由用户使用 |
|------|----------|---------|
| `competitive` | 奖牌， 比较所有玩家 | 多数多人假想 |
| `solo` | 计算基本分数， 无标题 | 单独设想方案 |
| `coop_best_only` | 每个类别只得最佳球员的分数，无标题 | 共同操作方案 |

<a id="pattern-3-city-conquest-module"></a>

### 模式3:城市征服模块

用于征服情景城市特有评分。

| 规则 | 点 | 页:1 |
|------|--------|-------|
| 你领头的城市 | +7 名词 | 拥有城市大部分盾牌的玩家 |
| 带着你的盾牌的城市(不是领队) | +4 名词 | 参与但不领导 |
| 最伟大的城市征服者头衔 | +5 (+2 绑定) | 仅限多人 |

<a id="pattern-4-timeefficiency-bonuses"></a>

### 图案4:Time/Efficiency

主要由solo/co-op个假设方案使用。

| 条件 | 点 | 页:1 |
|-----------|--------|-------|
| 提前完成 N 轮 | +30/round | 圆限前 |
| 留在哑巴甲板上的卡牌 | +1/card | 单独设想方案 |
| 未宣布回合结束 | +5 | 轮子自然结束 |

<a id="pattern-5-objective-completion"></a>

### 图案5:目标完成

针对特定情景目标的一般系统。

| 类型 | 示例 | 点 |
|------|---------|--------|
| 目标 | 每个城市被征服 | 每个+10 |
| 所有已完成的奖金 | 所有城市都被征服了 | +15 奖金 |
| 参与奖金 | 每个玩家都会带领一个城市 | +10 奖金 |

<a id="pattern-6-site-specific-variants"></a>

### 图案6:特定地点的变式

一些情景修改了标准成绩计算.

| 假设 | 修改 |
|----------|--------------|
| 解放地雷组织 | + 4/mine 在乡村，+ 7/mine 在核心，最伟大的解放者头衔 |
| 敦煌领主 | Dungeons/tombs 计为 4 pts( 不是 2), 最伟大的 Dungeon Crawler 标题 |

<a id="pattern-7-alternative-victory-no-scoring"></a>

### 图案7:替代胜利(无分红)

有些场景根本不用打分

| 假设 | 胜利条件 |
|----------|-------------------|
| 保留塔台( T) | 胜利点(keeps=3,塔=2). |
| 门户赛 | 先到达传送门就赢了 |

<a id="pattern-8-volkare-multipliers"></a>

### 图案8:伏尔喀乘数

独特的乘积分.

| 构成部分 | 计算 |
|-----------|-------------|
| 基地奖金 | 30/40/50 按战斗级别 |
| 剩余卡牌 | + 2/card 在Volkare的甲板上 |
| 困难乘数 | ×1/×1.5/×2 按种族级别 |

---

<a id="architecture-design"></a>

## 建筑设计

<a id="core-principle-composable-modules"></a>

### 核心原则：可编译模块

评分系统采用**模块组成模式**。

1. **基数得分模式** - 如何从名人获得起始分数
2. **成就配置** - 具有模式和超载性的标准成绩
3. **计分模块** - 附加情景特定评分组件

这使得情景可以混合和匹配评分组件，而无需代码重复.

<a id="scoring-flow"></a>

### 分解流量

```
┌────────────────────────────────────────────────────────────────┐
│                     calculateFinalScores()                      │
├────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Calculate Base Scores                                       │
│     └─ Based on baseScoreMode (individual/lowest/none)          │
│                                                                  │
│  2. Calculate Standard Achievements (if enabled)                │
│     ├─ For each category: calculate base score                  │
│     ├─ Determine winners based on mode                          │
│     └─ Award title bonuses (if competitive)                     │
│                                                                  │
│  3. Calculate Module Scores (for each enabled module)           │
│     └─ Each module returns { playerId → points } + breakdown    │
│                                                                  │
│  4. Combine All Scores                                          │
│     └─ Sum base + achievements + all modules per player         │
│                                                                  │
│  5. Determine Rankings                                          │
│     └─ Sort by total, apply tiebreakers                         │
│                                                                  │
└────────────────────────────────────────────────────────────────┘
```

<a id="module-system"></a>

### 模块系统

每个评分模块都是自成一体的，执行一个标准接口：

```typescript
interface ScoringModule {
  readonly type: string;
  // Module-specific configuration
}

interface ModuleScoreResult {
  readonly moduleType: string;
  readonly playerScores: ReadonlyMap<string, number>;
  readonly breakdown: readonly ScoreBreakdownItem[];
}
```

模块是纯函数： `(state: GameState, config: ModuleConfig) → ModuleScoreResult`

---

<a id="type-definitions"></a>

## 类型定义

<a id="scenario-scoring-configuration"></a>

### 假想计数配置

```typescript
// Base score calculation mode
const BASE_SCORE_INDIVIDUAL_FAME = "individual_fame" as const;
const BASE_SCORE_LOWEST_FAME = "lowest_fame" as const;
const BASE_SCORE_NONE = "none" as const;

type BaseScoreMode =
  | typeof BASE_SCORE_INDIVIDUAL_FAME
  | typeof BASE_SCORE_LOWEST_FAME
  | typeof BASE_SCORE_NONE;

// Achievement calculation mode
const ACHIEVEMENT_MODE_COMPETITIVE = "competitive" as const;
const ACHIEVEMENT_MODE_SOLO = "solo" as const;
const ACHIEVEMENT_MODE_COOP_BEST_ONLY = "coop_best_only" as const;

type AchievementMode =
  | typeof ACHIEVEMENT_MODE_COMPETITIVE
  | typeof ACHIEVEMENT_MODE_SOLO
  | typeof ACHIEVEMENT_MODE_COOP_BEST_ONLY;

// Standard achievement categories
const ACHIEVEMENT_GREATEST_KNOWLEDGE = "greatest_knowledge" as const;
const ACHIEVEMENT_GREATEST_LOOT = "greatest_loot" as const;
const ACHIEVEMENT_GREATEST_LEADER = "greatest_leader" as const;
const ACHIEVEMENT_GREATEST_CONQUEROR = "greatest_conqueror" as const;
const ACHIEVEMENT_GREATEST_ADVENTURER = "greatest_adventurer" as const;
const ACHIEVEMENT_GREATEST_BEATING = "greatest_beating" as const;

type AchievementCategory =
  | typeof ACHIEVEMENT_GREATEST_KNOWLEDGE
  | typeof ACHIEVEMENT_GREATEST_LOOT
  | typeof ACHIEVEMENT_GREATEST_LEADER
  | typeof ACHIEVEMENT_GREATEST_CONQUEROR
  | typeof ACHIEVEMENT_GREATEST_ADVENTURER
  | typeof ACHIEVEMENT_GREATEST_BEATING;
```

<a id="achievement-configuration"></a>

### 成就配置

```typescript
interface AchievementCategoryOverride {
  /** Override points per item (e.g., 4 for dungeons in Dungeon Lords) */
  readonly pointsPerItem?: number;
  /** Override title name */
  readonly titleName?: string;
  /** Override title bonus */
  readonly titleBonus?: number;
  /** Override tie bonus */
  readonly tieBonus?: number;
  /** Site types to include (for Conqueror/Adventurer) */
  readonly includeSiteTypes?: readonly SiteType[];
}

interface AchievementsConfig {
  readonly enabled: boolean;
  readonly mode: AchievementMode;
  /** Category-specific overrides */
  readonly overrides?: Partial<Record<AchievementCategory, AchievementCategoryOverride>>;
}
```

<a id="scoring-modules"></a>

### 计分模块

```typescript
// City Conquest Module
interface CityConquestModule {
  readonly type: "city_conquest";
  readonly leaderPoints: number;          // Default: 7
  readonly participantPoints: number;     // Default: 4
  readonly titleEnabled: boolean;
  readonly titleName: string;             // "Greatest City Conqueror"
  readonly titleBonus: number;            // Default: 5
  readonly tieBonus: number;              // Default: 2
}

// Time Efficiency Module (Solo/Co-op)
interface TimeEfficiencyModule {
  readonly type: "time_efficiency";
  readonly pointsPerEarlyRound: number;   // Default: 30
  readonly pointsPerDummyCard: number;    // Default: 1
  readonly bonusIfRoundNotAnnounced: number; // Default: 5
}

// Objective Completion Module
interface ObjectiveCompletionModule {
  readonly type: "objective_completion";
  readonly objectives: readonly {
    readonly id: string;
    readonly description: string;
    readonly pointsEach: number;
    readonly allCompletedBonus?: number;
    readonly everyPlayerParticipatedBonus?: number;
  }[];
}

// Mine Liberation Module
interface MineLiberationModule {
  readonly type: "mine_liberation";
  readonly pointsPerCountrysideMine: number;  // Default: 4
  readonly pointsPerCoreMine: number;         // Default: 7
  readonly titleEnabled: boolean;
  readonly titleName: string;                 // "Greatest Liberator"
  readonly titleBonus: number;                // Default: 5
  readonly tieBonus: number;                  // Default: 2
}

// Volkare Defeat Module
interface VolkareDefeatModule {
  readonly type: "volkare_defeat";
  readonly baseBonusByCombatLevel: readonly [number, number, number]; // [30, 40, 50]
  readonly pointsPerRemainingCard: number;    // Default: 2
  readonly multiplierByRaceLevel: readonly [number, number, number]; // [1, 1.5, 2]
}

// Victory Points Module (alternative to Fame)
interface VictoryPointsModule {
  readonly type: "victory_points";
  readonly sites: readonly {
    readonly siteType: SiteType;
    readonly points: number;
  }[];
}

type ScoringModuleConfig =
  | CityConquestModule
  | TimeEfficiencyModule
  | ObjectiveCompletionModule
  | MineLiberationModule
  | VolkareDefeatModule
  | VictoryPointsModule;
```

<a id="complete-scoring-configuration"></a>

### 完成分数配置

```typescript
interface ScenarioScoringConfig {
  /** How to calculate base score from Fame */
  readonly baseScoreMode: BaseScoreMode;

  /** Standard achievements configuration */
  readonly achievements: AchievementsConfig;

  /** Additional scoring modules enabled for this scenario */
  readonly modules: readonly ScoringModuleConfig[];

  /** Tiebreaker rules (in order of precedence) */
  readonly tiebreakers?: readonly TiebreakerRule[];
}

type TiebreakerRule =
  | "highest_level"
  | "most_cards"
  | "fewest_wounds"
  | "most_crystals"
  | "first_to_finish";
```

<a id="score-results"></a>

### 得分结果

```typescript
interface AchievementScoreResult {
  readonly category: AchievementCategory;
  readonly playerScores: ReadonlyMap<string, {
    readonly baseScore: number;
    readonly titleBonus: number;
    readonly total: number;
  }>;
  readonly winners: readonly string[];
  readonly isTied: boolean;
}

interface ModuleScoreResult {
  readonly moduleType: string;
  readonly playerScores: ReadonlyMap<string, number>;
  readonly breakdown: readonly {
    readonly playerId: string;
    readonly description: string;
    readonly points: number;
  }[];
}

interface FinalScoreResult {
  readonly playerRankings: readonly {
    readonly playerId: string;
    readonly rank: number;
    readonly baseScore: number;
    readonly achievementScore: number;
    readonly moduleScores: ReadonlyMap<string, number>;
    readonly totalScore: number;
  }[];
  readonly achievementResults: readonly AchievementScoreResult[];
  readonly moduleResults: readonly ModuleScoreResult[];
  readonly winner: string | null; // null for ties
  readonly isTied: boolean;
}
```

---

<a id="implementation-strategy"></a>

## 执行战略

<a id="file-structure"></a>

### 文件结构

```
packages/
├── shared/src/
│   └── scoring/
│       ├── index.ts              # Re-exports
│       ├── types.ts              # All scoring type definitions
│       └── constants.ts          # Scoring constants (categories, modes)
│
├── core/src/
│   └── engine/
│       └── scoring/
│           ├── index.ts          # Main calculateFinalScores()
│           ├── baseScore.ts      # Base score calculation
│           ├── achievements/
│           │   ├── index.ts      # Achievement orchestration
│           │   ├── categories.ts # Category calculation functions
│           │   └── titles.ts     # Title determination logic
│           └── modules/
│               ├── index.ts      # Module dispatcher
│               ├── cityConquest.ts
│               ├── timeEfficiency.ts
│               ├── objectives.ts
│               ├── mineLiberation.ts
│               └── volkare.ts
│
└── client/src/
    └── components/
        └── scoring/
            ├── ScoreScreen.tsx        # End game score display
            ├── AchievementCard.tsx    # Achievement category display
            └── ScoreBreakdown.tsx     # Detailed score breakdown
```

<a id="integration-points"></a>

### 融合点

1. **ScenarioConfig 扩展**:增加`scoringConfig: ScenarioScoringConfig`至`ScenarioConfig`
2. **游戏结束触发器**:在`gameEnded`成为事实时呼叫`calculateFinalScores()`
3. **GameEndedEvent **: Emit `GameEnded` 比赛结束后的过渡事件.
4. **客户国 (`ClientGameState`)**: Expose `winningPlayerId: PlayerId | null` 和可选 `finalScoreResult?: FinalScoreResult` (同时`gameEnded === false`) 直接上 `ClientGameState` ,所以重联，页面刷新，热座的交接，以及重播的帧擦擦总是使满分牌(`GameOverOverlay`)不依赖瞬间事件.

<a id="data-access-requirements"></a>

### 数据访问要求

评分系统需要读取以下内容：

| 数据 | 地点 | 用于 |
|------|----------|----------|
| 玩家名声 | `player.fame` | 底分数 |
| 玩家卡牌 | `player.hand + deck + discard` | 成绩计算 |
| 玩家单位 | `player.units` | 最伟大的领袖 |
| 玩家晶体 | `player.crystals` | 最伟大的游轮 |
| 站点所有权 | `hex.site.owner`,`hex.shield_tokens` (电线上`shieldTokens`) | Conqueror/Adventurer |
| 卡牌类型 | `getCardDefinition(id).cardType` | Knowledge/Loot/Beating |
| 回合信息 | `state.round`, `state.totalRounds` | 时间效率 |
| 城市状态 | `hex.site.is_conquered`,`hex.site.owner`,时间顺序`hex.shield_tokens` (`resolve_city_leader`) | 城市征服(# 451) |

---

<a id="decision-issue-440-scope"></a>

## 决定：问题440 范围

**决定：第440期只应执行标准成就。**

理由：
1. 标准成绩是最常用的评分部分
2. 其他模块有针对具体情况的变异，应该是单独的票
3. 将 # 440 保持在合理的范围( 复杂度： 中等是准确的)
4. 此处定义的架构可以使未来的模块逐步添加

**需更新至 #440:**
- 更新此架构的接受标准
- 添加对创建共享评分类型的依赖( 新票)
- 澄清仅执行 `achievements/` 子文件夹的 # 440

---

<a id="implementation-tickets"></a>

## 执行门票

<a id="ticket-1-scoring-type-definitions-sharedsrcscoring"></a>

### 票价1:分红类型定义(shared/src/scoring).

**标题：** 在共享软件包中添加评分系统类型定义

**说明：**
为本设计文档中定义的评分系统创建核心类型定义。这为所有评分执行提供了基础。

**要创建的文件：**
- `packages/shared/src/scoring/index.ts`
- `packages/shared/src/scoring/types.ts`
- `packages/shared/src/scoring/constants.ts`

**接受标准：**
- [ ] 执行“类型定义”部分的所有类型定义
- [ ] 类型从共享包导出
- [ ] 没有运行时间代码， 只类型
- [ ] 编造通行证

**标签：** `feature`, `P1-high`, `complexity:low`

---

<a id="ticket-2-standard-achievements-scoring-440---update"></a>

### 车票2:标准成绩计分(# 440 - 更新)

**标题：** 标准成绩分级系统

**说明：**
执行标准成绩评分系统。 这是对现有440票的更新， 以与本设计文件定义的架构保持一致 。

**由：** 车票 1 (得分类型) 封存.

**原第440号更改：**
- 从共享类型使用 `AchievementsConfig`
- 执行 `achievements/` 子文件夹结构
- 支持所有三种成就模式(竞争、独奏、coop_best_only)
- 符合定义的接口的返回 `AchievementScoreResult[]`

**标签：** `feature`, `P2-medium`, `complexity:medium`

---

<a id="ticket-3-base-score-calculation"></a>

### 票价3:基准分数计算

**标题：** 从名人处执行基准分数计算

**说明：**
实施处理所有三种模式的基准分数计算：individual_fame,lowest_fame,无.

**要创建的文件：**
- `packages/core/src/engine/scoring/baseScore.ts`

**接受标准：**
- [ ] `individual_fame` 返回每个玩家的名声
- [ ] `lowest_fame` 返回所有玩家的最低名声
- [ ] `none` 返回所有玩家的 0
- [ ] 所有模式的单位测试

**标签：** `feature`, `P2-medium`, `complexity:low`

---

<a id="ticket-4-scoring-system-orchestration"></a>

### 车票 4: 涂装系统管弦乐器

**标题：** 执行主乐谱和模块调度器

**说明：**
创建主 `calculateFinalScores()` 函数，使基础得分，成就，和模块。

**由：** 车票 1, 2, 3

**要创建的文件：**
- `packages/core/src/engine/scoring/index.ts`
- `packages/core/src/engine/scoring/modules/index.ts`

**接受标准：**
- [ ] `calculateFinalScores()` 合并所有积分组件
- [ ] 用于校正模块计算器的模块调度器路径
- [ ] 回返工作完成 `FinalScoreResult`
- [ ] 处理没有achievements/modules的假想
- [ ] 与第一侦察队合并测试

**标签：** `feature`, `P1-high`, `complexity:medium`

---

<a id="ticket-5-city-conquest-scoring-module"></a>

### 车票 5: 城市征服测量模块

**标题：** 执行城市征服评分模块

**说明：**
执行城市征服评分模块，用于Full Conquest和Blitz Conquest等情景.

**被封杀：** 车票4(12)

**要创建的文件：**
- `packages/core/src/engine/scoring/modules/cityConquest.ts`

**接受标准：**
- [x] 城市领导权+7分(`mk-engine/src/scoring.rs`,重用`end_turn::resolve_city_leader`).
- [x] 城市参与+4分(屏蔽但非领导)
- [x] 最伟大的城市征服者头衔计算(守护所以0个征服的城市不授予爵位)
- [x] 职称奖金(+5名胜者，+2名平手)
- [x] 单元测试(Full Conquest & Blitz Conquest) 单元测试(Full Conquest & Blitz Conquest) 单元测试(Full Conquest & Blitz Conquest) 单元测试(Full Conquest & Blitz Conquest) 单元测试(Full Conquest) 单元测试(Full Conquest & Blitz Conquest)

**标签：** `feature`, `P2-medium`, `complexity:low`

---

<a id="ticket-6-time-efficiency-scoring-module"></a>

### 车票6:时间效率分拣模块

**标题：** 实施时间效率评分模块

**说明：**
为solo/co-op种情景实施时间效率评分模块。

**被封杀：** 车票4(12)

**要创建的文件：**
- `packages/core/src/engine/scoring/modules/timeEfficiency.ts`

**接受标准：**
- [ ] 每回合点数提前完成
- [ ] 每张牌在假甲板上的点数
- [ ] 如果圆圆自然结束， 将获得奖金
- [ ] 单位测试

**标签：** `feature`, `P2-medium`, `complexity:low`

---

<a id="ticket-7-objective-completion-scoring-module"></a>

### 票号7:目标完成分数模块

**标题：** 实施目标完成评分模块

**说明：**
实施通用目标完成评分模块.

**被封杀：** 车票4(12)

**要创建的文件：**
- `packages/core/src/engine/scoring/modules/objectives.ts`

**接受标准：**
- [ ] 每个完成的目标的点数
- [ ] 全部完成的奖金计算
- [ ] 每个玩家参与的奖金
- [ ] 单位测试

**标签：** `feature`, `P2-medium`, `complexity:low`

---

<a id="ticket-8-scoring-ui-components"></a>

### 车票8: 票价UI 部件

**标题：** 创建游戏结束评分屏幕UI

**说明：**
创建 React 组件，以显示最终分数，成就，以及详细的细分.

**被封堵：** 车票4(12月度返回数据显示)

**要创建的文件：**
- `packages/client/src/components/scoring/ScoreScreen.tsx`
- `packages/client/src/components/scoring/AchievementCard.tsx`
- `packages/client/src/components/scoring/ScoreBreakdown.tsx`

**接受标准：**
- [ ] 显示总分的玩家排名
- [ ] 显示有突出显示的赢家的成绩类别
- [ ] 按类别分列的可扩展分解显示点
- [ ] 反应设计
- [ ] 优雅地处理绑定的分数

**标签：** `feature`, `P2-medium`, `complexity:medium`, `area:ui`

---

<a id="ticket-9-scenarioconfig-scoring-integration"></a>

### 门票9: ScenarioConfig 分数整合

**标题：** 添加scoringConfig至ScenarioConfig,并电线连接游戏结束

**说明：**
延长ScenarioConfig与新的scoringConfig字段并触发游戏端的计分计算.

**被封杀：** 车票4(12)

**要修改的文件：**
- `packages/shared/src/scenarios.ts` - 在接口中添加scoringConfig
- `packages/core/src/data/scenarios/*.ts` - 在现有假设中添加配置
- `packages/core/src/engine/commands/endRoundCommand.ts` - 游戏结束点打分
- `packages/shared/src/events/lifecycle/game.ts` - 最新情况 GameEndedEvent

**接受标准：**
- [ ] ScenarioConfig 有可选 scoringConfig 字段
- [ ] 第一次侦察有适当的分数配置
- [ ] 完全征服根茎有积分配置
- [ ] 游戏结束触发计分
- [ ] GameEndedEvent 包括满分结果
- [ ] 现有测试仍然通过

**标签：** `feature`, `P1-high`, `complexity:medium`

---

<a id="summary"></a>

## 摘要

这一架构提供：

1. **灵活性**:设想方案由可重复使用的模块构成评分规则
2. **扩展性**:无需修改现有代码即可添加新的模块.
3. **安全型**: 整个打字过程中打得很强，有品牌型号.
4. **可检验性**:纯函数使单位测试直接
5. **关注的分离**: 计算逻辑与显示的分离

执行分为9张票，可以逐步进行，两者之间有明显的依赖关系.

---

<a id="related-issues"></a>

## 相关议题

- #440 - 标准成绩计分(待更新)
- #89 - 情景
- #442 — 第一次侦察( 将使用此评分系统)
- #53 - 情景结束游戏流程(积分触发的依赖性)
