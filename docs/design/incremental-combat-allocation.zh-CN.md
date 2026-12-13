> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/design/incremental-combat-allocation.md)

<a id="incremental-combat-damage-allocation"></a>

# 增加战斗损失分配

<a id="overview"></a>

## 概览

本文件描述了作战攻击(和阻断)系统的一个重构，即使用**增量损坏分配**,而不是目前的全或全方法。

1. 在 UI 中允许适当的多敌损害分配
2. 为培训创建干净、独立的行动空间RL
3. 保留服务器上的所有游戏逻辑( 没有客户端- 侧边规则重复)
4. 修复当前断裂的攻击UI

<a id="current-problems"></a>

## 当前的问题

<a id="problem-1-ui-cant-allocate-damage-to-multiple-enemies"></a>

### 问题1:UI 不能对多个敌人造成损害

目前，点击"Attack"攻击敌人时，客户端会用ALL累积给单一敌人的伤害来建立攻击行动，不可能说"向敌人A发射3次火力，向敌人B发射5次物理".

<a id="problem-2-client-has-game-logic"></a>

### 问题2: 客户端有游戏逻辑

我给 `CombatOverlay.tsx` 的修复有客户端建筑 `AttackSource[]` 阵列，并决定要使用哪些元素，这重复了服务器逻辑和风险 client/server 的分歧 。

<a id="problem-3-rl-action-space-is-unclear"></a>

### 问题3:RL 行动空间是unclear

对于AI训练，动作空间需要离散和定界. "Y型对敌Z的Allocate X损伤"是组合式的，我们需要更简单的原子动作.

<a id="problem-4-attack-command-takes-client-specified-damage"></a>

### 问题4:攻击指挥部使用指定客户的损失

与块(从服务器侧累积器读取)不同的是，攻击命令信任客户端发送的任何`attacks[]`。这前后不一致，容易出错 。

<a id="solution-incremental-assignment"></a>

## 解决办法：递增转让

与其说大 " DECLARE_ATTACK " 行动，不如说小任务步骤：

```
PLAY_CARD (Swiftness) → accumulator.ranged += 3
ASSIGN_ATTACK(enemy_0, ranged, 1) → pendingDamage[enemy_0].physical += 1
ASSIGN_ATTACK(enemy_0, ranged, 1) → pendingDamage[enemy_0].physical += 1
ASSIGN_ATTACK(enemy_0, ranged, 1) → pendingDamage[enemy_0].physical += 1
END_PHASE → resolve pending damage, defeat enemy_0 (3 >= 3 armor)
```

<a id="new-state-structures"></a>

## 新国家结构

<a id="combatstate-changes"></a>

### CombatState 变动

```typescript
interface CombatState {
  // ... existing fields ...

  // NEW: Pending damage assigned to each enemy (before resolution)
  pendingDamage: {
    [enemyInstanceId: string]: {
      physical: number;
      fire: number;
      ice: number;
      coldFire: number;
    }
  };
}
```

<a id="combataccumulator-changes"></a>

### CombatAccumulator 变动

```typescript
interface CombatAccumulator {
  attack: AccumulatedAttack;      // What you've gained from cards
  assignedAttack: AccumulatedAttack;  // NEW: What's been assigned to enemies
  // Available = attack - assignedAttack

  block: number;
  blockElements: ElementalAttackValues;
  blockSources: BlockSource[];
}
```

<a id="new-actions"></a>

## 新动作

<a id="assign_attack_action"></a>

### ASSIGN_ATTACK_ACTION

```typescript
interface AssignAttackAction {
  type: "ASSIGN_ATTACK";
  enemyInstanceId: string;
  attackType: "ranged" | "siege" | "melee";
  element: "physical" | "fire" | "ice" | "coldFire";
  amount: number;  // Usually 1 for AI, can be more for UI batching
}
```

<a id="unassign_attack_action"></a>

### UNASSIGN_ATTACK_ACTION

```typescript
interface UnassignAttackAction {
  type: "UNASSIGN_ATTACK";
  enemyInstanceId: string;
  attackType: "ranged" | "siege" | "melee";
  element: "physical" | "fire" | "ice" | "coldFire";
  amount: number;
}
```

<a id="new-validactions-structure"></a>

## 新建 ValidActions 结构

<a id="combatoptions-updated"></a>

### CombatOptions (更新)

```typescript
interface CombatOptions {
  phase: CombatPhase;
  canEndPhase: boolean;

  // Available attack pool (what you can still assign)
  availableAttack: {
    ranged: number;
    siege: number;
    melee: number;
    fireRanged: number;
    fireSiege: number;
    fireMelee: number;
    iceRanged: number;
    iceSiege: number;
    iceMelee: number;
    coldFireMelee: number;
    // Note: physical is the base (non-elemental) for each type
  };

  // Enemy states with pending damage
  enemies: EnemyAttackState[];

  // Valid discrete actions
  assignableAttacks: AssignAttackOption[];
  unassignableAttacks: UnassignAttackOption[];
}
```

<a id="enemyattackstate"></a>

### EnemyAttackState

服务器计算 ALL 有效性值 - 客户端只是显示它们.

```typescript
interface EnemyAttackState {
  enemyInstanceId: string;
  enemyName: string;
  armor: number;
  isDefeated: boolean;
  isFortified: boolean;
  requiresSiege: boolean;  // In ranged/siege phase

  // Raw pending damage (what's been assigned)
  pendingDamage: {
    physical: number;
    fire: number;
    ice: number;
    coldFire: number;
  };

  // Effective pending damage (after resistances applied)
  // Server calculates this - client does NOT duplicate resistance logic
  effectiveDamage: {
    physical: number;
    fire: number;
    ice: number;
    coldFire: number;
  };

  // Total effective damage (sum of effectiveDamage)
  totalEffectiveDamage: number;

  // Can this enemy be defeated with current pending?
  canDefeat: boolean;

  // Enemy resistances (for UI to show warnings)
  resistances: {
    physical: boolean;
    fire: boolean;
    ice: boolean;
  };
}
```

<a id="assignattackoption"></a>

### AssignAttackOption

每个条目都是ONE /玩家可以采取的离散动作AI.

```typescript
interface AssignAttackOption {
  enemyInstanceId: string;
  attackType: "ranged" | "siege" | "melee";
  element: "physical" | "fire" | "ice" | "coldFire";
  amount: number;  // Usually 1
}
```

<a id="server-logic"></a>

## 服务器逻辑

<a id="assign-attack-command"></a>

### 指定攻击命令

```typescript
// ASSIGN_ATTACK command
// isReversible: true (can undo until END_PHASE)

execute(state) {
  // 1. Validate: player has this attack type/element available
  // 2. Move from available → assigned in accumulator
  // 3. Add to combat.pendingDamage[enemyId]
  // 4. Return updated state
}

undo(state) {
  // Reverse: move from assigned → available, remove from pendingDamage
}
```

<a id="end-combat-phase-resolution"></a>

### 结束战斗阶段分辨率

当`END_COMBAT_PHASE` 被调用(从RANGED_SIEGE或ATTACK中过渡):

```typescript
// For each enemy with pendingDamage:
//   1. Calculate effective damage (apply resistances)
//   2. If effective >= armor: mark defeated, grant fame
//   3. Clear pendingDamage for that enemy
//   4. Clear assignedAttack from accumulator

// If transitioning to next phase (not ending combat):
//   - Refund any unresolved pendingDamage back to available
//   - Or just clear it (design decision - see below)
```

<a id="effectiveness-calculation"></a>

### 有效性计算

服务器使用已有的 `elementalCalc.ts` 逻辑 :

```typescript
function calculateEffectiveDamage(
  pending: ElementalDamage,
  resistances: Resistances
): ElementalDamage {
  return {
    physical: resistances.physical ? Math.floor(pending.physical / 2) : pending.physical,
    fire: resistances.fire ? Math.floor(pending.fire / 2) : pending.fire,
    ice: resistances.ice ? Math.floor(pending.ice / 2) : pending.ice,
    coldFire: (resistances.fire && resistances.ice)
      ? Math.floor(pending.coldFire / 2)
      : pending.coldFire,
  };
}
```

<a id="client-ui"></a>

## 客户 UI

<a id="no-game-logic-in-client"></a>

### 客户端中没有游戏逻辑

客户端从服务器接收所有计算值 :

```tsx
function EnemyDamageDisplay({ enemy }: { enemy: EnemyAttackState }) {
  const { pendingDamage, effectiveDamage, totalEffectiveDamage, armor, canDefeat, resistances } = enemy;

  return (
    <div>
      {/* Show each element's raw → effective */}
      {pendingDamage.fire > 0 && (
        <div className={resistances.fire ? "inefficient" : ""}>
          🔥 {pendingDamage.fire} → {effectiveDamage.fire}
          {resistances.fire && " (resisted!)"}
        </div>
      )}
      {pendingDamage.ice > 0 && (
        <div className={resistances.ice ? "inefficient" : ""}>
          ❄️ {pendingDamage.ice} → {effectiveDamage.ice}
          {resistances.ice && " (resisted!)"}
        </div>
      )}

      {/* Progress bar */}
      <div>{totalEffectiveDamage} / {armor}</div>

      {/* Defeat indicator */}
      {canDefeat && <div className="can-defeat">✓ Can Defeat!</div>}
    </div>
  );
}
```

<a id="inefficiency-feedback"></a>

### 效率低下的反馈

客户端可以通过比较服务器值来显示"效率低下！":

```tsx
const prevEffective = usePrevious(enemy.totalEffectiveDamage);
const gained = enemy.totalEffectiveDamage - (prevEffective ?? 0);
const assigned = /* track what we just assigned */;

if (assigned > 0 && gained < assigned) {
  // Show "resisted!" animation - damage was halved
}
```

没有游戏逻辑 - 只是比较数字。

<a id="rl-action-space"></a>

## RL 行动空间

在RANGED_SIEGE或ATTACK阶段：

```python
actions = []

# Play cards (existing)
for card in validActions.playCard.cards:
    if card.canPlayBasic:
        actions.append(("PLAY_CARD", card.cardId, False))
    if card.canPlayPowered:
        actions.append(("PLAY_CARD", card.cardId, True))

# Assign attacks (from server-computed list)
for opt in validActions.combat.assignableAttacks:
    actions.append(("ASSIGN_ATTACK", opt.enemyInstanceId, opt.attackType, opt.element))

# Unassign (optional, for exploration)
for opt in validActions.combat.unassignableAttacks:
    actions.append(("UNASSIGN_ATTACK", opt.enemyInstanceId, opt.attackType, opt.element))

# End phase
if validActions.combat.canEndPhase:
    actions.append(("END_PHASE",))
```

AI 学习：
- 将火分给耐火的敌人看见effectiveDamage是一半学会避免
- 需要达到装甲阈值 + 学会在 END_PHASE 之前积累足够多
- 可撤销任务 − 可以探索不同的分配方式

<a id="implementation-phases"></a>

## 执行阶段

<a id="phase-1-foundation-state--types--complete"></a>

### 第一阶段：基础(国家+类型)COMPLETE
**目标**:增加新的国家结构，不打破任何东西

- [x] 在`core/src/types/combat.ts`中增加`pendingDamage`至`CombatState`
- [x] 在`core/src/types/player.ts`中增加`assignedAttack`至`CombatAccumulator`
- [x] 增加`ASSIGN_ATTACK_ACTION`、`UNASSIGN_ATTACK_ACTION`至`shared/src/actions.ts`
- [x] 将新的ValidActions 类型添加到 `shared/src/types/validActions.ts`
- [x] 更新 `createCombatState()` 初始化 `pendingDamage: {}`
- [x] 更新`createEmptyCombatAccumulator()`,包括`assignedAttack`

**校验**:  ⁇  `pnpm build && pnpm test`通过，行为不变.

<a id="phase-2-server-commands--complete"></a>

### 第二阶段：服务器命令COMPLETE
**目标**:执行新的命令(尚未需要)

- [x] 在 `core/src/engine/commands/combat/` 中创建 `assignAttackCommand.ts`
- [x] 创建 `unassignAttackCommand.ts`
- [x] 在 `core/src/engine/commands/factories/combat.ts` 中添加命令工厂
- [x] 在 `core/src/engine/validators/combatValidators.ts` 中添加验证符
  - `validateAssignAttackInCombat` - 必须参加战斗
  - `validateAssignAttackPhase` - 仅在RANGED_SIEGE或ATTACK阶段
  - `validateAssignAttackTargetEnemy` - 敌人存在，没有被击败
  - `validateUnassignAttackTargetEnemy` - 敌人存在
  - `validateHasAvailableAttack` - 玩家有足够的攻击权限来分配
  - `validateHasAssignedToUnassign` - 分配到未指派的足够
  - `validateAssignAttackTypeForPhase` - 攻击类型匹配阶段规则
  - `validateAssignAttackFortification` - 强化的敌人需要在不同阶段进行包围
- [x] 为新命令进行写制单元测试(17次测试在`incrementalAttack.test.ts`中)
- [x] 增加新事件： `ATTACK_ASSIGNED`, `ATTACK_UNASSIGNED`
- [x] 从 `CombatOptions` 中删除遗留 `attacks` 字段( 修正前行， 而不是后行相配)

**验证**: QQ新指令测试合格，总测试通过807次.

<a id="phase-3-validactions-update--complete"></a>

### 第3阶段：ValidActions 更新COMPLETE
**目标**:服务器计算和发送新任务信息

- [x] 更新`getCombatOptions()` in `core/src/engine/validActions/combat.ts`
- [x] 添加帮助计算 `availableAttack` (累积 - 指定)
- [x] 添加帮助计算器( 每个敌人为 `effectiveDamage` )
- [x] 根据可用的攻击和相位规则生成列表 `assignableAttacks`
- [x] 根据未决损害生成`unassignableAttacks` 清单

**验证**:  ⁇ `combatValidActions.test.ts` 22次测试，总测试通过. 804次.

<a id="phase-4-end-phase-resolution--complete"></a>

### 第4阶段：结束阶段决议COMPLETE
**目标**:END_COMBAT_PHASE 解决待处理损害

- [x] 修改 `endCombatPhaseCommand.ts` 解决 `pendingDamage`
- [x] 在分辨率时应用电阻计算
- [x] 打败那些有效的... ... 盔甲的敌人
- [x] 解决后清理待决和指派的任务
- [x] 处理阶段过渡中未解决的损害refund/clear

**验证**:___________________________________ `endPhaseResolution.test.ts`815次通过的总测试

<a id="phase-5-ui-migration--complete"></a>

### 第5阶段：UI 迁移COMPLETE
**目标**:客户使用新的增量流动

- [x] 更新 `CombatOverlay.tsx` 以显示每个敌人待决损害
- [x] 增加损害转让的+/-控制或输入
- [x] 显示有效损坏( 从服务器) vs 原始
- [x] 指派给抗敌时显示抗敌警告
- [x] 当`canDefeat: true` 时显示“可击败！”
- [x] 删除旧 `buildAttackAction()` 代码
- [x] 从 `EnemyCard.tsx` 中删除 `LegacyAttackOption` 占位符

**验证**:EnemyCard 增加分配UI,CombatOverlay 通行证道具

<a id="phase-6-block-phase--deferred"></a>

### 第6阶段： 封建阶段DEFERRED
**现状**:推迟-目前的区块系统运作良好

**理由**:与攻击不同的是，阻塞是根本不同的：
- **单一目标**:一次对一个敌人适用区块(没有分配问题)
- **全或无**:达到门槛或失败(无部分转让)
- **当前UI 工程**:显示累积对需要的，在足够时指定

递增攻击系统解决了**多敌体损害分配**。由于阻塞没有这种复杂性，现有的系统就足够了。如果：
- RL 培训揭示了行动空间问题
- UX 反馈表明，可逆性阻断有助于

最初的任务(供今后参考):
- [ ] 增加`pendingBlock`至`CombatState`
- [ ] 增加`assignedBlock`至`CombatAccumulator`
- [ ] 创建 `ASSIGN_BLOCK_ACTION`, `UNASSIGN_BLOCK_ACTION`
- [ ] 更新END_COMBAT_PHASE 中的块分辨率
- [ ] 递增区块任务更新UI

<a id="phase-7-cleanup--complete"></a>

### 第7阶段：清理COMPLETE
**目标**:标记折旧代码，确保清洁分离

- [x] 标记 `DECLARE_ATTACK_ACTION` 作折旧(用于测试，从UI中删除)
- [x] 从客户端中删除旧的`buildAttackAction()` (在第五阶段处理)
- [x] 验证客户端只使用递增动作
- [~] 更新所有测试以使用新流( 延迟 - 现有测试仍然验证游戏规则)

**决定**:
- `DECLARE_ATTACK_ACTION` 保存用于测试：测试验证了核心游戏规则(抵抗，装甲，多目标). 转换它们不会带来什么好处，因为两个系统都工作正确.
- 客户只使用增量： `ASSIGN_ATTACK_ACTION` / `UNASSIGN_ATTACK_ACTION`
- 测试可以使用两种方法之一： 快速单敌测试的遗留动作， 分配测试的递增动作

**校验**: QQ Build pass,客户端没有遗留的攻击代码

<a id="progress-summary"></a>

## 进展情况摘要

| 阶段 | 状态 | 页:1 |
|-------|--------|-------|
| 第一阶段：基础 | +++ 完成( 完成) | 国家结构到位 |
| 阶段2:服务器命令 | +++ 完成( 完成) | 命令、验证器、测试完成 |
| 第3阶段：ValidActions | +++ 完成( 完成) | availableAttack,敌人，assignableAttacks,unassignableAttacks |
| 第4阶段：结束阶段的解决 | +++ 完成( 完成) | 损害的解析、抗性微积分、11次测试 |
| 第5阶段：移徙UI | +++ 完成( 完成) | EnemyCard +/- 控制，待损害显示 |
| 阶段6: 封锁阶段 | * 已推迟 | 单目标屏蔽不需要分配 |
| 第7阶段：清理 | +++ 完成( 完成) | 遗留动作贬值，客户使用递增 |

<a id="design-decisions"></a>

## 设计决定

<a id="q-what-happens-to-unresolved-pendingdamage-on-phase-transition"></a>

### 问：在阶段过渡中，未解决的pendingDamage将会发生什么？

**备选案文A:退款** -- -- 搬回现有集合
- 原谅， 让玩家重新定位
- 可能很困惑("我的任务去了哪里？").

**备选案文B:清除** - 放弃它
- 匹配规则书("如果不够，不要玩")
- 更能惩罚错误

**决定**: 选项B (Clear). 未决损害在阶段过渡中得到解决—— 如果损坏QQ装甲， 敌人将被击败， 否则损坏将被丢弃。 这与规则书相符， 您必须做出足够的承诺才能击败， 而UI 将显示实时的有效损害， 使玩家在进行战斗前知道。

<a id="q-should-assign_attack-be-reversible"></a>

### 问：ASSIGN_ATTACK是否可逆？

**是** - 任务是暂定的，直到END_PHASE. 玩家在承诺前应该能够自由调整分配，"承诺"点是END_PHASE,这是不可逆的.

<a id="q-granularity---always-1-or-allow-amounts"></a>

### 问题： 颗粒度 - 总是+1 或允许数量 ?

**both** - 服务器接受任何有效的金额. AI 发送+1用于简单的动作空间. UI 可以批量更好 UX. 服务器只是验证总量不会超过可用量.

<a id="q-do-we-keep-old-declare_attack_action"></a>

### 问：我们是否保留旧DECLARE_ATTACK_ACTION?

**在过渡期间**:是，用于反向比对
**最终**:移除或保留用于特殊情况(单目标快速攻击？).

<a id="file-locations"></a>

## 文件位置

| 或 | 在哪里 |
|------|-------|
| CombatState 类型 | `core/src/types/combat.ts` |
| CombatAccumulator 类型 | `core/src/types/player.ts` |
| 行动类型 | `shared/src/actions.ts` |
| ValidActions 类型 | `shared/src/types/validActions.ts` |
| 战斗 ValidActions 计算 | `core/src/engine/validActions/combat.ts` |
| ValidActions 试验 | `core/src/engine/validActions/__tests__/combatValidActions.test.ts` |
| 指定攻击命令 | `core/src/engine/commands/combat/assignAttackCommand.ts` |
| 未指定攻击命令 | `core/src/engine/commands/combat/unassignAttackCommand.ts` |
| 递增攻击试验 | `core/src/engine/commands/combat/__tests__/incrementalAttack.test.ts` |
| 结束阶段命令 | `core/src/engine/commands/combat/endCombatPhaseCommand.ts` |
| 战斗验证器 | `core/src/engine/validators/combatValidators.ts` |
| 元素计算 | `core/src/engine/combat/elementalCalc.ts` |
| 战斗UI | `client/src/components/Combat/CombatOverlay.tsx` |
| 敌人卡UI | `client/src/components/Combat/EnemyCard.tsx` |
