> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/plans/codebase-health-refactor-plan.md)

<a id="codebase-health-review--refactoring-plan"></a>

# 密码库健康审查与设计计划

> **状态 :** 最终决定v2——锁定在， GitHub 图片( E) (`#1208`)和25个子问题(`#1209`–`#1233`) 创建并链接到子问题( I) `blocked by` 依赖 `MageKnight Development` 项目板。
> **父母Epic:** `#1208` - *Epic: 密码库健康与建筑重构*
> **范围：** 全面单一审计`packages/engine-rs`、`packages/python-sdk`、`packages/shared`、`packages/client`、`packages/mage-dev`和CI/工具。
> **观众：** 人维护者+执行在git工作树中独立工作流的平行编码代理.

---

<a id="1-executive-summary--locked-in-decisions"></a>

## 1. 执行摘要和锁定的决定

该 Rust 引擎核心为 **根本上是精心设计的** (65K Prod) (韩语). LOC, 66K 测试 LOC,只有 5 个 prod `#[allow(...)]`强 `LegalAction` 结构)。 `#1131`–`#1192` 左侧重构波浪 `effect_queue/` - 在一个牢固的检查点支付卡牌。 **而最高的... . . . .ROI 卫生问题在接合处 *介于* 子系统**:

1. **~35K+LOC 残 TS ~ Rust 迁移碎片** 跨越`packages/shared`、`packages/client`、`packages/engine-rs`、`packages/python-sdk`和`oxlint-plugin.js`。
2. **未检查的跨语言边界** — CI 从不运行 `tsc` 打开 `packages/client`, `GameContext.ts` 仍然有传承 `any` 工会逃生舱门， `mk-server` ↔ `client` 电线类型是手工复制和漂移的(而 CI的，因为 `check:network-version` 手表已删除 TS- 发动机 JSON 计划),和 Rust↔Python RL vocabs/dims 手动复制。
3. **已确认的无声错误** 直接由这些接缝跨越战斗规则，甲板方向，场地商业， RL 特征编码( 100%) `<UNK>` 映射敌人 + 已丢弃 PPO `target_enemy_ids`),和客户端 UI (破皮克斯单位激活， 提供点击，转烤面包).

<a id="finalized-decisions"></a>

### 最后决定
- **RL 检查点兼容性 :** 破旧检查点来修复窃听器 **核定数**; 也执行 a **清理上层的清洁** 的43项未用遗产 TS 挥霍行( V)`ACTION_TYPE_VOCAB` / `SOURCE_VOCAB`和(或) `vocabulary_versions.py` (`#1215`).
- **纯 Rust RL 方向( G) `rl-core` / `mk-env` 趋同 :** 承诺探索 **纯 Rust RL 培训** (`burn` / `tch-rs` / `candle`并凝聚到一个 **单人 `VecEnv`**,通过第一原则 **RFC (`#1221`)** *在此之前* 决定是否演变 `rl-core` 或重新设计在本土周围 Rust 抗震器，所以， **跳过 Python 教员模块化(`policy_gradient.py` / `train_rl.py`)** 并做( 做 ) **没有** 删除 `rl-core`/`mk-adapter` 还没有。
- **Python HRL 堆栈：****删去** 破损的，未经测试的HRL堆栈(`goal_tracker.py`,`hrl_policy.py`,`hrl_runner.py`,`_train_hrl` - 1.6K LOC)(`#1218`).
- **电线协议管道：** 运行一条第一原则**RFC(`#1220`)** 设计Rust-achored 协议(型码，运行时间`protocol_version`跨独立多克部署，CI 突破变换守卫，退休过时TS 计划)——而**立即** 添加CI `tsc --noEmit`,严格缩小`GameAction` `LegalAction` (`#1219`).
- **仅写战斗力学和客户调试小组：** 追踪为专用门票——`#1213` 5只写战斗力学，`#1214` 重新设计脱发的Rust `mk-server` 命令上的调试小组(删除`#1217` 中破发的TS 调试标签).
- **`packages/mage-dev`:** 优先处理(未来清除的截止日期；未受本计划影响).

---

<a id="2-evaluation-of-the-recent-refactor-wave-11311192"></a>

## 2. 近期重构浪潮的评价(`#1131`-`#1192`)

| 部分波浪 | 结果 | 剩余缝隙 |
|---|---|---|
| 预定的终局效应(`#1131`,`#1133`,`#1135`) | **弃物回收/甲板放置的清洁和完整** | `BannerProtectionChoice` 仍为单独的`ActivePending`变式 |
| 共享资格和选择援助(`#1137`–`#1157`,`#1183`) | **清洁** (`card_queries.rs`, `unit_eligibility.rs`, `resolve_eligible_noop_choice`). | 在`#1223`、`#1225`中为战斗和商业所复制的模式 |
| 本地化的卡工作流程(`#1160`–`#1176`). | **净用9张牌**(`peaceful_moment`,`magic_talent`,`blood_of_ancients`,`training`,`book_of_wisdom`,`tome_of_all_spells`,`spell_forge`,`mana_storm`,`call_to_arms`). | 其余的多步卡(`WingsOfNight`,`ReadyUnitsBudget`,`ManaClaim`,`Meditation`,`MaximalEffect`,`CircletOfProficiency`,`Decompose`,`DiscardForBonus`)有选择地在`#1227`中处理。 |
| 继续运行时间(`#1177` – `#1185`) | **清洁** (`effect_queue/continuation.rs`). | `apply_resolve_maximal_effect` & 冗余 `utils::resume_continuation` 在`#1227` 中清理完毕 |
| 共享卡付款(`#1187`)和来源死亡所有权(`#1188`) | **实例** 单一真相来源 | 完成——别管了 |
| 技能选择发送 | **未触及** | `effect_queue/choice_resolution.rs:176-375` 调回`action_pipeline::execute_*` 20个技能——周期中断`#1227` |

---

<a id="3-master-issue-tracker--dependency-graph-epic-1208"></a>

## 3. 主问题跟踪器和依赖性图(Epic `#1208` )

<a id="immediately-unblocked-issues-ready-for-parallel-agents-right-now"></a>

### 立即解锁问题( 立即为平行代理准备)
这些**9期**有零阻断器和触摸断联文件(坐标`0A`/`G1`除外，如果同时编辑`combat_resolution.rs`):

| 问题 | 工作流程 | 优先权 | 区域/范围 |
|---|---|---|---|
| `#1209` | `0A` | `P0-critical` | Rust 战斗和单位校正错误(`unit_def.armor`,`OneUnit` 阻力，`enemy_has_resistance`ID,诅咒`attack_index`,单位激活) |
| `#1210` | `0B` | `P0-critical` | Rust 站点，端转，甲板方向，移动和热座服务器错误(`BurnMonastery`,城市商业，`DeepMineChoice`,`Meditation`/`draw_one_card`,`SourceOpeningDieSelect`,`movement.rs`,`mk-server`). |
| `#1211` | `0C` | `P0-critical` | RL 特性 & PPO bugs (地图敌人 `<UNK>`, PPO `target_enemy_ids`, `Vocabulary::decode()`, `--no-undo`, `mk-python`, `rl_mode`, 双 `episode/game_score`). |
| `#1212` | `0D` | `P0-critical` | 客户端直播 UI & 叙述错误( Pixi 单元激活， 提供视图动作， 转机通知， `narrateRustEvent` snake_case, `CombatOverlay` 字面逃逸) |
| `#1218` | `1D` | `P1-high` | 删除断 PythonHRL 堆栈 (1.6K LOC) & 死 Python 代码， 固定 `pyproject.toml` & `.gitignore` |
| `#1213` | `G1` | `P1-high` | 独立:5号线只写战斗力学(`ConvertAttackElement`,无防御`AbilityNullifier`,`UnitAttackBonus`,塔特`damage_redirects`,Heroes/Thugs战斗影响). |
| `#1220` | `2B` | `P1-high` | **RFC:** 重新设计Rust的第一原则`mk-server` 用户电线协议管道 |
| `#1221` | `2C` | `P1-high` | **RFC:** 纯 Rust RL 培训架构和单一`VecEnv` 趋同(`rl-core` vs `mk-env`). |
| `#1214` | `G2` | `P3-low` | 独立 (`needs-refinement`): 在已脱机 Rust `mk-server` 调试命令上重新设计客户端调试面板 |

<a id="full-workstream--dependency-table"></a>

### 完整工作流程和依赖性表

| 阶段 | 问题 | 密钥 | 标题 | 被屏蔽为 |
|---|---|---|---|---|
| **0:虫子** | `#1209` | `0A` | Rust 战斗和单位校正错误 | — |
| | `#1210` | `0B` | Rust 站点、端转、甲板定向和热座错误 | — |
| | `#1211` | `0C` | RL 地图-敌人 `<UNK>`, PPO `target_enemy_ids` & vocab/runner bugs | — |
| | `#1212` | `0D` | 客户端 Pixi 单元激活、 提供视图、 转盘和 JSX 逃逸 | — |
| **独立** | `#1213` | `G1` | 5号线只写战斗力学 | — |
| | `#1214` | `G2` | 重新设计客户端调试面板， 运行 Rust `mk-server` 调试命令 | — |
| **1:清洗** | `#1215` | `1A` | 删除已死 `PlayerAction`, `valid_actions`, `parity_tests`, 未使用的状态变体 & 43 遗产 RL vocab lines | `#1211` |
| | `#1216` | `1B` | 删除~14K LOC 死亡 TS - 引擎事件， `validActions` 和 `shared` 的遗留模块 | `#1212` |
| | `#1217` | `1C` | 删除~3.9K LOC 死亡客户端 components/debug 标签， 死亡 `oxlint` 规则， `pnpm-lock.yaml`, `docs/status.md` | `#1212` |
| | `#1218` | `1D` | 删除断 Python HRL 堆栈 (1.6K LOC) & 死 Python 代码 | — |
| **2: CI & RFCs** | `#1219` | `2A` | 将 `tsc --noEmit` 严格加到 CI 和狭 `GameAction` 至 `LegalAction` | `#1212`, `#1217` |
| | `#1220` | `2B` | ** RFC:** 第一条原则Rust `mk-server` 用户电线协议重新设计 | — |
| | `#1221` | `2C` | **RFC:** 纯 Rust RL 训练 & 单 `VecEnv` (`rl-core` vs `mk-env`). | — |
| | `#1222` | `2D` | 从 `mk-python` +指数均等测试中导出 `mk-features` scalar dims & s排序的 vocabs | `#1215` |
| **3: 发动机接合** | `#1223` | `3A` | 共用战斗评价员和集中玩家范围`modifiers.rs` | `#1209`, `#1210` |
| | `#1224` | `3B` | 统一 `ChoiceResolution`/待选项描述符 (`choice_descriptions.rs`) | `#1210` |
| | `#1225` | `3C` | 精练 `legal_actions/cards.rs` 分类和共享商务助手 | `#1210` |
| | `#1226` | `3D` | 重复`mk-combat-search`与`mk-engine::combat_search`和固定`combat_state_hash` | `#1209` |
| **4: EQ/技能** | `#1227` | `4A` | 中断 `effect_queue` + 技能周期 `action_pipeline` 并完成运行时间的通过 | `#1224`, `#1225` |
| | `#1228` | `4B` | 已打 `InteractiveSkillCenter` & 拆分 `apply_legal_action` 至调度 + `event_synthesis.rs` | `#1223`, `#1224` |
| | `#1229` | `4C` | 集中 `WOUND_CARD_ID` & card/skill/unit/banner/tactic 常数在 `mk-data` | `#1215` |
| **5:客户** | `#1230` | `5A` | 19个未处理的Rust `LegalAction` 客户端的变体UI | `#1219`, `#1220` |
| | `#1231` | `5B` | 统一`context/`+`contexts/`,合并皮西派菜单，摘录`usePixiOverlay`/木马钩 | `#1217`, `#1219` |
| | `#1232` | `5C` | 拆分 `SitePanel` / `legalActionUtils` / `useGameBoardRenderer`, CSS 符牌和客户集成测试 | `#1216`, `#1217`, `#1219` |
| **6: 地物** | `#1233` | `6A` | 命名为 `const` 位值索引和详尽无遗 `ChoiceResolution` 在 `mk-features` 中编码 | `#1211`, `#1215` |

```mermaid
flowchart TD
    subgraph P0["Phase 0: Confirmed Bug Fixes"]
        I0A["#1209 (0A: Combat/Unit Bugs)"]
        I0B["#1210 (0B: Sites/EndTurn/Deck/Server)"]
        I0C["#1211 (0C: RL/PPO Bugs)"]
        I0D["#1212 (0D: Client Live Bugs)"]
    end

    subgraph P1["Phase 1: Dead Code Purge"]
        I1A["#1215 (1A: Rust Legacy + Vocab Clean Slate)"]
        I1B["#1216 (1B: shared Legacy Purge)"]
        I1C["#1217 (1C: Client Dead Files + oxlint)"]
        I1D["#1218 (1D: Python HRL + Dead Code)"]
    end

    subgraph P2["Phase 2: CI Safety Nets & RFC Spikes"]
        I2A["#1219 (2A: CI tsc + LegalAction)"]
        I2B["#1220 (2B: RFC Wire Protocol)"]
        I2C["#1221 (2C: RFC Pure Rust RL & VecEnv)"]
        I2D["#1222 (2D: Rust->Python Vocab Parity)"]
    end

    subgraph P3["Phase 3: Rust Engine Seams"]
        I3A["#1223 (3A: Combat Eval + modifiers.rs)"]
        I3B["#1224 (3B: Canonical Choice Descriptors)"]
        I3C["#1225 (3C: Exhaustive Card Pruning + Commerce)"]
        I3D["#1226 (3D: Dedup mk-combat-search)"]
    end

    subgraph P4["Phase 4: Seal EQ, Skills & Pipeline"]
        I4A["#1227 (4A: Break EQ<->AP Cycle)"]
        I4B["#1228 (4B: InteractiveSkillCenter + Split Pipeline)"]
        I4C["#1229 (4C: mk-data ID Constants)"]
    end

    subgraph P5["Phase 5: Client Cleanup & Tests"]
        I5A["#1230 (5A: 19 Missing LegalActions)"]
        I5B["#1231 (5B: Contexts, Pie Menu & Pixi Hooks)"]
        I5C["#1232 (5C: Monoliths, CSS & Tests)"]
    end

    subgraph P6["Phase 6: Rust RL Features"]
        I6A["#1233 (6A: action_encoder Constants & Exhaustiveness)"]
    end

    I0C --> I1A --> I2D
    I0C --> I6A
    I1A --> I6A
    I1A --> I4C

    I0D --> I1B --> I5C
    I0D --> I1C --> I2A
    I0D --> I2A
    I1C --> I5B
    I1C --> I5C
    I2A --> I5A
    I2B --> I5A
    I2A --> I5B
    I2A --> I5C

    I0A --> I3A --> I4B
    I0B --> I3A
    I0B --> I3B --> I4A
    I3B --> I4B
    I0B --> I3C --> I4A
    I0A --> I3D
```

---

<a id="4-clean-stopping-points"></a>

## 4. 清洁停止点

- **停止点A(在0阶段+阶段1:`#1209`–`#1212`,`#1215`–`#1218`):** 所有经确认的静音虫均经过红绿素-核素测试固定，以及 ~35K+LOC 遗留TS - 引擎/HRL 碎片被清除.
- **停止B点(第2阶段之后：`#1219`–`#1222`):** CI运行`tsc --noEmit`,`GameAction`严格为`LegalAction`,Rust  ⁇ Python vocabs/dims 进行指数验证，两个大建筑RFCs(线路协议和纯RustRL/单 `VecEnv`)都有具体的核定设计准备实施.
- **停止点C(在第三阶段+第四阶段之后：`#1223`–`#1229`):** 核心Rust引擎是循环式，单源真实性横跨combat/sites/modifiers/choice描述，没有生ID魔法弦.
- **停止点D(在第五阶段+第六A阶段之后：`#1230`–`#1233`):** 客户端有全`LegalAction`覆盖，统一Pixi/context架构，以及真实的集成测试；`mk-features`为Python或纯RustRL培训加固.

---

<a id="5-explicit-non-goals-leave-alone"></a>

## 5. 明确非目标(单独行动)

- `LegalAction` 参数化行动模型和划时代管道.
- 清洁、有重点的`mk-engine`单元：`mana.rs`、`card_payment.rs`、`unit_eligibility.rs`、`undo.rs`、`scoring.rs`、`cooperative_assault.rs`、`dummy_player.rs`、`mk-server/src/main.rs`(超过`#1210` 热座修正和`#1220` 协议RFC)。
- 大型静态数据文件在`mk-data/src/{cards,skills,enemies,units,tiles}.rs`(可减少域数据；如果剖析显示RL分配压力，则只考虑`OnceLock`缓存`get_card()`.
- `packages/python-sdk` 教练员重构(`policy_gradient.py`/`train_rl.py`/`vec_env_runner.py` 模块化]——故意跳过纯度RustRLRFC`#1221`(仅0C阶段错误修复`#1211`,1D阶段死码清洗`#1218`,以及2D阶段等值检查`#1222` touch Python).
- `packages/python-sdk` `evaluation/`,`cli/evaluate.py`,`sim/rl/mcts.py`,和`viewer/`。
- `crates/rl-core` & `crates/mk-adapter` – 未受影响，直到RFC `#1221` 决定准确的单`VecEnv`目标架构.
- 在`end_turn.rs`/`card_play.rs`/`movement.rs`(仅含化妆品)中内置`#[cfg(test)]`个区块.
- `packages/mage-dev` (优先处理；未来除名候选人).
