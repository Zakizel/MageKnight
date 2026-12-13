> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/concentration-card-boost.md)

<a id="design-concentration-card-boost-effect"></a>

# 设计： 聚卡助推效应

<a id="overview"></a>

## 概览
浓度的动力效应的执行设计 : “ 用这个再打一张动作卡。 免费获取其强大的( 强力) 效果。 如果效果是移动、 影响、 阻塞或攻击， 则获得+2 。 ”

这一设计是通过比较三个AI模型的建议和结合最佳想法而创建的.

<a id="core-approach"></a>

## 核心办法
- **牌定义的新效果类型** `EFFECT_CARD_BOOST`
- **重新使用选择系统** 选择哪张卡来助推(没有新的动作类型)
- **效应转化**在解析前适用+2分红(无修饰污染)
- **解决选择链** 如此增强的卡牌，选择效果正确

<a id="data-model-changes"></a>

## 数据模型变化

<a id="1-new-effect-type-constant-effecttypests"></a>

### 1. 新效果类型常数(`effectTypes.ts`)
```typescript
export const EFFECT_CARD_BOOST = "card_boost" as const;
```

<a id="2-new-effect-interface-cardsts"></a>

### 2. 新效果界面 (`cards.ts` )
```typescript
export interface CardBoostEffect {
  readonly type: typeof EFFECT_CARD_BOOST;
  readonly bonus: number;  // +2 for Concentration, +3 for Will Focus
}
```

<a id="3-internal-effect-for-choice-options"></a>

### 3. 选择选择的内部效果
```typescript
// Used internally by resolveEffect for dynamic choice generation
interface ResolveBoostTargetEffect {
  readonly type: "resolve_boost_target";
  readonly targetCardId: CardId;
  readonly bonus: number;
}
```

<a id="4-extend-effectresolutionresult"></a>

### 4. 延伸EffectResolutionResult
```typescript
interface EffectResolutionResult {
  // existing...
  readonly state: GameState;
  readonly description: string;
  readonly requiresChoice?: boolean;
  // new - allows effects to generate dynamic choices
  readonly dynamicChoiceOptions?: readonly CardEffect[];
}
```

<a id="flow"></a>

## 流动

1. **玩家玩有动力的聚力**(带有绿色mana)
2. **效应分辨率**探测`EFFECT_CARD_BOOST`:
   - 对符合条件的动作卡进行手扫描
   - 回返情况 `requiresChoice: true` 与 `dynamicChoiceOptions` 包含一个 `ResolveBoostTargetEffect` 每张合格卡
3. **发动机** 套`player.pendingChoice` 带有这些选项， 发射 `CHOICE_REQUIRED`
4. **玩家** 发送`ResolveChoiceAction` 选择哪张卡
5. **选择决议** 执行 `ResolveBoostTargetEffect` :
   - 从手移动目标牌 ~ playArea
   - 拿到目标卡`poweredEffect`
   - 应用 `addBonusToEffect(poweredEffect, +2)`
   - 解决增强效应
6. **如果增强效应是一种选择**,则另设置`pendingChoice`(选择链固定)

<a id="bonus-application-pure-function"></a>

## 奖励应用程序( ure 函数)

```typescript
function addBonusToEffect(effect: CardEffect, bonus: number): CardEffect {
  switch (effect.type) {
    case EFFECT_GAIN_MOVE:
    case EFFECT_GAIN_INFLUENCE:
    case EFFECT_GAIN_ATTACK:
    case EFFECT_GAIN_BLOCK:
      return { ...effect, amount: effect.amount + bonus };
    case EFFECT_CHOICE:
      return { ...effect, options: effect.options.map(e => addBonusToEffect(e, bonus)) };
    case EFFECT_COMPOUND:
      return { ...effect, effects: effect.effects.map(e => addBonusToEffect(e, bonus)) };
    case EFFECT_CONDITIONAL:
      return {
        ...effect,
        thenEffect: addBonusToEffect(effect.thenEffect, bonus),
        elseEffect: effect.elseEffect ? addBonusToEffect(effect.elseEffect, bonus) : undefined,
      };
    case EFFECT_SCALING:
      return { ...effect, baseEffect: addBonusToEffect(effect.baseEffect, bonus) };
    default:
      return effect; // Other effects (heal, draw, mana) unchanged
  }
}
```

<a id="card-definitions"></a>

## 卡牌定义

```typescript
[CARD_CONCENTRATION]: {
  id: CARD_CONCENTRATION,
  name: "Concentration",
  cardType: DEED_CARD_TYPE_BASIC_ACTION,
  poweredBy: [MANA_GREEN],
  categories: [CARD_CATEGORY_SPECIAL],
  basicEffect: choice(gainMana(MANA_BLUE), gainMana(MANA_WHITE), gainMana(MANA_RED)),
  poweredEffect: { type: EFFECT_CARD_BOOST, bonus: 2 },
  sidewaysValue: 1,
},

[CARD_GOLDYX_WILL_FOCUS]: {
  // ...
  poweredEffect: { type: EFFECT_CARD_BOOST, bonus: 3 },
},
```

<a id="files-to-modify"></a>

## 要修改的文件

1. `packages/core/src/types/effectTypes.ts` - 添加`EFFECT_CARD_BOOST`常数
2. `packages/core/src/types/cards.ts` - 添加`CardBoostEffect` 接口，扩展`CardEffect` 联合
3. `packages/core/src/engine/effects/resolveEffect.ts` - 处理新效果类型，增加`addBonusToEffect` 变压器
4. `packages/core/src/data/basicActions.ts` - 更新浓度(和Will Focus)定义
5. `packages/core/src/engine/commands/resolveChoiceCommand.ts` - 固定选择链
6. `packages/core/src/engine/commands/playCardCommand.ts` - 结果处理 `dynamicChoiceOptions`

<a id="eligible-cards-for-boosting"></a>

## 适合助推的卡牌

可增强的动作卡：
- 基本行动卡(伤者除外)
- 高级动作卡

NOT 符合条件：
- 伤痕( 不能玩)
- 拼音(每张卡牌文本："另一个动作卡")
- 手工( 不是动作卡)

<a id="risks--tradeoffs"></a>

## 风险和权衡

1. **选择连锁** - 如果增强卡的动力效应本身就是一种选择，我们需要支持巢`pendingChoice`。这需要固定`resolveChoiceCommand`来宣传选择。

2. **撤销的复杂度** - 当增强卡具有副作用(如图纸)时，需要检查点标记时，取消选择分辨率.

3. **战斗阶段限制** - 如果在战斗中玩过，只有在当前阶段有效的牌才有资格.

4. **效果类型覆盖** - 奖金仅适用于Move/Influence/Attack/Block. 其他效果(疗伤，抽奖，mana增益)经过没有改变，这与卡牌规则相符.

<a id="design-alternatives-considered"></a>

## 已考虑的设计替代方案

<a id="alternative-a-modifier-based-gemini"></a>

### 备选案文A:基于修改的(Gemini)
使用`RULE_FREE_POWERED_PLAY`+`EFFECT_ACTION_BONUS` 修饰剂.
- **Pro**: 更简单，再利用现有系统
- **Con**:不执行"玩在一起"的时间，分散奖金逻辑跨多个功能.
- **被拒绝**:时间漏洞有问题

<a id="alternative-b-new-action-type-sonnet"></a>

### 备选案文B:新行动类型(索内特)
创建`PlayBoostedCardAction`和`pendingBoost`状态.
- **Pro**:非常明确，干净的分离.
- **Con**: 更多的表面积(新行动，新事件，新状态场) .
- **拒绝**:选择系统再利用较清洁

<a id="alternative-c-this-design-hybrid"></a>

### 备选案文C:此设计(Hybrid)
重新使用带有动态选项+效果转换的选择系统.
- **Pro**:最小新类型，执行时间，干净的奖金应用程序
- **Con**:需要选择链式固定
- **选定**:简洁性和正确性的最佳平衡

---

*创建设计文件： 2026-01-07*
*现况：准备执行*
