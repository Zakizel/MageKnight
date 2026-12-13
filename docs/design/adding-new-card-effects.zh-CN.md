> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/adding-new-card-effects.md)

<a id="design-adding-new-card-effects"></a>

# 设计：添加新卡效果

**现况：** 参考文件
**日期：** 2026年1月
**目的：** 引擎新增卡牌效果类型综合指南.

<a id="overview"></a>

## 概览

此文档描述在 Mage Knight 引擎中添加新卡效果类型的完整流程，它涵盖了所有必须更新的集成点，以确保效果在所有情况下正确工作：卡的可玩性，效果解析性，撤销支持，UI 显示和测试.

**为什么这很重要：** 缺少任何集成点都会导致卡牌看起来无法玩，效果无法解析，或者撤销中断时的微妙错误. 此文件作为防止此类问题的核对表.

<a id="system-architecture-overview"></a>

## 系统架构概览

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLIENT FLOW                                        │
│                                                                              │
│  Client sends PlayerAction (PLAY_CARD) → Server validates → Command created │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         VALID ACTIONS LAYER                                  │
│                                                                              │
│  getValidActions() → getPlayableCardsForNormalTurn() / getPlayableCards... │
│                                    │                                         │
│                      ┌─────────────┴─────────────┐                          │
│                      │                           │                           │
│              effectHas*() checks          isEffectResolvable()              │
│         "Does effect type match?"     "Can effect actually execute?"        │
│                      │                           │                           │
│                      └─────────────┬─────────────┘                          │
│                                    │                                         │
│                     Both must return true for card to be playable           │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           COMMAND LAYER                                      │
│                                                                              │
│  playCardCommand.execute() → resolveEffect() → state changes + events       │
│                                    │                                         │
│                              (may require choices)                           │
│                                    │                                         │
│  playCardCommand.undo()   → reverseEffect() → restore previous state        │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                             UI LAYER                                         │
│                                                                              │
│  describeEffect() → Human-readable description for events/choices           │
└─────────────────────────────────────────────────────────────────────────────┘
```

<a id="the-two-gate-system-effecthas-and-iseffectresolvable"></a>

## 双重校验流程： effectHas *()和isEffectResolvable ()

要知道这是**关键**。卡牌效果必须经过两个独立的检查才能播放：

<a id="gate-1-effecthas-functions"></a>

### 1号门： `effectHas*()` 函数

**地点：** `packages/core/src/engine/validActions/cards.ts`

**目的：** 确定某种效应TYPE是否与当前情况有关(正常转弯、战斗阶段等)

**如何运作：**
```typescript
// For normal turns, these check if the effect is "useful"
const poweredHasUsefulEffect =
  effectHasMove(card.poweredEffect) ||
  effectHasInfluence(card.poweredEffect) ||
  effectHasHeal(card.poweredEffect) ||
  effectHasDraw(card.poweredEffect) ||
  effectHasManaGain(card.poweredEffect) ||
  effectHasModifier(card.poweredEffect) ||
  effectHasManaDrawPowered(card.poweredEffect);
```

每个`effectHas*()`函数递归检查效果和任何嵌套效应(选择，复合，有条件，缩放).

**CRITICAL:** 如果添加新的效果类型，则必须：
1. 添加一个新的 `effectHas*()` 函数， 并将其纳入可玩性检查中， OR
2. 确保已有的`effectHas*()` 函数覆盖您的新效果类型

<a id="gate-2-iseffectresolvable"></a>

### 2号门：`isEffectResolvable()`

**地点：** `packages/core/src/engine/effects/resolveEffect.ts`

**目的：** 确定效果是否实际上DO 某种赋予当前游戏状态的东西

**实例：**
- `EFFECT_DRAW_CARDS`:如果`player.deck.length > 0`,只能解决.
- `EFFECT_GAIN_HEALING`:只有在玩家手头有伤口或受伤单位时，才能解决.
- `EFFECT_MANA_DRAW_POWERED`:只有在源头有可用的骰子时才能解决.

**CRITICAL:** 如果你的效果有国家依赖的条件，你必须在`isEffectResolvable()`中添加一个案例.

<a id="common-bug-passing-gate-2-but-failing-gate-1"></a>

### 常见的bug:通过2号门但失败1号门

这是带有魔力 Draw 功率效应的bug( 2026年1月固定) :

```typescript
// isEffectResolvable() had the correct check (Gate 2 passed):
case EFFECT_MANA_DRAW_POWERED: {
  const availableDice = state.source.dice.filter(d => d.takenByPlayerId === null);
  return availableDice.length > 0;
}

// But effectHas*() checks didn't include it (Gate 1 failed):
const poweredHasUsefulEffect =
  effectHasMove(...) ||
  effectHasInfluence(...) ||
  // ... NO effectHasManaDrawPowered()!  <-- BUG: Missing check
```

结果：效果"可解",但从未被视为"有用",因此卡牌从未作为可玩性出现.

**Fix:** 添加了 `effectHasManaDrawPowered()` 函数并将其包含在可播放性检查中(参见`cards.ts:536-557`). 此文档的存在是为了防止将来出现类似的错误.

<a id="step-by-step-checklist-for-adding-a-new-effect"></a>

## 添加新效果的步进检查列表

<a id="step-1-define-the-effect-type-constant"></a>

### 第1步：定义效果类型常数

**文件：** `packages/core/src/types/effectTypes.ts`

```typescript
// Add the constant with proper typing
export const EFFECT_MY_NEW_EFFECT = "my_new_effect" as const;
```

<a id="step-2-define-the-effect-interface"></a>

### 步骤2:定义效果接口

**文件：** `packages/core/src/types/cards.ts`

```typescript
export interface MyNewEffect {
  readonly type: typeof EFFECT_MY_NEW_EFFECT;
  // Add any parameters the effect needs
  readonly amount: number;
  readonly targetType: "unit" | "player";
}
```

然后加入`CardEffect`工会：

```typescript
export type CardEffect =
  | GainMoveEffect
  | GainInfluenceEffect
  // ... existing effects ...
  | MyNewEffect;  // <-- Add here
```

<a id="step-3-add-effecthas-function-if-needed"></a>

### 步骤3:增加effectHas *() 职能(如有需要)

**文件：** `packages/core/src/engine/validActions/cards.ts`

如果您的效果代表了一个新的动作类别(不包括在现有检查中),请添加一个帮助者：

```typescript
/**
 * Check if an effect is/contains your new effect type.
 */
function effectHasMyNewEffect(effect: CardEffect): boolean {
  switch (effect.type) {
    case EFFECT_MY_NEW_EFFECT:
      return true;

    case EFFECT_CHOICE:
      return effect.options.some(opt => effectHasMyNewEffect(opt));

    case EFFECT_COMPOUND:
      return effect.effects.some(eff => effectHasMyNewEffect(eff));

    case EFFECT_CONDITIONAL:
      return effectHasMyNewEffect(effect.thenEffect) ||
        (effect.elseEffect ? effectHasMyNewEffect(effect.elseEffect) : false);

    case EFFECT_SCALING:
      return effectHasMyNewEffect(effect.baseEffect);

    default:
      return false;
  }
}
```

然后加入适当的可玩性检查中：

```typescript
// In getCardPlayabilityForNormalTurn():
const poweredHasUsefulEffect =
  effectHasMove(card.poweredEffect) ||
  // ... existing checks ...
  effectHasMyNewEffect(card.poweredEffect);  // <-- Add here

// In getCardPlayabilityForPhase() if relevant for combat
```

<a id="step-4-add-iseffectresolvable-case"></a>

### 步骤4:添加isEffectResolvable()

**文件：** `packages/core/src/engine/effects/resolveEffect.ts`

```typescript
case EFFECT_MY_NEW_EFFECT: {
  // Return true if the effect can actually do something
  // Example: check if targets exist, resources available, etc.
  const targets = findValidTargets(state, playerId, effect);
  return targets.length > 0;
}
```

**注：** 如果您的效果总是可以解的(如`EFFECT_GAIN_MOVE`),可以将其添加到"永远可以解的"案例列表中，或者让它掉入默认的`return true`.

<a id="step-5-implement-resolveeffect-case"></a>

### 步骤5:执行resolveEffect()

**文件：** `packages/core/src/engine/effects/resolveEffect.ts`

```typescript
case EFFECT_MY_NEW_EFFECT: {
  // Implement the actual effect logic
  // Return EffectResolutionResult with:
  // - state: the updated GameState
  // - description: human-readable result
  // - requiresChoice?: true if player needs to make a selection
  // - dynamicChoiceOptions?: array of effect options for choice

  const newState = applyMyNewEffect(state, playerIndex, player, effect);
  return {
    state: newState,
    description: `Applied ${effect.type} effect`,
  };
}
```

<a id="step-6-add-reverseeffect-case-for-undo-support"></a>

### 步骤6:增加reverseEffect(用于撤销支持)

**文件：** `packages/core/src/engine/effects/resolveEffect.ts`

```typescript
case EFFECT_MY_NEW_EFFECT:
  // If reversible, implement the undo logic
  return {
    ...player,
    someProperty: player.someProperty - effect.amount,
  };

  // If NOT reversible (reveals hidden info, random, etc.):
  // Return player unchanged and mark command as non-reversible
```

**CRITICAL:** 这适用于ALL可以解决的效果类型，包括：
- **条目效果**(卡牌定义中使用的)
- **中间效果** (多步骤选择链中使用的内部效应)
- **最终影响**(实际适用结果的影响)

例如，`EFFECT_CRYSTALLIZE_COLOR`是一种消耗mana令牌并赋予晶体的内部效应，尽管它从未直接用于卡定义中，MUST它有一个`reverseEffect()`的大小写，因为它是实际修改玩家状态的效果.

**逆向行动：**
- 撤销ALL 状态更改已产生的效果
- 如果消耗资源的效果AND给出了某种结果，则倒转BOTH:
  ```typescript
  case EFFECT_CRYSTALLIZE_COLOR:
    // Reverse crystallize: remove the crystal AND restore the mana token
    return {
      ...player,
      crystals: {
        ...player.crystals,
        [effect.color]: Math.max(0, player.crystals[effect.color] - 1),
      },
      pureMana: [...player.pureMana, { color: effect.color, source: "card" as const }],
    };
  ```

**当NOT 产生可逆效果时：**

效果应当NOT可逆(返回玩家不变，并确保命令集`isReversible: false`),当它们：
- **揭示隐藏信息** (绘卡显示甲板内容，显示瓦片)
- **涉及随机性** (掷骰子-结果不能"不滚动").
- **影响其他玩家** (无法撤销改变状态的事物)
- **在玩家状态外有副作用** (将共享的游戏状态像源一样修改)

对于不可逆转的效果，指挥系统通过设立检查点来处理。例如，见`CHECKPOINT_REASON_CARD_DRAWN`。

<a id="step-7-add-effect-description"></a>

### 步骤7:添加效果描述

**文件：** `packages/core/src/engine/effects/describeEffect.ts`

```typescript
case EFFECT_MY_NEW_EFFECT:
  return `Do something with amount ${effect.amount}`;
```

<a id="step-8-use-the-effect-in-card-definitions"></a>

### 步骤8:在卡牌定义中使用效果

**文件：** `packages/core/src/data/basicActions.ts` 或 `advancedActions.ts`

```typescript
[CARD_MY_CARD]: {
  id: CARD_MY_CARD,
  name: "My Card",
  cardType: DEED_CARD_TYPE_BASIC_ACTION,
  poweredBy: [MANA_RED],
  categories: [CARD_CATEGORY_SPECIAL],
  basicEffect: { type: EFFECT_MY_NEW_EFFECT, amount: 2 },
  poweredEffect: { type: EFFECT_MY_NEW_EFFECT, amount: 4 },
  sidewaysValue: 1,
},
```

<a id="step-9-write-tests"></a>

### 步骤9:写测试

**文件：** `packages/core/src/engine/__tests__/myNewEffect.test.ts`

测试所有方案 :
1. 效果在可玩卡牌中出现， 当可解析时
2. 效果确实 NOT 当无法解决时出现
3. 效果解析正确
4. 效果撤销工程( 如果可逆转)
5. 效果选择流程工作( 如果多步骤)

<a id="step-10-build-and-test"></a>

### 步骤10:构建和测试

```bash
bun run build && bun run lint && bun run test
```

<a id="complete-integration-point-checklist"></a>

## 完整的整合点核对表

添加 ANY 新效果类型时使用此清单 :

```
[ ] 1. effectTypes.ts - Add constant (EFFECT_MY_NEW_EFFECT)
[ ] 2. cards.ts - Add interface (MyNewEffectInterface)
[ ] 3. cards.ts - Add to CardEffect union type
[ ] 4. validActions/cards.ts - Add effectHas*() function (if new category)
[ ] 5. validActions/cards.ts - Add to playability checks (basic AND powered)
[ ] 6. resolveEffect.ts - Add isEffectResolvable() case
[ ] 7. resolveEffect.ts - Add resolveEffect() case
[ ] 8. resolveEffect.ts - Add reverseEffect() case (or mark non-reversible)
[ ] 9. describeEffect.ts - Add description case
[ ] 10. Card definition file - Use effect in actual card
[ ] 11. Tests - Write comprehensive tests
[ ] 12. Build - Run bun run build && bun run lint && bun run test
```

<a id="multi-step-effects-choice-chains"></a>

## 多步骤效果( 选择链)

有些效果需要多个玩家选择. `EFFECT_CARD_BOOST`, `EFFECT_MANA_DRAW_POWERED`, `EFFECT_CONVERT_MANA_TO_CRYSTAL` 使用的模式：

1. **条目效果** - 卡牌定义中使用的效果类型
2. **中间效果** - 代表每一选择步骤的内部效应
3. **最后效果** - 实际适用结果的效果

Mana Draw 电源流示例 :
```
EFFECT_MANA_DRAW_POWERED (card plays this)
    → requiresChoice: true, dynamicChoiceOptions: [EFFECT_MANA_DRAW_PICK_DIE for each die]

EFFECT_MANA_DRAW_PICK_DIE (player picks a die)
    → requiresChoice: true, dynamicChoiceOptions: [EFFECT_MANA_DRAW_SET_COLOR for each color]

EFFECT_MANA_DRAW_SET_COLOR (player picks a color)
    → Actually applies: sets die color, grants mana tokens
```

晶体化 Basic 的示例流程 :
```
EFFECT_CONVERT_MANA_TO_CRYSTAL (card plays this)
    → If only 1 color available: auto-resolve to EFFECT_CRYSTALLIZE_COLOR
    → If multiple colors: requiresChoice: true, dynamicChoiceOptions: [EFFECT_CRYSTALLIZE_COLOR for each color]

EFFECT_CRYSTALLIZE_COLOR (player picks a color OR auto-resolved)
    → Actually applies: removes mana token, grants crystal
```

所有intermediate/final效果类型都需要自己的：
- 卡牌界面
- 案件在CardEffect 工会中
- isEffectResolvable () (通常`return true` )中的案例
- resolveEffect ()中的案件
- **案件reverseEffect ()** - CRITICAL:修改状态的最终效果MUST可以撤销
- describeEffect ()中的案件

**常见的陷阱：** 忘记`reverseEffect()` 内部效应输入效应往往只是产生选择，并不修改状态，但FINAL 效应确实修改状态，需要取消支持.

<a id="common-pitfalls"></a>

## 常见陷阱

<a id="1-internal-auto-resolution-without-tracking-the-resolvedeffect-problem"></a>

### 1. 无跟踪的内部自动解决( " resolvedEffect " 问题)

**症状：** 内部效果自动解后，未正确工作. 玩家保留即使在撤销后获得的资源.

**根因：** 当`resolveEffect()` 内部链条产生不同的效果(如`EFFECT_CONVERT_MANA_TO_CRYSTAL` 自动解析到`EFFECT_CRYSTALLIZE_COLOR`)时，指令层不知道实际运行的是什么，它称`reverseEffect()` 具有原始的进入效果，没有反向逻辑.

**示例错误流量：**
```
1. Card has basicEffect: { type: EFFECT_CONVERT_MANA_TO_CRYSTAL }
2. Command stores appliedEffect = EFFECT_CONVERT_MANA_TO_CRYSTAL
3. resolveEffect() sees only 1 color, internally chains to EFFECT_CRYSTALLIZE_COLOR
4. State changes: mana token removed, crystal gained
5. User clicks undo
6. Command calls reverseEffect(player, EFFECT_CONVERT_MANA_TO_CRYSTAL)
7. reverseEffect has no case for this entry effect → falls through to default → NO-OP!
8. BUG: Crystal stays, card returns to hand = infinite crystal exploit
```

**解决方案：** 自动内部溶解时，返回`resolvedEffect`结果：

```typescript
if (availableColors.size === 1) {
  const crystallizeEffect = { type: EFFECT_CRYSTALLIZE_COLOR, color };
  const result = resolveEffect(state, playerId, crystallizeEffect);
  // CRITICAL: Tell command what actually resolved
  return { ...result, resolvedEffect: crystallizeEffect };
}
```

命令层检查和更新 `appliedEffect` :
```typescript
if (effectResult.resolvedEffect) {
  appliedEffect = effectResult.resolvedEffect;
}
```

**关键洞察力：** 此错误类发生于：
1. (在卡牌定义中)代表的入口效果具有内部效果
2. 传话团在内部`resolveEffect()` 指挥不知情
3. 输入效果没有`reverseEffect()`个大小写(因为它没有直接修改状态)

**预防：**
- 当内部链条产生不同效果时总是返回`resolvedEffect`
- OR 类似魔力 Draw的结构： 总是返回 `requiresChoice: true` 与 `dynamicChoiceOptions` , 让命令层处理自动解析

<a id="2-forgetting-effecthas-check"></a>

### 2. 忘记effectHas *() 检查
**症状：** 卡牌虽然isEffectResolvable () 返回为真，但并不显示为可玩性
**解决方案：** 添加effectHas*() 功能，并在可操作性检查中包括

<a id="3-not-handling-nested-effects"></a>

### 3. 不处理嵌入效应
**症状：** 效应单独发挥作用，但不在内部choice/compound 效应
**解决办法：** 确保effectHas *() 递归检查EFFECT_CHOICE,EFFECT_COMPOUND,EFFECT_CONDITIONAL,EFFECT_SCALING

<a id="4-missing-import"></a>

### 4. 缺少进口
**症状：** TypeScript 关于缺失类型的错误
**解决方案：** 从使用它的所有文件中导入常数 effectTypes.ts

<a id="5-combat-vs-normal-turn-context"></a>

### 5. 战斗与正常转弯
**症状：** 效应在正常转弯期间起作用，但不在战斗中起作用(反之亦然)
**解决办法：** 与`getCardPlayabilityForPhase()`和`getCardPlayabilityForNormalTurn()` 作战需要检查有关的影响

<a id="7-utility-effects-not-playable-in-combat"></a>

### 7. 战斗中无法使用的效用效应
**症状：** 具有非战斗效果的卡牌(mana增益，愈合，卡画)在战斗阶段不能演奏，尽管它们应该总是有用的.

**根因：**`getCardPlayabilityForPhase()` 只检查战斗特定效果(攻击，块，ranged/siege),而忽略"效用"效果.

**解决方案：** 在战斗阶段可操作性检查中使用`effectIsUtility()`:

```typescript
// In getCardPlayabilityForPhase():
case COMBAT_PHASE_ATTACK:
  return {
    canPlayBasic: effectHasAttack(card.basicEffect) || effectIsUtility(card.basicEffect),
    canPlayPowered: effectHasAttack(card.poweredEffect) || effectIsUtility(card.poweredEffect),
    // ...
  };
```

**哪些是功用效应：** 无论战斗阶段，总有用的效果：
- `effectHasManaGain()` - 获得马纳令牌
- `effectHasDraw()` - 绘图卡
- `effectHasHeal()` - 愈合伤口
- `effectHasModifier()` - 应用修饰器(如装甲)
- `effectHasManaDrawPowered()` - 魔力Draw/Pull 动力效应
- `effectHasCardBoost()` - 助推其他卡牌
- `effectHasCrystal()` - 获得晶体(晶体)

**在添加新效果类型时：** 如果您的效果总是有用的(不是战斗阶段的特异性),请将其添加到`effectIsUtility()`函数中，这样，具有这种效果的卡牌就可以在任何战斗阶段播放.

<a id="6-undo-breaks-after-effect"></a>

### 6. 效应后撤销
**症状：** 出牌后，有新效果的取消按钮不起作用
**解决方案：** 要么执行reverseEffect () 适当OR 将命令标为不可逆

<a id="file-reference"></a>

## 文件引用

| 文件 | 目的 |
|------|---------|
| `packages/core/src/types/effectTypes.ts` | 效果类型常数 |
| `packages/core/src/types/cards.ts` | 效果接口， CardEffect 结合， DeedCard 类型 |
| `packages/core/src/engine/validActions/cards.ts` | 卡牌的可玩性(effectHas*,getPlayableCards*) |
| `packages/core/src/engine/effects/resolveEffect.ts` | 效果解决和撤销(isEffectResolvable、resolveEffect、reverseEffect) |
| `packages/core/src/engine/effects/describeEffect.ts` | 人类可读效果描述 |
| `packages/core/src/data/basicActions.ts` | 基本行动卡定义 |
| `packages/core/src/data/advancedActions.ts` | 高级动作卡定义 |
| `packages/core/src/engine/commands/playCardCommand.ts` | 卡牌游戏命令( 使用 resolveEffect ) |

<a id="related-documents"></a>

## 有关文件

- `docs/design/mana-draw-powered-effect.md` - 复杂多步骤效应实例
- `CLAUDE.md` - 项目惯例和建设命令
