> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/CLAUDE.md)

<a id="claudemd"></a>

# 代码库维护说明

此文件为 Claude Code (claude. ai/code) 使用此寄存器中的代码工作提供了指导.

**PRs 应始终针对`main`分支。**

<a id="git-worktrees"></a>

## Git 工作树

当在工作树上工作时：
- 向工作树树树枝交代
- 当被要求"向主承诺"或"向主承诺"时，先承诺在工作树分支上，然后从主重播中合并到`main`
- 工作树枝是暂时的——`main`是真相的来源.

`packages/client/public/` 文件夹是 gitignored (包含大型二进制资产) 。 在 `.githooks/` 中检查后勾钩会自动将其与主重播链接到创建工作树时 。

如果符号链接不是自动创建的，则从工作树上运行：
```bash
MAIN_REPO="$(git worktree list --porcelain | head -1 | sed 's/worktree //')"
ln -s "$MAIN_REPO/packages/client/public" packages/client/public
```

<a id="github-project-management"></a>

## GitHub 项目管理

问题在[GitHub Projects](https://github.com/users/eshaffer321/projects/1)中跟踪，利用以下技能管理工作。

<a id="skills"></a>

### 技能

| 技能 | 目的 | 示例 |
|-------|---------|---------|
| `/ticket` | 从调查中创建新问题 | `/ticket wounds don't shuffle properly` |
| `/link` | 作为子问题或阻塞器的链接问题 | `/link #45 to #103` 或 `/link #45 blocked by #108` (中文(简体) ). |
| `/work` | 开始研究一个问题 | `/work #32` 或`/work`(下个接号) |
| `/done` | 完成工作， 创建 PR | `/done` |
| `/board` | 查看工程板状态 | `/board` |
| `/next` | 获得下一期的建议 | `/next` 或 `/next quick` (中文(简体) ). |

<a id="labels"></a>

### 标签

**优先权：** `P0-critical`,`P1-high`,`P2-medium`,`P3-low`
**类型：** `bug`, `feature`, `edge-case`, `tech-debt`, `docs`
**地区：** `area:combat`,`area:cards`,`area:mana`,`area:turn`,`area:rest`,`area:movement`,`area:units`,`area:sites`,`area:ui`
**复杂度：** `complexity:low`, `complexity:medium`, `complexity:high`
**状况：** `needs-refinement`(需要详细信息)
**范围：** `epic` (父母问题通过子问题跟踪一个大特性)

<a id="workflow"></a>

### 工作流程

1. **寻找工作**:`/next` 建议最高优先，或`/board` 概述
2. **开始工作**: `/work #XX` 将问题移至 In Progress, 收集上下文
3. **执行**:遵循问题接受标准，更新待办事宜
4. **完成**: `/done` 创建 PR 与 `Closes #XX`, 移动到 In Review

<a id="commit-messages"></a>

### 提交信件

承诺中的参考问题：`feat: implement mandatory card play (#32)`

PRs 通过`Closes #XX` 机构合并后自动关闭问题PR。

---

<a id="build--test-commands"></a>

## 构建测试命令( T)

<a id="rust-engine-primary"></a>

### Rust 发动机(主要)

```bash
cd packages/engine-rs
cargo check              # Verify compilation
cargo test               # Run all tests (~2300 tests)
cargo clippy             # Lint
cargo test -p mk-engine  # Test specific crate
```

<a id="client--server"></a>

### 客户端 + 服务器

```bash
bun run dev:rust         # Rust WebSocket server + React client
bun run cli              # CLI game runner (release mode)
```

<a id="rl-training"></a>

### RL 培训

```bash
cd packages/python-sdk && source .venv/bin/activate
bun run train-rl         # Start training
bun run tensorboard      # View metrics
```

---

<a id="architecture"></a>

## 架构

游戏引擎是一台Rust工作空间，位于`packages/engine-rs/`,有6个箱子和3个工具二进制.

<a id="crate-dependency-graph"></a>

### Crate 依赖图

```
mk-types → mk-data → mk-engine → mk-features → mk-env → mk-python
                                                    tools: mk-cli, mk-server, mk-combat-search
```

<a id="crates"></a>

### 电梯

- **mk-types**:核心类型——13个品牌ID 新类型(`CardId`,`SkillId`,`UnitId`,`EnemyId`等),所有游戏游戏游戏游戏游戏机(`ManaColor`,`Element`,`Terrain`,`GamePhase`,`CombatPhase`,`Hero`等),hex坐标，`LegalAction` enum,`GameState`/`PlayerState`/`CombatState`/`MapState`,`PlayerFlags`,比特菲尔德(u32,22旗),`ActivePending`(28变种)+`DeferredPending`(4变种),`EffectType`(100+异物),`CardEffect`en,`ModifierEffect`(50+变种),`ActiveModifier`,Mulberry32RNG(种子与TS))

- **mk-data**:静态游戏数据——120+卡定义(基本动作，先进动作，文物，咒语),31个单位定义,16个能力变体,72个敌方定义,70个技能定义，被动修饰器,25个文物卡，瓷砖布局(开始瓦+农村+核心),场地属性，废品，英雄甲板，fame/level阈值，战术IDs

- **mk-engine**:游戏逻辑——动作管道(`apply_action()`)——验证——执行——计算合法行动],效果队列(VecDeque)——基于，取代TS 循环解析，战斗系统(4阶段：Ranged/Siege 街区——分配损害攻击),运动(地形成本、挑衅、瓷砖勘探),mana操作(死池、标志、水晶),卡牌游戏(basic/powered/sideways 与mana付款),结束turn/round,有效行动计数，卡牌可玩性评价，场地互动(商业，修道院，废墟),合作攻击，修道系统，奖励系统，(shopshot-but)

- **mk-features**: RL 集成——状态编码器(85 scalars + 实体池),动作编码器(6 IDs + 34 scalars per action), 9 vocab tables, mode/source 衍生， PyO3 `GameEngine` 类与 `encode_step()`.

- **mk-env**:通过Rayon实现平行培训的矢量化环境RL

- **mk-python**: PyO3 模块 (`#[pymodule]`) 曝光引擎到 Python

<a id="tool-binaries"></a>

### 工具二进制

- **mk-cli** (`tools/mk-cli/`): CLI 具有随机和人玩模式的游戏跑者.
- **mk-server** (`tools/mk-server/`): WebSocket 服务器桥接 Rust 引擎到 React 客户端
- **mk-combat-search** (`tools/mk-combat-search/`): 精通战斗树搜索基准 (DFS vs MCTS).

<a id="other-packages"></a>

### 其他软件包

- **客户端** (`packages/client/`): React UI 有六进制地图，卡牌显示，动作菜单
- **python-sdk** (`packages/python-sdk/`): RL 训练 (PPO, REINFORCE),游戏观看器，收音机集成
- **mage-dev** (`packages/mage-dev/`):用于微量生成和调试的开发工具
- **共享** (`packages/shared/`):静态游戏数据目录， hex/terrain 公用事业， Rust 事件叙述， UI - 显示类型，以及 `packages/client` 消耗的运行时常数

---

<a id="core-systems-rust-engine"></a>

## 核心系统(Rust发动机)

<a id="combat-oracle-mk-enginesrccombat_searchrs"></a>

### 精确战斗搜索(`mk-engine/src/combat_search.rs`).

Expertive DFS oracle 找到最佳战斗动作序列. RL 用于自动解决战斗的训练(Skipping the ~50-Action fight secretment 树).

- `CombatSearchConfig { node_limit, seed_rollouts }` — 可配置的搜索深度
- `combat_oracle_action()` 通过PyO3 暴露在`GameEngine`上
- `combat_oracle: bool` 旗舰在`VecEnv`/`SingleEnv`上——如实，战斗在进入时自动解决.
- `mk-combat-search` 工具二进制基准 DFS vs MCTS 性能

<a id="effect-queue-mk-enginesrceffect_queue"></a>

### 效果队列 (`mk-engine/src/effect_queue/`)

基于队列(VecDeque),不递归式. 替换TS递归式解析模式.

```
EffectQueue::drain() loop:
  Atomic effects → mutate GameState directly
  Compound → decompose, push sub-effects to front
  Conditional → evaluate condition, push chosen branch to front
  Scaling → evaluate factor, push scaled effect to front
  Choice → filter resolvable options:
    0 → skip, 1 → auto-resolve, N → return NeedsChoice
```

解析暂停时， 剩余队列条目会成为存储在玩家状态待定的源属性续作. 选择和战斗敌人选择拥有续作； 自定义待定效果会在`PendingQueue` 中保留， 直到最终解析. Nested effects solution before the saving steping.

**ChoiceResolution 变体** (共计58个):标准， CrystallizeConsume, DiscardThenContinue, ManaDrawDieSelect, ManaDrawTakeDie, BoostTarget, ReadyUnitTarget, HealUnitTarget, PureMagicConsume, UniversalPowerMana, SecretWaysLake, RegenerateMana, DuelingTarget, InvocationDiscard, PolarizationConvert, CurseTarget, CurseMode, CurseAttackIndex, ForkedLightningTarget, KnowYourPreyTarget, KnowYourPreyOption, PuppetMasterSelectToken, PuppetMasterUseMode, ShapeshiftCardSelect, ShapeshiftTypeSelect, RitualOfPainDiscard, NaturesVengeanceTarget, ManaOverloadColorSelect, SourceOpeningDieSelect, MasterOfChaosGoldChoice, DiscardForCrystalSelect, EnergyFlowTarget, ManaBoltTokenSelect, SacrificePairSelect, ManaClaimDieSelect, ManaClaimModeSelect, ManaSourceSelect, SongOfWindLake, SelectUnitModifier, PowerOfCrystalsGainColor, CrystalMasteryGainColor, ManaStormDieSelect, SpellForgeCrystal, PeacefulMomentConversion, BloodBasicManaSelect, BloodBasicAaSelect, BloodPoweredWoundSelect, BloodPoweredAaSelect, MagicTalentSpellSelect, MagicTalentGainSelect, ManaMeltdownColorSelect, MindReadColorSelect, CallToArmsUnitSelect, CallToArmsAbilitySelect, FreeRecruitTarget, WingsOfNightTarget, PossessEnemyTarget, ReadyUnitsBudgetSelect

<a id="combat-system"></a>

### 战斗系统

4级作战： ** Ranged/Siege = 块 = 指定损坏 = 攻击**

- `CombatState` (箱型——大型，不寻常) 轨道敌人，相位，损坏，防御，city_color,enemy_assignments (合作)
- 城市维权者奖金按颜色划分：白色(+1装甲),蓝色(+2攻击Ice/Fire),红色(Brutal on Factical),绿色(Poison on Factical)
- Dungeons/Tombs:单位不能参加，适用夜间管理规则
- 敌方能力：强化，无防守，斯威夫特，布鲁塔尔，毒药，麻痹，苏门，SummonGreen,坎伯塞姆，万皮里克，ColdFireAttack,IceAttack,FireAttack,易利士维，ArcaneImmunity,暗杀，保卫，反抗.
- 实例 IDs: `"enemy_0"`, `"enemy_1"` (不以符号为主)

<a id="action-pipeline"></a>

### 行动管道

每个动作都通过：验证执行计算有效动作.

未经信任的外部投入(`mk-server`)通过`apply_checked_action()`输入，`action_epoch`通过`enumerate_legal_actions_with_undo()`验证目前的合法性，然后授权`apply_legal_action()`。

`LegalActionSet` 在每个动作后计算，然后发送给客户。客户用它来计算 enable/disable UI 元素。

<a id="mana-system"></a>

### 马纳系统

三个mana来源：
1. **Die Pool**: 共享骰子(玩家+2) 日：黄金可用，黑色耗尽. 夜：倒置.
2. **Tokens**:卡牌效果的临时mana. 转尾返回.
3. **Crystals**:永久存储(最大为每色3),可转换to/from令牌.

付款优先(自动非卡费用——单位能力，BuySpell,阿尔塔尔贡品，湖运，以及纯魔法的附加曼娜，魔力·玻尔特，晶体化，和万国力量):匹配-彩色标志 → 金色标志(wild,day/override) →匹配-彩色源死亡(魔力偷盗前共享池) →黄金源死亡(wild,day/override) →匹配-彩色晶体.

<a id="modifier-system"></a>

### 修改系统

追踪持续时间(`Turn`、`Combat`、`Round`、`Permanent`)和范围的主动效应。

查询函数： `get_effective_terrain_cost()`, `get_effective_sideways_value()`, `is_rule_active()`

修改器在相位边界时自动过期 。

<a id="undo-system"></a>

### 撤销系统

基于快照( 替换 TS 基于关闭的撤销 ) :
- `save()` = 可逆检查点(大多数牌局，移动)
- `set_checkpoint()` = 不可逆(瓦片显示，RNG,征服)——清除堆栈
- `restore_preserving_epoch(&mut state)`/`restore_next_epoch(&mut state)` 恢复原样，同时保持`action_epoch` 单调(由`action_pipeline`和`mk-python`使用);`peek_snapshot()` 检查上图只读

<a id="pending-state"></a>

### 待处理状态

从20+TS字段合并为：
- `ActivePending` — 单一屏蔽解析(一次一个).
- `DeferredPending` — 累积的条目(奖励、提高、名声追踪)
- `PendingQueue` — 拥有两者， 配有 `has_active()`, `is_empty()` 帮助者
- 合作攻击第8步(`GameState::pending_cooperative_assault_end_turn`) – 赛后顺序 Healing/Special 效果和`EndTurn` 赛车轮转顺序的参与者，同时保持对提议者`current_player_index`; turn/client/hotseat 主动球员的路由流经`legal_actions::{turn_owner_player_id, active_player_id, interactive_player_id}`(由`cooperative_assault::cooperative_end_turn_participant()`支持),并推迟`check_round_end`/`advance_turn` 直至最后参与者完成.

<a id="reward-system"></a>

### 奖励系统

站点征服队列奖励 `player.pending`. 玩家必须在结束回合前选择.

- 选择奖(弹子，文物，AA):排队，通过`SelectReward`行动解决
- 即时奖励(虚构、晶体):立即给予
- 选中的牌到**契约牌顶部** (下一轮)

---

<a id="key-patterns--gotchas"></a>

## 密钥图案抓取( C)

<a id="rng-threading"></a>

### RNG 线索
所有随机性必须经过`RngState`:
```rust
let (result, new_rng) = shuffle_with_rng(cards, state.rng);
state.rng = new_rng;
```
Mulberry32 PRNG 与发动机的种子换种子等价TS.

<a id="branded-id-types"></a>

### 品牌 ID 类型
`CardId`, `UnitId`, `EnemyId` 是围绕`Box<str>` 的新型包装。 使用 `define_id!` 宏 。

<a id="deterministic-containers"></a>

### 确定性容器
** BTreeMap ** 各地，而不是HashMap 确定性迭代顺序。 `ManaColor` 生成`PartialOrd + Ord` ,作为BTreeMap 键使用。

<a id="playerflags-bitfield"></a>

### PlayerFlags 比特菲尔德
使用 `bitflags!` 将22个布尔字段装入 `PlayerFlags(u32)` 。 手动 serde( 序列化为 u32) 。

<a id="boxed-combatstate"></a>

### 装箱 CombatState
`GameState.combat`是`Option<Box<CombatState>>`——因为CombatState是大而战斗是罕见的，所以被装箱.

<a id="arrayvec-for-bounded-collections"></a>

### ArrayVec 边界收藏
单位(最大8),横幅(最大8),保持敌人(最大4)使用`ArrayVec`以避免堆积分配.

<a id="poweredby-enum"></a>

### PoweredBy 纳姆
- `PoweredBy::None` (伤), `PoweredBy::Single(color)` (大多数牌), `PoweredBy::AnyBasic` (晶体乔伊)
- `.primary_color()` ~ `Option<BasicManaColor>` (单一) 部分，其他无)
- AnyBasic 发卡最多4 PlayCardPowered 合法行动(每平价基本颜色一张)
- `play_card()` 接受`override_mana_color: Option<BasicManaColor>` AnyBasic 的有动力剧本

<a id="skills"></a>

### 技能
- `apply_use_skill()` 实 NOT 设置 `HAS_TAKEN_ACTION` 或 `PLAYED_CARD_FROM_HAND`
- 自定义处理器提前返回(边道技能等),通用路径使用EffectQueue
- `push_passive_skill_modifiers()` 获得技能时打电话(长期)
- 互动技能：明确`GameState::interactive_skill_center`(`InteractiveSkillPlacement { skill_id, owner_id, placement_turn, payload }`)和`GameState::pending_source_opening_returns`(`ReturnedSourceOpening`),与真正的`OtherPlayers`机械修饰机分开(仅`NaturesVengeanceAttackBonus`);`ReturnInteractiveSkill`和`ManaOverload`共享统一的合作技能资格(多人中的其他玩家；独奏中的所有者：`turn == placement_turn + 1`)和期满(多人：所有人下一轮转会开始；独奏：转会开始打开下一轮转会窗口，一次转会结束`turn > placement_turn + 1`;加上转会，从`The Right Moment`/`Time Bending`和`end_round`连续的额外转会)
- 动机跨玩家冷却：扫描所有玩家的 `used_this_round`
- SIDEWAYS_SKILLS 相互排斥：核对`active_modifiers` 相互冲突的来源

<a id="sites"></a>

### 站点
- Dungeon/Tomb:`units_allowed=false`,`night_mana_rules=true`,可重新入境.
- Plunder(村庄):2,代表-1(村庄仍可使用；“烧焦”是仅供修道院使用)
- 商务：BuySpell(7影响),LearnAA(6影响),BurnMonastery(3代表，紫敌，文物奖励).
- 获奖：`queue_site_reward` – 自动赠与或推迟 → `promote_site_reward`
- 城市-彩色商业：蓝色(颗粒),绿色(从要约或甲板上划出AA),红色(艺术盲画),白色(精英单位+各种类型)

<a id="dummy-player-solo-mode"></a>

### 哑巴玩家( Solo 模式)
在turn_order 但NOT 在`state.players`中. 自动执行转弯.

<a id="borrow-checker-patterns"></a>

### 借款检查模式
当处理效果读和突变状态时：从只读 → 过程提取 → 应用突变(3个阶段).

<a id="volkareentity-support-future"></a>

### Volkare/Entity 支助(未来)
失去的军团扩张增加了沃尔卡雷，一个AI——控制的对抗者。当实施新特征时：
- 避免使用通用演员的硬编码播放器索引ID
- 保持战斗状态可扩展性(可能需要跟踪initiator/defender)
- 不要假设`Player` 对象存在而不考虑实体大小写

---

<a id="red-green-refactor-for-bug-fixes"></a>

## Bug Fixs 的红绿元件

**修复错误时总是使用红绿素：**

1. **RED**:写一个复制错误的单一失败测试，运行它，确认它失败.
2. **GREEN**:执行最小的固定，进行测试，确认通过.
3. ** REFACTOR **: 必要时进行清理，为相关的边缘病例增加额外的回归测试.

在 RED 阶段中不要混合失败和已经通过的测试。确认现有行为的测试是回归测试 — — 在修复后添加，而不是在之前。

---

<a id="no-magic-strings-policy"></a>

## 无魔法字符串政策

所有标识符都使用导出常数或康斯特字符串。 在比较时使用常数， 匹配臂， 结构字元。 永远不要原始字符串。 共享 Rust 实体 IDs 生活在 `mk_data::{cards::CARD_*, enemies::ENEMY_*, scenarios::SCENARIO_*, skills::SKILL_*, tactics::TACTIC_*, units::UNIT_*}` (和收藏常数 `*_IDS` ) 下的 `mk-data` 。

---

<a id="pre-push-verification"></a>

## 推进前核查

**总是在推前跑**
```bash
cd packages/engine-rs && cargo test && cargo clippy
```

触摸客户端或共享类型的更改 :
```bash
bun run build && bun run lint
```

<a id="pre-pr-coderabbit-review"></a>

## PR CodeRabbit 审查

打开一个前 PR (或将修正推到一个),执行您的修改和运行 CodeRabbit 本地从 repo 根。 `--committed` 审查只承担义务，所以未承担的工作被跳过；通过 `.coderabbit.yaml` 与现有 `.coderabbit/instructions/*.md` 文件通过 `-c` (通过) `-c` 覆盖 `.coderabbit.yaml` 自动发现，并跳过 `.coderabbit/pre-merge-checks/*.md` 避免运行 PR- 本地的宽门：

```bash
coderabbit review --agent --deep --committed --base origin/main -c .coderabbit.yaml .coderabbit/instructions/*.md
```

- 修复错误和测试 missing/weak 现在。 完成每次修复( `--committed` 和 `git push` 只看到承诺) , 重运行 Push 核查命令， 然后重运行 CodeRabbit 次与 `--deep --committed --fresh` ( `coderabbit review --agent --deep --committed --fresh --base origin/main -c .coderabbit.yaml .coderabbit/instructions/*.md` ) 确认( 不使用 `--fresh` ) , 重运行会重用前一个运行的检查点， 并且不再审查 。
- 票structural/tech-debt发现(`/ticket`),并在PR中链接，而不是追逐.
- 第二次运行后停止：复核样本diff,因此每次运行都可以浮出新的nit.
- 在推前写上PR描述：初始体为`gh pr create`,或编辑到一个已有PR的身体。在运行时编辑CodeRabbit,使检查没有结果。

---

<a id="lint-error-policy"></a>

## 林特错误策略

**总是解决错误的根源——永远不要绕过它们。**

- 不要使用`#[allow(...)]`、`// eslint-disable`、`@ts-ignore`、`@ts-expect-error`或类似的抑制评论
- 不要修改内置配置以削弱规则
- 如果一个错误似乎不正确， 请先调查下个问题 。

**只能凭强有力的理由才能通过旁路：**
1. 进行网络搜索，确认绕行与既定最佳做法的对齐
2. 在解释为何需要绕行的评论中记录理由
3. 理由必须是一个真正的边缘案例(例如，库类型定义错误，规则与框架要求冲突)

当出现疑问时，要固定代码，以满足linter,而不是静音警告.

---

<a id="file-reference-rust-engine"></a>

## 文件引用 (Rust 引擎)

| 或 | 在哪里 |
|------|-------|
| 核心类型( IDs, enums, 状态) | `engine-rs/crates/mk-types/src/` |
| 牌定义(基本+AA) | `engine-rs/crates/mk-data/src/cards/` |
| 人工卡定义 | `engine-rs/crates/mk-data/src/artifacts.rs` |
| 拼写定义 | `engine-rs/crates/mk-data/src/spells.rs` |
| 技能定义 | `engine-rs/crates/mk-data/src/skills/` |
| 敌方定义 | `engine-rs/crates/mk-data/src/enemies.rs` |
| 单位定义 | `engine-rs/crates/mk-data/src/units.rs` |
| 站点属性 | `engine-rs/crates/mk-data/src/site_properties.rs` |
| 平铺布局 | `engine-rs/crates/mk-data/src/tiles.rs` |
| 废品 | `engine-rs/crates/mk-data/src/ruins_tokens.rs` |
| 效果队列/ 解析器 | `engine-rs/crates/mk-engine/src/effect_queue/` |
| 行动管道 | `engine-rs/crates/mk-engine/src/action_pipeline/` |
| 战斗逻辑 | `engine-rs/crates/mk-engine/src/combat/` |
| 移动 | `engine-rs/crates/mk-engine/src/movement.rs` |
| 有效行动/合法行动 | `engine-rs/crates/mk-engine/src/legal_actions/` |
| 卡牌的可玩性 | `engine-rs/crates/mk-engine/src/legal_actions/card_playability.rs` |
| 结束回合/ 回合 | `engine-rs/crates/mk-engine/src/end_turn.rs` |
| 马纳行动 | `engine-rs/crates/mk-engine/src/mana.rs` |
| 撤销系统 | `engine-rs/crates/mk-engine/src/undo.rs` |
| RL 特征编码 | `engine-rs/crates/mk-features/src/` |
| CLI 比赛跑者 | `engine-rs/tools/mk-cli/` |
| WebSocket 服务器 | `engine-rs/tools/mk-server/` |
| Claude Code 技能 | `.claude/skills/` |



每当我需要library/API文档，代码生成，设置或配置步骤时，总是使用Context7MCP,而无需我明确询问.
