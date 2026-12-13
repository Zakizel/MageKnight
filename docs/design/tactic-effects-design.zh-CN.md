> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/tactic-effects-design.md)

<a id="design-tactic-card-effects-implementation"></a>

# 设计： 战术卡效果执行

<a id="overview"></a>

## 概览

这份文件整合了三篇独立设计审查(Claude, GPT,双子座)中实施战术卡牌效果Mage Knight游戏引擎的最佳方法.

<a id="architecture-principles"></a>

## 建筑原则

1. **不可变状态更新** 遵循现有模式
2. **服务器侧`validActions`作为真相的单一来源**
3. **通过`toClientState()`过滤的秘密信息**(不是事件)
4. **种子RNG 确定性**
5. **命令+验证器管道** (`MageKnightEngine.processAction()` = 验证器 = 命令)

<a id="new-state-types"></a>

## 新建状态类型

<a id="player-state-extensions"></a>

### 玩家状态扩展

加进`packages/core/src/types/player.ts`:

```typescript
// Tactic-specific persistent state (survives across turns within a round)
export interface TacticState {
  // Mana Steal (Day 3): stored die from source
  readonly storedManaDie?: {
    readonly dieId: SourceDieId;
    readonly color: ManaColor;
  };

  // Sparing Power (Night 6): cards stored under the tactic
  readonly sparingPowerStored?: readonly CardId[];

  // The Right Moment (Day 6): extra turn queued
  readonly extraTurnPending?: boolean;

  // Mana Search (Night 3): used this turn flag
  readonly manaSearchUsedThisTurn?: boolean;
}

// Pending tactic decision (blocks other actions until resolved)
export type PendingTacticDecision =
  | { readonly type: "rethink"; readonly maxCards: 3 }
  | { readonly type: "mana_steal_pick_die" }
  | { readonly type: "preparation_pick_card"; readonly deckSnapshot: readonly CardId[] }
  | { readonly type: "midnight_meditation"; readonly maxCards: 5 }
  | { readonly type: "sparing_power_choice" };

export interface Player {
  // ... existing fields ...
  readonly tacticState: TacticState;
  readonly pendingTacticDecision: PendingTacticDecision | null;

  // Flag for "before turn" tactic handling
  readonly beforeTurnTacticPending: boolean;
}
```

<a id="validactions-extension"></a>

### ValidActions 延长

加进`packages/shared/src/validActions.ts`:

```typescript
export interface TacticEffectsOptions {
  // Activated tactics available to use
  readonly canActivate?: {
    readonly theRightMoment?: boolean;  // Day 6
    readonly longNight?: boolean;        // Night 2
    readonly midnightMeditation?: boolean; // Night 4
  };

  // Mana Search reroll available
  readonly canRerollSourceDice?: {
    readonly maxDice: 2;
    readonly mustPickDepletedFirst: boolean;
    readonly availableDice: readonly SourceDieId[];
  };

  // Pending decision that must be resolved
  readonly pendingDecision?: {
    readonly type: PendingTacticDecision["type"];
    // For preparation: visible deck cards (only sent to owning player)
    readonly deckSnapshot?: readonly CardId[];
    // For rethink/midnight_meditation: max selectable cards
    readonly maxCards?: number;
  };

  // Before-turn decision required (blocks other actions)
  readonly beforeTurnRequired?: {
    readonly tacticId: TacticId;
  };
}

export interface ValidActions {
  // ... existing fields ...
  readonly tacticEffects?: TacticEffectsOptions;
}
```

<a id="new-actions"></a>

## 新动作

加进`packages/shared/src/actions.ts`:

```typescript
// Activate a flip-to-use tactic
export const ACTIVATE_TACTIC_ACTION = "activate_tactic" as const;
export interface ActivateTacticAction {
  readonly type: typeof ACTIVATE_TACTIC_ACTION;
  readonly tacticId: TacticId;
}

// Resolve a pending tactic decision
export const RESOLVE_TACTIC_DECISION_ACTION = "resolve_tactic_decision" as const;
export interface ResolveTacticDecisionAction {
  readonly type: typeof RESOLVE_TACTIC_DECISION_ACTION;
  readonly decision: ResolveTacticDecisionPayload;
}

export type ResolveTacticDecisionPayload =
  | { readonly type: "rethink"; readonly cardIds: readonly CardId[] }
  | { readonly type: "mana_steal_pick_die"; readonly dieId: SourceDieId }
  | { readonly type: "preparation_pick_card"; readonly cardId: CardId }
  | { readonly type: "midnight_meditation"; readonly cardIds: readonly CardId[] }
  | { readonly type: "sparing_power_choice"; readonly choice: "stash" | "take" };

// Mana Search reroll action
export const REROLL_SOURCE_DICE_ACTION = "reroll_source_dice" as const;
export interface RerollSourceDiceAction {
  readonly type: typeof REROLL_SOURCE_DICE_ACTION;
  readonly dieIds: readonly SourceDieId[];
}
```

<a id="new-events"></a>

## 新事件

加进`packages/shared/src/events.ts`:

```typescript
export const TACTIC_ACTIVATED_EVENT = "tactic_activated" as const;
export interface TacticActivatedEvent {
  readonly type: typeof TACTIC_ACTIVATED_EVENT;
  readonly playerId: string;
  readonly tacticId: TacticId;
}

export const TACTIC_DECISION_RESOLVED_EVENT = "tactic_decision_resolved" as const;
export interface TacticDecisionResolvedEvent {
  readonly type: typeof TACTIC_DECISION_RESOLVED_EVENT;
  readonly playerId: string;
  readonly decisionType: PendingTacticDecision["type"];
}

export const SOURCE_DICE_REROLLED_EVENT = "source_dice_rerolled" as const;
export interface SourceDiceRerolledEvent {
  readonly type: typeof SOURCE_DICE_REROLLED_EVENT;
  readonly playerId: string;
  readonly dieIds: readonly SourceDieId[];
}
```

<a id="effect-by-effect-implementation"></a>

## 逐一执行

<a id="no-effect-tactics"></a>

### 无效果战术
- **早鸟(第1天)**:只转订单
- **发自"黄昏"(夜1号)**:仅转动订单

<a id="on-pick-effects"></a>

### 选择效果

<a id="great-start-day-5---draw-2-cards"></a>

#### 大开始( 第5天) - 绘制 2 张牌
**复杂性**:简单
**执行**:直接执行`selectTacticCommand.ts`

```typescript
if (tacticId === TACTIC_GREAT_START) {
  // Draw 2 cards
  const { cards, newDeck, newDiscard, rng: rng2 } = drawCards(
    player.deck,
    player.discard,
    2,
    state.rng
  );
  updatedPlayer = {
    ...updatedPlayer,
    hand: [...updatedPlayer.hand, ...cards],
    deck: newDeck,
    discard: newDiscard,
  };
  updatedRng = rng2;
  events.push({ type: CARDS_DRAWN_EVENT, playerId, count: cards.length });
}
```

<a id="rethink-day-2---discard-up-to-3-shuffle-discard-draw-that-many"></a>

#### 重新思考( 第2天) - 丢弃最多3个， 丢弃， 画那么多
**复杂性**:中度(需要玩家选择)
**执行**:
1. 选中时： 设置 `pendingTacticDecision = { type: "rethink", maxCards: 3 }`
2. 屏蔽推进到下一个选择器， 直至解决
3. 解析： 丢弃选中的牌 ~ 丢弃到甲板 ~ 绘制 N

<a id="mana-steal-day-3---take-a-basic-die-from-source"></a>

#### Mana Steal(第3天) - 从源头取一个基本死亡
**复杂性**:高(需要死亡选择+特殊mana源)
**执行**:
1. 选中时： 设置 `pendingTacticDecision = { type: "mana_steal_pick_die" }`
2. 解析： 存储在 `tacticState.storedManaDie` 中死亡， 标记按所摄 。
3. 更新 `getManaOptions()` 将存储的死作为有效来源包含
4. 使用时： 倒转死亡并立即返回源头

<a id="preparation-night-5---search-deck-for-any-card"></a>

#### 准备(夜间5点) - 任何卡牌的搜索甲板
**复杂度**:高(需要秘密甲板视图)
**执行**:
1. 选中时： 设置 `pendingTacticDecision = { type: "preparation_pick_card", deckSnapshot: [...deck] }`
2. 在 `toClientState()` 中： 只发送 `deckSnapshot` 给拥有玩家
3. 解析： 从甲板中移除选中的牌 + 手 + 洗牌牌

<a id="ongoing-effects"></a>

### 持续效果

<a id="planning-day-4---draw-as-if-hand-limit-1"></a>

#### 规划( 第4天) - 绘制像手限制 +1
**复杂性**:简单
**执行**:修改`endTurnCommand.ts` 绘图计算

```typescript
function getEndTurnDrawLimit(state: GameState, player: Player): number {
  let limit = getEffectiveHandLimit(state, player.id);

  // Planning: +1 if hand size >= 2 before drawing
  if (player.selectedTacticId === TACTIC_PLANNING && player.hand.length >= 2) {
    limit += 1;
  }

  return limit;
}
```

<a id="mana-search-night-3---reroll-up-to-2-source-dice-once-per-turn"></a>

#### Mana 搜索( Night 3) - 每回合翻转一次， 最多回滚2个源骰子
**复杂性**:中等
**执行**:
1. 音轨`tacticState.manaSearchUsedThisTurn`(在转弯开始时重置)
2. 加上`REROLL_SOURCE_DICE_ACTION` 并加验证：
   - 玩家有魔力搜索策略
   - 不用这个转弯
   - 还没用源头曼娜呢
   - 如果可以的话，必须先选 gold/depleted 骰子
3. 执行： 重滚选定的骰子， 设定 `manaSearchUsedThisTurn = true`

<a id="activated-effects-flip-to-use"></a>

### 激活效果( 滑动到使用)

<a id="the-right-moment-day-6---take-another-turn"></a>

#### 正确的时刻(第6天)——再转弯
**复杂性**:中等
**执行**:
1. 行动：`ACTIVATE_TACTIC_ACTION { tacticId: TACTIC_THE_RIGHT_MOMENT }`
2. 校验：未翻转，不是最后一个回合
3. 执行： 设置 `tacticFlipped = true`, `tacticState.extraTurnPending = true`
4. 在`endTurnCommand.ts`中：如果`extraTurnPending`,不要前进`currentPlayerIndex`.

<a id="long-night-night-2---shuffle-discard-put-3-random-cards-in-deck"></a>

#### 长夜(夜2) - 丢弃牌，在甲板上放3张随机卡牌
**复杂性**:中等
**执行**:
1. 校验： 面板空空， 丢弃非空， 不翻转
2. 执行 :
   - 带种子的散装抛弃物RNG
   - 先拿三张牌当新牌
   - 剩余成为丢弃物( 或空)
   - 设定 `tacticFlipped = true`

<a id="midnight-meditation-night-4---shuffle-up-to-5-cards-into-deck-draw-that-many"></a>

#### 午夜冥想(夜间4点) - 将5张牌打进甲板，画出那么多
**复杂度**:中度(需要选择牌)
**执行**:
1. 仅在转弯时(在采取任何行动之前)提供
2. 行动触发器 `pendingTacticDecision = { type: "midnight_meditation", maxCards: 5 }`
3. 解析： 将选中的牌打入甲板绘制相同的计数翻转

<a id="sparing-power-night-6---stash-or-take-stored-cards"></a>

#### 分拆电源(夜间6号) - 刷卡或取存卡
**复杂性**:高(强制性的回合前决定)
**执行**:
1. 转弯开始： 设置 `beforeTurnTacticPending = true`
2. 设定 `pendingTacticDecision = { type: "sparing_power_choice" }`
3. 解析"stash":移动 `deck[0]` 到 `tacticState.sparingPowerStored`
4. 解析“ 取” : 将存储的牌移到手， 翻转策略
5. 在`toClientState()`中：只曝光`storedCount`,而非实际卡IDs.

<a id="turn-lifecycle-integration"></a>

## 转动生命周期集成

<a id="turn-start-hook"></a>

### 转动开始钩

当玩家的转弯开始(从`endTurnCommand`或战术阶段之后):

```typescript
function applyTurnStartEffects(state: GameState, playerId: string): GameState {
  let newState = state;
  const player = getPlayer(state, playerId);

  // Reset per-turn flags
  newState = updatePlayer(newState, playerId, p => ({
    ...p,
    tacticState: {
      ...p.tacticState,
      manaSearchUsedThisTurn: false,
    },
  }));

  // Check for mandatory before-turn effects
  if (player.selectedTacticId === TACTIC_SPARING_POWER && !player.tacticFlipped) {
    newState = updatePlayer(newState, playerId, p => ({
      ...p,
      beforeTurnTacticPending: true,
      pendingTacticDecision: { type: "sparing_power_choice" },
    }));
  }

  return newState;
}
```

<a id="validactions-gating"></a>

### ValidActions 组装

当设置 `pendingTacticDecision` 或 `beforeTurnTacticPending` 时：
- 屏蔽所有正常动作( 移动、 玩牌、 攻击等)
- 仅允许 `RESOLVE_TACTIC_DECISION_ACTION`

<a id="end-of-round-cleanup"></a>

### 圆形清理结束

在`endRoundCommand.ts`中：

```typescript
function clearTacticState(player: Player): Player {
  return {
    ...player,
    tacticState: {},  // Reset all tactic state
    pendingTacticDecision: null,
    beforeTurnTacticPending: false,
    // tacticFlipped and selectedTacticId already cleared by existing logic
  };
}
```

<a id="secret-information-handling"></a>

## 秘密信息处理

<a id="toclientstate-filtering"></a>

### toClientState () 过滤

在`packages/server/src/toClientState.ts`中：

```typescript
function filterPendingTacticDecision(
  decision: PendingTacticDecision | null,
  isOwner: boolean
): Partial<PendingTacticDecision> | null {
  if (!decision) return null;

  // Preparation deck snapshot only visible to owner
  if (decision.type === "preparation_pick_card") {
    return isOwner ? decision : { type: decision.type };
  }

  return decision;
}

function filterTacticState(
  tacticState: TacticState,
  isOwner: boolean
): Partial<TacticState> {
  const filtered = { ...tacticState };

  // Sparing Power stored cards: only show count to all
  if (filtered.sparingPowerStored) {
    return {
      ...filtered,
      sparingPowerStoredCount: filtered.sparingPowerStored.length,
      sparingPowerStored: undefined,  // Hide actual cards
    };
  }

  return filtered;
}
```

<a id="edge-cases"></a>

## 边缘案件

<a id="last-turn-of-round-detection"></a>

### "最后一回合"探测器

对于右旋律验证 :

```typescript
function isLastTurnOfRound(state: GameState): boolean {
  return (
    state.endOfRoundAnnouncedBy !== null ||
    state.scenarioEndTriggered === true
  );
}
```

<a id="mana-search-must-pick-golddepleted-first"></a>

### 魔力搜索"Must Pick Gold/Depleted First"(必须选第一).

```typescript
function validateManaSearchDice(
  state: GameState,
  selectedDiceIds: SourceDieId[]
): boolean {
  const source = state.source;
  const restrictedDice = source.dice.filter(d =>
    d.isDepleted || d.color === MANA_COLOR_GOLD
  );

  // If restricted dice exist and player selected fewer than all of them,
  // all selected must be from restricted set
  if (restrictedDice.length > 0 && selectedDiceIds.length < restrictedDice.length) {
    return selectedDiceIds.every(id =>
      restrictedDice.some(d => d.id === id)
    );
  }

  return true;
}
```

<a id="empty-deck-for-preparation"></a>

### 准备的空牌

如果选中准备时甲板为空 :
- 先将丢弃物丢入甲板( 标准甲板刷新)
- 继续搜索

<a id="sparing-power-with-empty-deck"></a>

### 用空片分割电源

如果玩家选择“ stash” 但甲板是空的 :
- 取消“ 抓” 选择( 只有“ 抓” 可用)
- 或：自动滑动并取(如果尚未存储卡牌，则此为不取)

<a id="implementation-order"></a>

## 执行令

1. **基金会**(所有战术都需要):
   - 添加 `TacticState` 和 `pendingTacticDecision` 到玩家类型
   - 增加`tacticEffects`至ValidActions
   - 增加新的action/event 类型
   - 以默认值更新 `createInitialPlayer()`

2. **简单在线选** - 伟大的开始：
   - 在`selectTacticCommand`中直接执行
   - 验证抽取流动

3. ⁇ **简单持续** - 规划：
   - 修改 `endTurnCommand` 绘图计算
   - 无需采取新的行动

4. **简单激活** - 右旋：
   - `ACTIVATE_TACTIC_ACTION` + 命令
   - 在 `endTurnCommand` 中转动顺序变异

5. ⁇ **中动**——长夜：
   - Deck/discard 使用种子操纵 RNG
   - 验证激活流量

6. QQ**复杂上选** - 重新思考：
   - `pendingTacticDecision` 模式
   - 多张卡牌选择
   - 摇摆 + 画

7. **中度持续** - Mana搜索：
   - 新建重排动作
   - 每轮跟踪
   - 优先审定(第一gold/depleted)

8. **复杂前-翻转** - 分隔电源：
   - `beforeTurnTacticPending` 鳄鱼
   - 隐藏卡存储
   - 多回合积累

9. **复杂上选** - Mana Steal:
   - 玩家的死存储器
   - 特殊mana源集成
   - 回用逻辑

10. **密钥上选复杂** - 准备：
    - 秘密甲板视图
    - `toClientState()` 过滤
    - 搜索 + 洗牌

11. **复杂前-翻转** - 午夜冥想：
    - 旋转启动可选激活
    - 多张卡牌选择
    - 摇摆 + 画

<a id="testing-strategy"></a>

## 测试战略

<a id="unit-tests"></a>

### 单位测试

对于每种战术，试验在`packages/core/src/engine/__tests__/`中：

```typescript
describe("Great Start tactic", () => {
  it("draws 2 cards when selected", () => {
    const state = createTestState({
      phase: ROUND_PHASE_TACTICS,
      player: { hand: [], deck: ["card1", "card2", "card3"] }
    });

    const result = processAction(state, {
      type: SELECT_TACTIC_ACTION,
      tacticId: TACTIC_GREAT_START,
    });

    expect(result.state.players[0].hand).toHaveLength(2);
    expect(result.state.players[0].deck).toHaveLength(1);
  });
});
```

<a id="integration-tests"></a>

### 整合测试

测试全圆周期 :
- 具有选取效果的策略选择
- 具有持续效果的多个转弯
- 圆末清除战术状态

<a id="rng-determinism"></a>

### RNG 定义

所有作业shuffle/reroll必须使用种子RNG:
```typescript
it("produces deterministic results with same seed", () => {
  const state1 = createTestState({ seed: 12345 });
  const state2 = createTestState({ seed: 12345 });

  const result1 = processRethink(state1, ["card1", "card2"]);
  const result2 = processRethink(state2, ["card1", "card2"]);

  expect(result1.state.players[0].hand).toEqual(result2.state.players[0].hand);
});
```

<a id="open-questions"></a>

## 开放性问题

1. **午夜冥想时间**:它必须是最开始的动作，还是仅仅是"战斗前"?当前的设计：只有第一次动作.

2. **Sparing Power 知名度**:拥有的玩家能看见他们存储的卡牌吗？规则说"脸朝下". 当前的设计：没有，只计可见.

3. **准备甲板订单**:应该UI 显示可搜索的卡牌的顺序还是洗牌的显示？ 目前的设计：显示顺序(玩家看到甲板订单).

4. **长夜卡布局**:规则说"3张随机卡回甲板",目前设计：洗牌后，前3张成为新甲板.
