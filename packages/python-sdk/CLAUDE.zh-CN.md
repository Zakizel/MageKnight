> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/packages/python-sdk/CLAUDE.md)

<a id="claudemd"></a>

# Python SDK 开发说明

此文件为 Claude Code (claude. ai/code) 使用此寄存器中的代码工作提供了指导.

蟒蛇的泥浆 RL 培训基础设施和游戏模拟工具 Mage Knight,使用本地语言 Rust 引擎(通过) PyO3)它属于更大的 MageKnight 单重重置， 但作为独立操作 Python 软件包，包含自身的环境并构建系统。

<a id="setup--development"></a>

## 设置和开发

<a id="initial-setup"></a>

### 初始设置

```bash
cd packages/python-sdk
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -e ".[rl,viewer]"
```

本地 Rust 引擎必须先建造：
```bash
cd packages/engine-rs
maturin develop --release
```

<a id="common-commands"></a>

### 常见命令

```bash
# Run unit tests
python3 -m unittest discover -s tests -p 'test_*.py'

# Run a single test file
python3 -m unittest tests.test_rl_features

# Run a specific test
python3 -m unittest tests.test_rl_features.TestRlFeatures.test_some_method
```

<a id="cli-entry-points"></a>

### CLI 条目点

`pip install -e ".[rl]"` 之后：

```bash
# Direct CLI (auto-generates run directory under training/runs/)
mage-knight-train-rl --episodes 100 --hero arythea

# PPO training
mage-knight-train-rl --ppo --episodes 1000 --batch-episodes 16

# Resume from checkpoint
mage-knight-train-rl --ppo --episodes 500 --resume training/runs/baseline/checkpoints/policy_final.pt

# Named run via session manager
./scripts/train start baseline -- --episodes 10000
./scripts/train stop
./scripts/train status
./scripts/train list

# Run a native game (no training)
mage-knight-run-native --seed 42 --hero arythea

# Seed sweep
mage-knight-run-native --start-seed 1 --count 100

# TensorBoard
./scripts/run-tensorboard
```

<a id="architecture"></a>

## 架构

<a id="package-layers"></a>

### 软件包层

```
┌─────────────────────────────────────────┐
│  CLI                                    │
│  cli/train_rl.py (RL training)          │
│  cli/run_native.py (game runner/sweep)  │
├─────────────────────────────────────────┤
│  RL Training                            │
│  sim/rl/policy_gradient.py (network)    │
│  sim/rl/native_rl_runner.py (game loop) │
│  sim/rl/features.py (feature encoding)  │
│  sim/rl/rewards.py (reward shaping)     │
│  sim/rl/vocabularies.py (entity vocabs) │
├─────────────────────────────────────────┤
│  Simulation                             │
│  sim/native_runner.py (single/sweep)    │
│  sim/reporting.py (RunResult, summary)  │
├─────────────────────────────────────────┤
│  Native Engine (PyO3)                   │
│  mk_python (Rust → Python)              │
│  GameEngine, PyVecEnv, encode_step()    │
├─────────────────────────────────────────┤
│  Viewer (optional Flask app)            │
│  viewer/server.py                       │
└─────────────────────────────────────────┘
```

<a id="public-api"></a>

### 公众API

顶级 `mage_knight_sdk` 套件出口 :
- `run_native_game(seed, hero, max_steps)` – 运行单局随机策略
- `run_native_sweep(seeds, hero, max_steps)` — 运行多个游戏
- `RunResult`——结果，步骤，名声，原因.
- `RunSummary`——统计汇总.

<a id="training-directory-layout"></a>

### 培训目录布局

```
packages/python-sdk/
  training/                              ← gitignored
    runs/                                ← all named runs live here
      baseline/                          ← one directory per experiment
        run_config.json                  ← frozen config at training start
        training_log.ndjson              ← appended every episode (metrics)
        tensorboard/                     ← TensorBoard events
          events.out.tfevents.*
        checkpoints/                     ← model snapshots
          policy_ep_000100.pt
          policy_final.pt
        train.log                        ← stdout/stderr (scripts/train only)
      run-20260223T093000/               ← auto-generated name (direct CLI)
        ...same layout...
    .train.pid                           ← scripts/train process tracking
    .active_run
```

**主要原则：**
- 每一次运行都有一个名字，直接CLI自动名称`run-{timestamp}`.
- `checkpoints/`子目录中隔离的检查点.
- TensorBoard通过`tensorboard --logdir training/runs`进行工作，以比较所有运行.
- Resume从检查点路径生成运行目录( 如果父目录为 `checkpoints/` , 则向上一个级别) 。

<a id="rl-training-simrl"></a>

### RL 培训(`sim/rl/`)

REINFORCE和PPO用于训练游戏玩家代理. 任择依赖(`pip install -e '.[rl]'`).

**关键模块：**
- `policy_gradient.py` — `ReinforcePolicy` (政策网络+值头), `PolicyGradientConfig`, PPO 优化(`optimize_ppo`), GAE 计算
- `native_rl_runner.py` — `run_native_rl_game()` (REINFORCE), `run_native_rl_game_ppo()` (PPO), `EpisodeTrainingStats`
- `features.py` - State/action 特征编码(包装Rust - 侧`encode_step()`).
- `rewards.py` - `RewardConfig` 奖励塑造(假三角洲、步罚、终点奖金)
- `vocabularies.py` — 实体 ID 嵌入式浏览词汇表

**培训流程：**
1. `train_rl.py` 解析参数，解析运行目录，创建策略+奖励配置
2. 每集： Rust 引擎运行游戏_Python 政策通过编码特性选择动作
3. REINFORCE:每集梯度更新. PPO:批次集 → 计算 GAE → 剪辑代词优化
4. + NDJSON 度量衡 + TensorBoard 每episode/batch个记录的检查点

<a id="tensorboard"></a>

### TensorBoard

在安装`tensorboard`时，培训自动日志为TensorBoard(包括在`.[rl]`额外记录中)。

**记录的计量：** `reward/total`,`reward/fame`,`reward/fame_max`,`episode/steps`,`episode/fame_binary`,`optimization/loss`,`optimization/entropy`,`optimization/critic_loss`,`optimization/action_count`

```bash
# Compare all runs side-by-side:
./scripts/run-tensorboard
# Or manually:
tensorboard --logdir training/runs
```

<a id="viewer-viewer"></a>

### 查看器 (`viewer/`).

用于检查模拟文物的Flask网络应用. 任择依赖性(`pip install -e '.[viewer]'`).

<a id="key-gotchas"></a>

## 找到的密钥

<a id="virtual-environment"></a>

### 虚拟环境
- 在运行测试或脚本前总是激活 venv : `source .venv/bin/activate`

<a id="rust-engine-must-be-built"></a>

### Rust 发动机必须建造
- RL 训练和本土游戏运行需要Rust引擎通过PyO3
- 以( `cd packages/engine-rs && maturin develop --release` 键入)
- 如果你看到`ModuleNotFoundError: mk_python`,重建Rust引擎

<a id="feature-encoding"></a>

### 特征编码
- State/action 编码发生在Rust (`mk-features` 箱) 用于性能
- Python 通过`encode_step()` 从单元`mk_python` 包裹这个
- 实体IDs的词汇定义在Rust(`mk-features/src/vocab.rs`)中。

<a id="run-directory-resolution"></a>

### 运行目录解析
- 明确`--checkpoint-dir`优先
- `--resume`:来自检查点路径(过去行走`checkpoints/`)
- 否则：自动生成为`training/runs/run-{YYYYMMDDTHHMMSS}`

<a id="testing"></a>

## 测试

<a id="unit-tests-tests"></a>

### 单位试验(`tests/`)
- `test_rl_features.py` — 特征编码验证
- `test_rl_rewards.py` — 奖励塑造逻辑
- `test_rl_embedding_network.py` — 网络架构测试
- `test_native_runner.py` — 本土游戏跑者
- `test_reporting.py` — 运行结果报告

<a id="file-reference"></a>

## 文件引用

| 路径 | 目的 |
|------|---------|
| `src/mage_knight_sdk/__init__.py` | 公共API(run_native_game,RunResult 等). |
| `src/mage_knight_sdk/cli/train_rl.py` | RL 培训 CLI (REINFORCE + PPO ) |
| `src/mage_knight_sdk/cli/run_native.py` | 本土游戏跑者/种子扫描CLI |
| `src/mage_knight_sdk/sim/native_runner.py` | 核心游戏运行逻辑 |
| `src/mage_knight_sdk/sim/reporting.py` | RunResult,RunSummary,NDJSON 产出 |
| `src/mage_knight_sdk/sim/rl/policy_gradient.py` | ReinforcePolicy, PPO 优化， GAE |
| `src/mage_knight_sdk/sim/rl/native_rl_runner.py` | 原生引擎游戏环 RL |
| `src/mage_knight_sdk/sim/rl/features.py` | State/action 特征编码 |
| `src/mage_knight_sdk/sim/rl/rewards.py` | 奖励配置 |
| `src/mage_knight_sdk/sim/rl/vocabularies.py` | 实体 ID 嵌入词组 |
| `src/mage_knight_sdk/viewer/` | 艺术查看器( Flask app) |
| `scripts/train` | 培训班经理(start/stop/status/list) |
| `scripts/run-tensorboard` | TensorBoard 发射器 |
| `scripts/run-train-rl` | train_rl 方便包装 |
| `pyproject.toml` | 软件包元数据和依赖性 |
