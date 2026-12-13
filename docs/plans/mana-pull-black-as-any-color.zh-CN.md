> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/plans/mana-pull-black-as-any-color.md)

<a id="plan-mana-pull-basic-effect---black-die-as-any-color"></a>

# 计划：魔力拉基本效果——"黑色死如任何颜色"

<a id="feature-description"></a>

## 特征描述

"魔力拉"的基本效果说：
> "您可以使用额外的mana从源此转折。 **如果死亡是黑色的，请使用它来生产任何颜色的mana。**"

这与魔力 Draw 的基本效果不同，它只允许额外的死用，而无需任何色调转换.

<a id="current-state"></a>

## 当前状态

- Mana Draw和Mana Pull的基本效果使用`grantExtraSourceDie()` ,该方法应用`RULE_EXTRA_SOURCE_DIE` 修改符
- `basicActions.ts`中的评论指出："黑色作为任何颜色"奖金尚未建模
- 修饰系统已经`RULE_BLACK_AS_GOLD`和`RULE_GOLD_AS_BLACK`,但并没有"黑色如任何颜色".

<a id="approach-compound-effect-with-new-rule"></a>

## 方法：新规则的复合效应

<a id="key-insight"></a>

### 密钥透视
魔力拉的基本效果其实**两个** 效应一起应用：
1. 使用来自源头的额外 mana 死亡( 和 Mana Draw 相同)
2. 黑骰子可以用作此转弯( 新修改符) 的任何基本颜色 。

<a id="implementation-steps"></a>

### 执行步骤

<a id="step-1-add-new-rule-constant"></a>

#### 第1步：增加新的规则常数
在`modifierConstants.ts`中：
```typescript
export const RULE_BLACK_AS_ANY_COLOR = "black_as_any_color" as const;
```

<a id="step-2-update-ruleoverridemodifier-type"></a>

#### 第2步：更新RuleOverrideModifier类型
在`modifiers.ts`中，加入统治联盟：
```typescript
| typeof RULE_BLACK_AS_ANY_COLOR
```

<a id="step-3-create-compound-effect-helper"></a>

#### 步骤 3: 创建复合效果帮助器
在`basicActions.ts`中：
```typescript
function grantExtraSourceDieWithBlackAsAnyColor(): CardEffect {
  return {
    type: EFFECT_COMPOUND,
    effects: [
      grantExtraSourceDie(),
      {
        type: EFFECT_APPLY_MODIFIER,
        modifier: {
          type: EFFECT_RULE_OVERRIDE,
          rule: RULE_BLACK_AS_ANY_COLOR,
        },
        duration: DURATION_TURN,
      },
    ],
  };
}
```

<a id="step-4-update-mana-pull-card-definition"></a>

#### 第4步：更新魔力拉卡定义
```typescript
[CARD_ARYTHEA_MANA_PULL]: {
  // ...
  basicEffect: grantExtraSourceDieWithBlackAsAnyColor(),
  // ...
}
```

<a id="step-5-update-mana-validation-to-check-for-this-rule"></a>

#### 步骤5:更新 mana 验证以检查此规则
在`manaValidators.ts`中，更新`validateManaAvailable` 案件`MANA_SOURCE_DIE`:
- 当检查死彩匹配时， 如果 `RULE_BLACK_AS_ANY_COLOR` 活动且死彩为黑色， 允许任何基本颜色

在`canPayForMana`中`mana.ts`:
- 检查黑骰子时， 如果 `RULE_BLACK_AS_ANY_COLOR` 活动， 黑骰子可以产生任何基本颜色

<a id="step-6-add-tests"></a>

#### 步骤6:增加试验
测试案例 :
1. Mana Pull 基本效果适用于两个修饰符
2. RULE_BLACK_AS_ANY_COLOR 正在运行 :
   - 黑死病可以用来为需要red/blue/green/white的卡发电.
   - 黑色死亡的“ 颜色” 可以指定为任何基本颜色
3. 没有规则活动 :
   - 黑色死亡只能产生黑色的魔力(存在的行为)

<a id="files-to-modify"></a>

## 要修改的文件

1. `packages/core/src/types/modifierConstants.ts` - 添加`RULE_BLACK_AS_ANY_COLOR`
2. `packages/core/src/types/modifiers.ts` - 添加到`RuleOverrideModifier["rule"]` 工会
3. `packages/core/src/data/basicActions.ts` - 创建复合效果帮助器， 更新 Mana Pull
4. `packages/core/src/engine/validators/manaValidators.ts` - 在验证死彩时检查新规则
5. `packages/core/src/engine/validActions/mana.ts` - 审议该规则的最新情况`canPayForMana`
6. 测试新行为的文件

<a id="considerations"></a>

## 考虑因素

- 这个规则是转镜的，所以它只在魔力拉转弯时适用
- 该规则适用于魔力拉(Mana Pull)给予的额外**** 死亡使用量，但机械上它适用于该回合期间的所有黑骰子(这很好，因为你通常每回合只使用一两个骰子).
- 白天不会影响这个 - 白天通常黑骰子会耗尽， 但是，如果一个东西可以使用， 这个规则会让它产生任何颜色

<a id="alternatives-considered"></a>

## 考虑的备选方案

1. **具体死法适用于**: 更复杂，需要跟踪特定死法 ID 。 卡牌实际上并没有将这个限制在机械意义上的"死法"上——这是口味文字，只是让所有黑骰子都变得野到转弯就更简单了.

2. **使用 RULE_BLACK_AS_GOLD **:因为金子也是野性的，但有不同的时节限制，所以不太正确. "黑色如任何颜色"更直接.

3. **自定义效果类型**: Overkill - 修饰系统已经用RuleOverrideModifier处理此模式.
