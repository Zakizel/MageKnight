> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/mana-draw-powered-effect.md)

<a id="design-mana-draw-powered-effect"></a>

# 设计： Mana Draw Powered Effect

**现况：** 核准执行
**日期：** 2026年1月
**贡献者：** 克劳德子代理，GPT-5.2,双子座3 Pro(设计审查)

<a id="overview"></a>

## 概览

对 Mana Draw 牌执行电源效果 :

> 你们当用真金去配魔力，除黄金外，别用真金去配他。你们用真金去配他，你们用真金去配他。你们用真金去配他。你们不要把它转归真金。

<a id="key-insight-no-reroll-timing"></a>

## 密钥透视： "不倒转" 时机

"别翻转"指**末转**回转，NOT 圆末回转：

1. 播放 Mana 绘图
2. 从源头取一个死， 设置为选择的颜色
3. 获得2马纳的颜色标志
4. 死因立即以新颜色回归源头
5. **转弯结束**:此死NOT 转弯(不同于正常的死用)
6. **圆末**: ALL 骰子通常倒滚(包括这一个)

**执行洞察**:既然死者立即返回，我们没有设置`player.usedDieId`,转弯端没有回滚，不需要特殊标志！.

<a id="effect-type-design"></a>

## 效果类型设计

使用 **三种效果类型** 沿用现有的 `EFFECT_CARD_BOOST` 样式 :

```typescript
// Entry point effect (used in card definition)
export const EFFECT_MANA_DRAW_POWERED = "mana_draw_powered" as const;

// Internal: Player has selected which die to take
export const EFFECT_MANA_DRAW_PICK_DIE = "mana_draw_pick_die" as const;

// Internal: Final resolution with die and color chosen
export const EFFECT_MANA_DRAW_SET_COLOR = "mana_draw_set_color" as const;
```

<a id="interfaces"></a>

### 接口

```typescript
/**
 * Mana Draw powered effect entry point.
 * Triggers die selection from the source.
 */
export interface ManaDrawPoweredEffect {
  readonly type: typeof EFFECT_MANA_DRAW_POWERED;
}

/**
 * Internal: Player selected a die. Triggers color selection.
 */
export interface ManaDrawPickDieEffect {
  readonly type: typeof EFFECT_MANA_DRAW_PICK_DIE;
  readonly dieId: string;
}

/**
 * Internal: Final resolution - set die color and gain mana tokens.
 */
export interface ManaDrawSetColorEffect {
  readonly type: typeof EFFECT_MANA_DRAW_SET_COLOR;
  readonly dieId: string;
  readonly color: BasicManaColor; // red, blue, green, white only (no gold, no black)
}
```

<a id="state-changes"></a>

## 状态变化

<a id="no-changes-needed-to-sourcedie"></a>

### 不需要更改SourceDie !

死亡随其新颜色立即返回。 因为我们在 `player.usedDieId` 中没有追踪到它， 它不会在转弯端被翻转， 圆尾正常地翻转一切 。

现有的`SourceDie`接口已经足够：
```typescript
export interface SourceDie {
  readonly id: string;
  readonly color: ManaColor;
  readonly isDepleted: boolean;
  readonly takenByPlayerId: string | null;
}
```

<a id="resolution-flow"></a>

## 决议流量

<a id="step-1-effect_mana_draw_powered"></a>

### 步骤1:EFFECT_MANA_DRAW_POWERED

1. 计算可选骰子： `source.dice.filter(d => d.takenByPlayerId === null)`
2. 成果：
   - **0 骰子**: 返回无骰子，并描述为"源头没有骰子可用"
   - **1 die**:自动选择，跳转到步骤2(返回颜色选择选项)
   - **N 骰子**:返回 `requiresChoice: true` 与 `dynamicChoiceOptions` 包含每个可用死亡一个`EFFECT_MANA_DRAW_PICK_DIE`

<a id="step-2-effect_mana_draw_pick_die"></a>

### 步骤2:EFFECT_MANA_DRAW_PICK_DIE

1. 验证死因仍然可用
2. 返回 `requiresChoice: true` , `dynamicChoiceOptions` 包含4个选项：
   - `EFFECT_MANA_DRAW_SET_COLOR { dieId, color: "red" }`
   - `EFFECT_MANA_DRAW_SET_COLOR { dieId, color: "blue" }`
   - `EFFECT_MANA_DRAW_SET_COLOR { dieId, color: "green" }`
   - `EFFECT_MANA_DRAW_SET_COLOR { dieId, color: "white" }`

<a id="step-3-effect_mana_draw_set_color"></a>

### 步骤3:EFFECT_MANA_DRAW_SET_COLOR

1. 更新死因在 `state.source.dice` 中 :
   - `color` = 所选颜色
   - `isDepleted` = 假(基本颜色从未耗尽)
   - `takenByPlayerId` = 无效(立即返回----可供他人使用)
2. 在玩家的 `manaTokens` 中添加 2 个选定颜色的 mana 符号
3. do NOT set `player.usedDieId` (防止倒转倒转)
4. 返回更新状态， 描述“ 选择死亡为 {color}, 获得 2 {color} mana ”

<a id="edge-cases"></a>

## 边缘案件

| 大小写 | 处理 |
|------|----------|
| 来源中无骰子 | `isEffectResolvable` 返回错误 |
| 其他玩家拿走的所有骰子 | 过滤出来； 如果没有保留， 则无法解决 |
| 多幅 Mana 绘图 , 以相同的方向驱动 | 每个目标都不同，自然而然 |
| 用于普通 mana + Mana 绘图的同样死法 | 正常使用设置 `usedDieId`, Mana Draw 不干扰 |

<a id="effect-descriptions-for-ui"></a>

## 效果说明(对UI)

```typescript
case EFFECT_MANA_DRAW_POWERED:
  return "Take a die from Source, set its color, gain 2 mana";

case EFFECT_MANA_DRAW_PICK_DIE:
  return `Take the ${dieColor} die`;

case EFFECT_MANA_DRAW_SET_COLOR:
  return `Set die to ${color}, gain 2 ${color} mana`;
```

<a id="implementation-checklist"></a>

## 执行情况核对表

1. [x] 将常数添加到`packages/core/src/types/effectTypes.ts`
2. [x] ~~增加`lockedUntilRoundEnd`至`SourceDie` ~~ NOT NEEDED
3. [ ] 将效果接口添加到 `packages/core/src/types/cards.ts`
4. [ ] 执行决议`packages/core/src/engine/effects/resolveEffect.ts`
5. [ ] 在`packages/core/src/engine/effects/describeEffect.ts`中增加说明
6. [ ] 更新 Mana Draw 牌定义 `packages/core/src/data/basicActions.ts`
7. [ ] 笔试用 `packages/core/src/engine/__tests__/manaDrawPowered.test.ts`
8. [ ]运行完整的测试套房和林特

<a id="files-to-modify"></a>

## 要修改的文件

- `packages/core/src/types/effectTypes.ts` - 增加3个新的常数____________________________________
- `packages/core/src/types/cards.ts` - 添加3个新接口，更新CardEffect 联合
- `packages/core/src/engine/effects/resolveEffect.ts` - 主要执行
- `packages/core/src/engine/effects/describeEffect.ts` - 效果说明
- `packages/core/src/data/basicActions.ts` - 更新卡定义
- `packages/core/src/engine/__tests__/manaDrawPowered.test.ts` - 新建测试文件
