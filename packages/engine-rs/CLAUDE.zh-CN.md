> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/packages/engine-rs/CLAUDE.md)

<a id="rust-engine--agent-context"></a>

# Rust 引擎开发说明

本作是主机Mage Knight游戏引擎，一个地面上Rust执行. 原机TypeScript引擎(`packages/core`,`packages/shared`,`packages/server`)被贬值.

<a id="quick-start"></a>

## 快速开始

```bash
cd packages/engine-rs
cargo check    # Verify compilation
cargo test     # Run all tests (~2300 tests)
cargo clippy   # Lint
```

<a id="architecture-6-crate-workspace--3-tool-binaries"></a>

## 结构： 6- Crate 工作空间+ 3 工具二进制

```
packages/engine-rs/
  Cargo.toml              # Workspace root
  crates/
    mk-types/             # Core types, zero deps beyond serde
    mk-data/              # Static card/enemy/unit/skill data
    mk-engine/            # Game logic (validate, execute, effects, legal actions)
    mk-features/          # RL feature extraction (state/action encoding)
    mk-env/               # Vectorized environment (Rayon parallelism)
    mk-python/            # PyO3 bindings (#[pymodule])
  tools/
    mk-cli/               # CLI game runner (random/human play modes)
    mk-server/            # WebSocket server for client communication
    mk-combat-search/     # Exhaustive combat tree search benchmark (DFS vs MCTS)
```

<a id="crate-dependency-graph"></a>

### Crate 依赖图

```
mk-types → mk-data → mk-engine → mk-features → mk-env → mk-python
```

<a id="current-status"></a>

## 当前状况

**2300+测试** 对所有箱子进行测试.

所有核心游戏系统都得到实施：
- 120+卡定义(基本动作，高级动作，文物，咒语).
- 31个单位定义,16个能力变体
- 72个敌方定义
- 70/70 技能得到落实
- 25/25 文物卡
- 4个阶段的战斗系统，配有城市维权者奖金
- 地点互动(商业、修道院、废墟、城市)
- 合作攻击(多人)
- RL 装订 PyO3 的特征编码
- 用假玩家独奏模式
- 精确战斗搜索(彻底寻找最佳战斗解决方法)

<a id="mk-types-module-guide"></a>

### mk- 类型模块指南

| 模块 | 里面有什么东西？ |
|--------|-------------|
| `ids.rs` | 13 ID 新类型通过`define_id!`宏(CardId,SkillId,UnitId,EnemyId等) |
| `enums.rs` | 所有游戏游戏enums (ManaColor, Elements, Terrain, GamePhase, CombatPhase, Hero, EnemyColor, SiteType, TileId 等. |
| `hex.rs` | HexCoord {q,r},HexDirection,瓦片布置法 |
| `legal_action.rs` | 可执行性`LegalAction`enum和有效载荷类型，包括`ManaSourceInfo` |
| `state.rs` | GameState, PlayerState, CombatState, MapState, PlayerFlags 比特菲尔德 (22 布尔斯 ~ u32). |
| `pending.rs` | ActivePending (28个变种)+DeferredPending(4个变种)+PendingQueue |
| `effect.rs` | EffectType enum(100+歧视者),CardEffect enum,EffectCondition,ScalingFactor |
| `modifier.rs` | ModifierEffect 结合(50+变体),ActiveModifier,ModifierDuration/Scope/Source,RuleOverride(21变体) |
| `rng.rs` | RngState + Mulberry32 PRNG (对TS),洗牌，random_int,random_index |

<a id="mk-engine-module-guide"></a>

### mk-引擎模块指南

| 模块 | 里面有什么东西？ |
|--------|-------------|
| `effect_queue/` | EffectQueue (VecDeque - 基于],所有原子解析器，Compound/Choice/Conditional/Scaling 处理器，`resolve_pending_choice()`,is_resolvable 过滤器 |
| `setup.rs` | `create_solo_game()`, `create_mana_source()`, `create_player()`, `place_starting_tile()` |
| `card_play.rs` | `play_card(basic/powered)`, `play_card_sideways()`, `consume_mana_payment()` (token > gold > crystal 优先级). |
| `movement.rs` | `evaluate_move_entry()`,`execute_move()`,`execute_explore()`,地形费用，挑衅，瓦片布置. |
| `mana.rs` | `reroll_die()`,`return_die_without_reroll()`,`return_player_dice()`,`gain_crystal()`,消耗规则 |
| `end_turn.rs` | `end_turn()`, `process_card_flow()`, `reset_player_turn()`, `advance_turn()`, `end_round()`, 平面处理， 端转的文物步骤. |
| `legal_actions/` | `get_legal_actions()` 顶级调度、卡牌可玩性、移动目标、战斗行动、现场互动、奖励 |
| `action_pipeline/` | `apply_legal_action()` 发送(`mod.rs`),事件合成和状态-德尔塔 diffing(`event_synthesis.rs`), 详尽无遗的免误分类(`undo_policy.rs`),以及域处理器(`choices`,`combat_actions`,`combat_end`,`conversions`,`sites`,`tactics`,`turn_flow`,`units`). |
| `combat/` | 战斗结算，城市加成，元素计算，敌人能力 |
| `undo.rs` | `UndoStack` (以弹弓为主): `save`,单调时代 `restore_preserving_epoch` / `restore_next_epoch`, `peek_snapshot`, `set_checkpoint`, `clear` |

<a id="mk-data-module-guide"></a>

### mk-数据模块指南

| 模块 | 里面有什么东西？ |
|--------|-------------|
| `cards/` | 基本动作(按颜色),高级动作，文物卡，拼写定义 |
| `heroes.rs` | 标准甲板，每个英雄替换，`build_starting_deck()`,开始统计 |
| `tiles.rs` | 平板六角布局(启动、乡村、核心)、门户、冲锋 |
| `enemies.rs` | 72个敌方定义，包括能力，抵抗，攻击 |
| `units.rs` | 31个单位定义，包括招募费用、能力、激活效果 |
| `skills/` | 70个技能定义，带有被动修饰，效果，互动行为 |
| `site_properties.rs` | 地点类型、战斗背景、奖励绘图 |
| `ruins_tokens.rs` | 15个废墟符号定义(战役+敌人遭遇). |
| `levels.rs` | 名人阈值、级别统计(装甲、手势限制、命令插槽) |
| `tactics.rs` | Day/night 战术IDs和效果 |

<a id="key-design-decisions"></a>

## 关键设计决定

<a id="1-deterministic-containers"></a>

### 1. 确定性的集装箱
- ** BTreeMap ** 无处不在，而不是HashMap(决定迭代顺序)
- ManaColor 生成 `PartialOrd + Ord` ,作为 BTreeMap 键使用

<a id="2-consolidated-pending-state"></a>

### 2. 合并的待决状态
该 TS `Player` 20+ 已分开 `pending*` 选项字段。 Rust 这些建议合并为：
- `ActivePending` — 单一屏蔽解析(一次一个).
- `DeferredPending` — 累积的条目(奖励、提高、名声追踪)
- `PendingQueue` — 拥有两者， 配有 `has_active()`, `is_empty()` 帮助者

<a id="3-playerflags-bitfield"></a>

### 3. PlayerFlags 比特菲尔德
使用 `bitflags!` 将22个布尔字段装入 `PlayerFlags(u32)` 。 手动执行 serde( 序列化为 u32) 。

<a id="4-boxed-combatstate"></a>

### 4. 箱式CombatState
`GameState.combat` 是 `Option<Box<CombatState>>` ——因为CombatState 很大，战斗是不寻常的路径.

<a id="5-arrayvec-for-bounded-collections"></a>

### 5. ArrayVec 受约束的收款
单位(最大 8 ), 横幅(最大 8 ), 保持敌人( 最大 4 ) 使用 `ArrayVec` 以避免大量分配小的、有界限的收藏。

<a id="6-queue-based-effect-system"></a>

### 6. 排队效应系统
```
EffectQueue { queue: VecDeque<QueuedEffect> }
  drain() loop: pop front, resolve, repeat
    Atomic effects → mutate GameState directly
    Compound → decompose into sub-effects, push to front of queue
    Conditional → evaluate condition, push chosen branch to front
    Scaling → evaluate factor, push scaled effect to front
    Choice → filter resolvable options:
      0 options → skip
      1 option → auto-resolve (push to front)
      N options → return NeedsChoice { options, continuation }
```
队列为ephemeral( 创建了 per- action, 而非坚持)。 当解析暂停时， 剩余条目会用它们各自的来源保存： 选择和战斗敌人选择拥有其延续性， 而自定义待决效果使用 `PendingQueue::continuation` 。 仅在最后阶段后恢复， 并在保存的条目之前有巢效应 。

<a id="7-mulberry32-rng-seed-for-seed-parity-with-ts"></a>

### 7. Mulberry32 RNG(种子与TS的种子对等)
RngState {种子：u32,计数器：u32}与`next_f64()`,`next_int()`,`shuffle()`. 计数器以0开始，每拨1次递增，输入的mulberry32为`seed.wrapping_add(counter)`.

<a id="8-snapshot-based-undo"></a>

### 8. 基于快照的复写
替换 TS 关闭式反转 `save()` 存储完整 GameState 克隆 `set_checkpoint()` 清除堆栈，以便采取不可逆转的行动(显示瓦片， RNG, 征服) `restore_preserving_epoch()` 和 `restore_next_epoch()` 恢复原位，同时保留 `action_epoch` 单调； `peek_snapshot()` 检查仅读的顶部快照 。

<a id="build-notes"></a>

## 构建注释

- 根 `Cargo.toml` 下定义的工作空间分解 `[workspace.dependencies]`
- `serde` 有`derive`个特性，`arrayvec`个特性，`serde`个特性，`bitflags`个特性，`serde`个特性
- PyO3 箱子(`mk-python`)是`cdylib`——不会产生测试二进制，这是预期的.
- `proptest` 可作为基于财产的测试的永久依赖性
