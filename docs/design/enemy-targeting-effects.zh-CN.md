> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/enemy-targeting-effects.md)

<a id="design-enemy-targeting-card-effects"></a>

# 设计： 敌方目标卡效果

<a id="overview"></a>

## 概览

这种设计可以使卡牌效果在战斗中瞄准特定的敌人，支持像Tremor,Chill,和Whirlwind这样的咒语. 设计在修复当前执行中的漏洞的同时，会发挥现有模式(选择系统，修饰系统)的杠杆作用.

<a id="target-cards"></a>

## 目标卡

| 卡牌 | 基本效果 | 动力效应 |
|------|--------------|----------------|
| **特雷莫尔** | 目标敌人得到装甲 -3, OR 所有敌人得到装甲 -2 | 目标敌人得到装甲-4, OR 所有敌人得到装甲 -3 |
| **寒冷** | 目标敌人不攻击，得到装甲 -3 | 目标敌人被击败(Lethal Chill) |
| **旋风** | 目标敌人不攻击 | 目标敌人被击败(托纳多) |

<a id="design-decisions"></a>

## 设计决定

<a id="consensus-from-multi-ai-analysis-claude-gemini-gpt"></a>

### 多方共识AI分析(Claude,双子座，GPT)

1. **重新使用现有选择流程** - 不需要新的行动类型。使用`dynamicChoiceOptions`+`RESOLVE_CHOICE_ACTION`
2. **"不攻击"的新修饰剂** - 通过修饰器系统的轨迹`DURATION_COMBAT`
3. **使用 `EFFECT_CHOICE` 表示"一个OR全部"** - 特雷莫尔的选择使用现有的选择效果模式
4. **现有范围已存在**-`SCOPE_ONE_ENEMY`和`SCOPE_ALL_ENEMIES`

<a id="critical-gaps-to-fix"></a>

### 弥补的关键差距

1. **`EFFECT_APPLY_MODIFIER` 硬码 `scope: self`** - 必须扩展为接受`scope`参数
2. **战斗不使用有效的统计** - `getEffectiveEnemyArmor()` 存在，但在战斗解析中并没有使用
3. ** `getCombatOptions` 缺少GameState ** - 没有它就不能查询修改器

---

<a id="new-types"></a>

## 新类型

<a id="effect-constants"></a>

### 效果常数

```typescript
// packages/core/src/types/effectTypes.ts

export const EFFECT_SELECT_COMBAT_ENEMY = "select_combat_enemy" as const;
export const EFFECT_RESOLVE_COMBAT_ENEMY_TARGET = "resolve_combat_enemy_target" as const;
```

<a id="effect-interfaces"></a>

### 效果接口

```typescript
// packages/core/src/types/cards.ts

/**
 * Entry effect for targeting an enemy in combat.
 * Generates dynamicChoiceOptions with one option per eligible enemy.
 */
export interface SelectCombatEnemyEffect {
  readonly type: typeof EFFECT_SELECT_COMBAT_ENEMY;
  /** Template defining what happens to the selected enemy */
  readonly template: CombatEnemyTargetTemplate;
  /** Include defeated enemies as valid targets (default: false) */
  readonly includeDefeated?: boolean;
}

/**
 * Internal effect generated as a choice option.
 * Applies the template to the specific enemy.
 */
export interface ResolveCombatEnemyTargetEffect {
  readonly type: typeof EFFECT_RESOLVE_COMBAT_ENEMY_TARGET;
  readonly enemyInstanceId: string;
  /** Stored for UI display without needing state lookup */
  readonly enemyName: string;
  readonly template: CombatEnemyTargetTemplate;
}

/**
 * Declarative template for enemy-targeted effects.
 * Cleaner than nesting full CardEffect trees.
 */
export interface CombatEnemyTargetTemplate {
  /** Modifiers to apply to the target enemy */
  readonly modifiers?: readonly {
    readonly modifier: ModifierEffect;
    readonly duration: ModifierDuration;
    readonly description?: string;
  }[];
  /** If true, defeat the enemy immediately (for powered versions) */
  readonly defeat?: boolean;
}
```

<a id="modifier-constants"></a>

### 修改常数

```typescript
// packages/core/src/types/modifierConstants.ts

export const EFFECT_ENEMY_SKIP_ATTACK = "enemy_skip_attack" as const;
```

<a id="modifier-interface"></a>

### 修改器接口

```typescript
// packages/core/src/types/modifiers.ts

/**
 * Enemy does not attack this combat.
 * Applied with SCOPE_ONE_ENEMY and DURATION_COMBAT.
 */
export interface EnemySkipAttackModifier {
  readonly type: typeof EFFECT_ENEMY_SKIP_ATTACK;
}

// Add to ModifierEffect union
export type ModifierEffect =
  | ... existing ...
  | EnemySkipAttackModifier;
```

---

<a id="extended-types-fixing-gaps"></a>

## 扩展类型( 缩小差距)

<a id="applymodifiereffect-with-scope"></a>

### ApplyModifierEffect 范围

```typescript
// packages/core/src/types/cards.ts

export interface ApplyModifierEffect {
  readonly type: typeof EFFECT_APPLY_MODIFIER;
  readonly modifier: ModifierEffect;
  readonly duration: ModifierDuration;
  readonly scope?: ModifierScope;  // NEW - defaults to SCOPE_SELF
  readonly description?: string;
}
```

---

<a id="effect-resolution"></a>

## 效果分辨率

<a id="effect_select_combat_enemy"></a>

### EFFECT_SELECT_COMBAT_ENEMY

```typescript
// packages/core/src/engine/effects/resolveEffect.ts

case EFFECT_SELECT_COMBAT_ENEMY: {
  // Gate 1: Must be in combat
  if (!state.combat) {
    return { state, description: "Not in combat" };
  }

  // Get eligible enemies
  const eligibleEnemies = state.combat.enemies.filter(
    e => effect.includeDefeated || !e.isDefeated
  );

  if (eligibleEnemies.length === 0) {
    return { state, description: "No valid enemy targets" };
  }

  // Generate choice options - one per enemy
  const choiceOptions: ResolveCombatEnemyTargetEffect[] = eligibleEnemies.map(enemy => ({
    type: EFFECT_RESOLVE_COMBAT_ENEMY_TARGET,
    enemyInstanceId: enemy.instanceId,
    enemyName: enemy.definition.name,
    template: effect.template,
  }));

  return {
    state,
    description: "Select an enemy to target",
    requiresChoice: true,
    dynamicChoiceOptions: choiceOptions,
  };
}
```

<a id="effect_resolve_combat_enemy_target"></a>

### EFFECT_RESOLVE_COMBAT_ENEMY_TARGET

```typescript
case EFFECT_RESOLVE_COMBAT_ENEMY_TARGET: {
  if (!state.combat) {
    return { state, description: "Not in combat" };
  }

  const enemy = state.combat.enemies.find(
    e => e.instanceId === effect.enemyInstanceId
  );
  if (!enemy) {
    return { state, description: "Enemy not found" };
  }

  let currentState = state;
  const descriptions: string[] = [];

  // Apply modifiers from template
  if (effect.template.modifiers) {
    for (const mod of effect.template.modifiers) {
      currentState = addModifier(currentState, {
        source: { type: SOURCE_CARD, cardId: sourceCardId as CardId, playerId },
        duration: mod.duration,
        scope: { type: SCOPE_ONE_ENEMY, enemyId: effect.enemyInstanceId },
        effect: mod.modifier,
        createdAtRound: currentState.round,
        createdByPlayerId: playerId,
      });
      if (mod.description) {
        descriptions.push(mod.description);
      }
    }
  }

  // Handle defeat
  if (effect.template.defeat) {
    // Mark enemy defeated, award fame (similar to declareAttackCommand)
    const enemyIndex = currentState.combat!.enemies.findIndex(
      e => e.instanceId === effect.enemyInstanceId
    );
    if (enemyIndex >= 0) {
      const updatedEnemies = [...currentState.combat!.enemies];
      updatedEnemies[enemyIndex] = { ...updatedEnemies[enemyIndex], isDefeated: true };

      const fameValue = enemy.definition.fame;
      const player = getPlayer(currentState, playerId);
      const newFame = player.fame + fameValue;

      currentState = {
        ...currentState,
        combat: { ...currentState.combat!, enemies: updatedEnemies },
        players: currentState.players.map(p =>
          p.id === playerId ? { ...p, fame: newFame } : p
        ),
      };
      descriptions.push(`Defeated ${effect.enemyName} (+${fameValue} fame)`);
    }
  }

  return {
    state: currentState,
    description: descriptions.join("; ") || `Targeted ${effect.enemyName}`,
  };
}
```

<a id="iseffectresolvable"></a>

### isEffectResolvable

```typescript
case EFFECT_SELECT_COMBAT_ENEMY: {
  if (!state.combat) return false;
  const eligible = state.combat.enemies.filter(
    e => effect.includeDefeated || !e.isDefeated
  );
  return eligible.length > 0;
}

case EFFECT_RESOLVE_COMBAT_ENEMY_TARGET: {
  if (!state.combat) return false;
  const enemy = state.combat.enemies.find(
    e => e.instanceId === effect.enemyInstanceId
  );
  return enemy != null && (effect.template.defeat ? true : !enemy.isDefeated);
}
```

---

<a id="modifier-query-helper"></a>

## 修改查询帮助工具

```typescript
// packages/core/src/engine/modifiers.ts

/**
 * Returns true if the enemy attacks this combat (no skip-attack modifier).
 */
export function doesEnemyAttackThisCombat(state: GameState, enemyId: string): boolean {
  const modifiers = getModifiersForEnemy(state, enemyId);
  return !modifiers.some(m => m.effect.type === EFFECT_ENEMY_SKIP_ATTACK);
}
```

---

<a id="combat-integration"></a>

## 战斗融合

<a id="fix-getcombatoptions-to-use-gamestate"></a>

### 固定 getCombatOptions 使用 GameState

```typescript
// packages/core/src/engine/validActions/combat.ts

// Change signature:
export function getCombatOptions(
  combat: CombatState,
  state: GameState  // NEW - needed for modifier queries
): CombatOptions

// In attack options - use effective armor:
const effectiveArmor = getEffectiveEnemyArmor(
  state,
  enemy.instanceId,
  enemy.definition.armor,
  resistanceCount
);

// In block options - filter out non-attacking enemies:
const attackingEnemies = combat.enemies.filter(
  e => !e.isDefeated && doesEnemyAttackThisCombat(state, e.instanceId)
);

// In damage assignment - exclude non-attacking enemies:
const enemiesRequiringAssignment = combat.enemies.filter(
  e => !e.isDefeated && !e.isBlocked && doesEnemyAttackThisCombat(state, e.instanceId)
);
```

<a id="fix-declare_attack-to-use-effective-armor"></a>

### 固定DECLARE_ATTACK 使用有效装甲

```typescript
// packages/core/src/engine/commands/combat/declareAttackCommand.ts

// Replace:
const requiredAttack = enemy.definition.armor;

// With:
const effectiveArmor = getEffectiveEnemyArmor(
  state,
  enemy.instanceId,
  enemy.definition.armor,
  resistanceCount
);
const requiredAttack = effectiveArmor;
```

---

<a id="card-definitions"></a>

## 卡牌定义

<a id="tremor--earthquake"></a>

### 地震/地震

```typescript
// packages/core/src/data/spells.ts

const TREMOR: DeedCard = {
  id: CARD_TREMOR,
  name: "Tremor",
  cardType: DEED_CARD_TYPE_SPELL,
  categories: [CARD_CATEGORY_COMBAT],
  poweredBy: [MANA_RED],

  // Basic: Target -3 OR all -2
  basicEffect: {
    type: EFFECT_CHOICE,
    options: [
      {
        type: EFFECT_SELECT_COMBAT_ENEMY,
        template: {
          modifiers: [{
            modifier: { type: EFFECT_ENEMY_STAT, stat: ENEMY_STAT_ARMOR, amount: -3, minimum: 1 },
            duration: DURATION_COMBAT,
            description: "Target enemy gets Armor -3",
          }],
        },
      },
      {
        type: EFFECT_APPLY_MODIFIER,
        scope: { type: SCOPE_ALL_ENEMIES },
        duration: DURATION_COMBAT,
        modifier: { type: EFFECT_ENEMY_STAT, stat: ENEMY_STAT_ARMOR, amount: -2, minimum: 1 },
        description: "All enemies get Armor -2",
      },
    ],
  },

  // Powered (Earthquake): Target -4 OR all -3
  poweredEffect: {
    type: EFFECT_CHOICE,
    options: [
      {
        type: EFFECT_SELECT_COMBAT_ENEMY,
        template: {
          modifiers: [{
            modifier: { type: EFFECT_ENEMY_STAT, stat: ENEMY_STAT_ARMOR, amount: -4, minimum: 1 },
            duration: DURATION_COMBAT,
            description: "Target enemy gets Armor -4",
          }],
        },
      },
      {
        type: EFFECT_APPLY_MODIFIER,
        scope: { type: SCOPE_ALL_ENEMIES },
        duration: DURATION_COMBAT,
        modifier: { type: EFFECT_ENEMY_STAT, stat: ENEMY_STAT_ARMOR, amount: -3, minimum: 1 },
        description: "All enemies get Armor -3",
      },
    ],
  },

  sidewaysValue: 1,
};
```

<a id="chill--lethal-chill"></a>

### 冷静冷却

```typescript
const CHILL: DeedCard = {
  id: CARD_CHILL,
  name: "Chill",
  cardType: DEED_CARD_TYPE_SPELL,
  categories: [CARD_CATEGORY_COMBAT],
  poweredBy: [MANA_BLUE],

  // Basic: Target doesn't attack + Armor -3
  basicEffect: {
    type: EFFECT_SELECT_COMBAT_ENEMY,
    template: {
      modifiers: [
        {
          modifier: { type: EFFECT_ENEMY_SKIP_ATTACK },
          duration: DURATION_COMBAT,
          description: "Target enemy does not attack",
        },
        {
          modifier: { type: EFFECT_ENEMY_STAT, stat: ENEMY_STAT_ARMOR, amount: -3, minimum: 1 },
          duration: DURATION_COMBAT,
          description: "Target enemy gets Armor -3",
        },
      ],
    },
  },

  // Powered (Lethal Chill): Defeat target
  poweredEffect: {
    type: EFFECT_SELECT_COMBAT_ENEMY,
    template: { defeat: true },
  },

  sidewaysValue: 1,
};
```

<a id="whirlwind--tornado"></a>

### 旋风/旋风

```typescript
const WHIRLWIND: DeedCard = {
  id: CARD_WHIRLWIND,
  name: "Whirlwind",
  cardType: DEED_CARD_TYPE_SPELL,
  categories: [CARD_CATEGORY_COMBAT],
  poweredBy: [MANA_GREEN],

  // Basic: Target doesn't attack
  basicEffect: {
    type: EFFECT_SELECT_COMBAT_ENEMY,
    template: {
      modifiers: [{
        modifier: { type: EFFECT_ENEMY_SKIP_ATTACK },
        duration: DURATION_COMBAT,
        description: "Target enemy does not attack",
      }],
    },
  },

  // Powered (Tornado): Defeat target
  poweredEffect: {
    type: EFFECT_SELECT_COMBAT_ENEMY,
    template: { defeat: true },
  },

  sidewaysValue: 1,
};
```

---

<a id="implementation-checklist"></a>

## 执行情况核对表

<a id="phase-1-core-types"></a>

### 阶段1:核心类型
- [ ] 增加`EFFECT_SELECT_COMBAT_ENEMY`至`effectTypes.ts`
- [ ] 增加`EFFECT_RESOLVE_COMBAT_ENEMY_TARGET`至`effectTypes.ts`
- [ ] 增加`EFFECT_ENEMY_SKIP_ATTACK`至`modifierConstants.ts`
- [ ] 将`SelectCombatEnemyEffect` 接口添加到 `cards.ts`
- [ ] 将`ResolveCombatEnemyTargetEffect` 接口添加到 `cards.ts`
- [ ] 将`CombatEnemyTargetTemplate` 接口添加到 `cards.ts`
- [ ] 将`EnemySkipAttackModifier` 接口添加到 `modifiers.ts`
- [ ] 更新 `CardEffect` 中加盟 `cards.ts`
- [ ] 更新 `ModifierEffect` 中加盟 `modifiers.ts`

<a id="phase-2-fix-existing-gaps"></a>

### 第二阶段：弥补现有差距
- [ ] 扩展 `ApplyModifierEffect` 以接受 `scope` 参数
- [ ] 更新 `applyModifierEffect()` 使用 `effect.scope ?? { type: SCOPE_SELF }`
- [ ] 更新 `getCombatOptions()` 签名取 `GameState`
- [ ] 更新 `getCombatOptions()` 的所有呼叫者

<a id="phase-3-effect-resolution"></a>

### 阶段3:效果解决
- [ ] 将`EFFECT_SELECT_COMBAT_ENEMY`个例加到`isEffectResolvable()`
- [ ] 将`EFFECT_RESOLVE_COMBAT_ENEMY_TARGET`个例加到`isEffectResolvable()`
- [ ] 将`EFFECT_SELECT_COMBAT_ENEMY`个例加到`resolveEffect()`
- [ ] 将`EFFECT_RESOLVE_COMBAT_ENEMY_TARGET`个例加到`resolveEffect()`
- [ ] 将说明添加到 `describeEffect()`

<a id="phase-4-modifier-system"></a>

### 阶段4:修改系统
- [ ] 向`modifiers.ts` 添加 `doesEnemyAttackThisCombat()` 帮助器
- [ ] 从修饰符导出索引

<a id="phase-5-combat-integration"></a>

### 第5阶段：战斗融合
- [ ] 更新 `getCombatOptions()` 以使用有效的装甲进行攻击选项
- [ ] 更新 `getCombatOptions()` 从块选项过滤不攻击敌人
- [ ] 更新 `getCombatOptions()` 以过滤不攻击敌人的损坏任务
- [ ] 更新 `declareAttackCommand` 使用 `getEffectiveEnemyArmor()`
- [ ] 更新 `combatValidators` 以排除跳跃攻击敌人

<a id="phase-6-card-playability"></a>

### 第6阶段：卡牌可玩性
- [ ] 添加 `effectHasEnemyTargeting()` 帮助器
- [ ] 更新 `getCardPlayabilityForPhase()` 允许在战斗中瞄准敌人

<a id="phase-7-card-definitions"></a>

### 第7阶段：卡牌定义
- [ ] 增加`CARD_TREMOR`、`CARD_CHILL`、`CARD_WHIRLWIND`至`cardIds.ts`
- [ ] 添加 Tremor 拼写定义到 `spells.ts`
- [ ] 将寒冷拼写定义添加到 `spells.ts`
- [ ] 向 `spells.ts` 添加旋风拼写定义
- [ ] 在拼写导出中注册

<a id="phase-8-tests"></a>

### 第8阶段：试验
- [ ] 测试敌人目标生成正确的选择选项
- [ ] 测试“ skip 攻击” 修饰器防止 block/damage 任务
- [ ] 测试有动力的版本正确击败敌人
- [ ] 测试 Tremor "一个或所有" 选择工作
- [ ] 试验装甲改装器在战斗中正确应用
- [ ] 用多个敌人进行测试

---

<a id="future-extensions"></a>

## 未来的扩展

该系统支持：
- **多目标化**:"选择最多2个敌人"(扩展模板与`maxTargets`).
- **有条件的瞄准**:"如果敌人有布鲁塔尔..."(在模板中加上`filter`)
- **射程瞄准**:"在任意射程上瞄准敌人"(添加`ignoreRange`旗).
- **其他 stat mods**:"Enemy Attack -2"(已经通过`EFFECT_ENEMY_STAT`支持).
