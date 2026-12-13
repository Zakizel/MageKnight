# mage-knight-sdk

这是 Mage Knight 的 Python SDK，通过 PyO3 调用原生 Rust 引擎，支持强化学习训练和对局模拟。[英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/packages/python-sdk/README.md)

<a id="features"></a>

## 功能

- 从 Python 调用原生 Rust 引擎，独立运行时无需启动游戏服务器。
- 支持 REINFORCE 和 PPO 策略梯度训练，并将指标记录到 TensorBoard。
- 在 Rust 端编码特征，以支持高吞吐量训练。
- 使用随机策略运行单局，或对一批种子运行冒烟测试。
- 自动命名并组织训练产物，可从检查点推断运行目录。
- 提供固定的留出技能评估集、检查点排行榜和自适应课程。

<a id="install"></a>

## 安装

```bash
cd packages/python-sdk
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -e ".[rl]"
```

单独构建原生 Rust 引擎。

```bash
cd packages/engine-rs
maturin develop --release
```

<a id="quick-start"></a>

## 快速开始

<a id="run-a-single-game-random-policy"></a>

### 用随机策略运行一局

```bash
mage-knight-run-native --seed 42 --hero arythea
```

<a id="run-a-seed-sweep"></a>

### 批量运行多个种子

```bash
mage-knight-run-native --start-seed 1 --count 100
```

<a id="programmatic-usage"></a>

### 从 Python 调用

```python
from mage_knight_sdk import run_native_game, RunResult

result: RunResult = run_native_game(seed=42, hero="arythea", max_steps=5000)
print(f"Outcome: {result.outcome}, Steps: {result.steps}, Fame: {result.fame}")
```

<a id="rl-training"></a>

## 强化学习训练

训练可采用按局更新的 REINFORCE，也可采用使用 GAE、按批更新的 PPO。先安装训练依赖。

```bash
pip install -e ".[rl]"
```

下面演示直接启动、使用 PPO、从检查点恢复，以及用会话管理器启动带名称的任务。

```bash
# Direct CLI (auto-generates run directory under training/runs/)
mage-knight-train-rl --episodes 100 --hero arythea

# PPO training
mage-knight-train-rl --ppo --episodes 1000 --batch-episodes 16

# Resume from checkpoint
mage-knight-train-rl --ppo --episodes 500 --resume training/runs/baseline/checkpoints/policy_final.pt

# Named run via session manager (detaches, survives shell exit)
./scripts/train start baseline -- --episodes 10000
./scripts/train stop
./scripts/train status
./scripts/train list
```

<a id="training-directory-layout"></a>

### 训练目录

```
training/
  runs/
    baseline/                    ← one directory per experiment
      run_config.json            ← frozen config at training start
      training_log.ndjson        ← per-episode metrics (appended)
      tensorboard/               ← TensorBoard events
      checkpoints/               ← model snapshots
        policy_ep_000100.pt
        policy_final.pt
      train.log                  ← stdout/stderr (scripts/train only)
    run-20260223T093000/         ← auto-generated name (direct CLI)
```

- 检查点在 `checkpoints/`，其他日志和产物放在当前运行目录。
- `run_config.json` 保存策略配置、奖励配置和命令行参数，供复现实验使用。
- 恢复训练时，程序从检查点路径推断运行目录。
- 奖励配置支持逐步名望增量、步数惩罚和终局奖惩，定义见 `sim/rl/rewards.py`。

<a id="ppo-reward-normalization-units"></a>

#### PPO 奖励归一化的单位

课程 PPO 先归一化每一步的合计奖励，再计算 GAE。训练价值网络时另行归一化由此得到的价值目标。`reward_breakdown/terminal_fame_raw` 记录环境原始单位下的终局名望奖励。`reward_breakdown/terminal_fame_normalized` 记录除以奖励归一化器标准差之后的边际贡献。计算这个单项指标时不减均值。两个指标都用于诊断。

时间限制触发截断时，价值自举使用 Rust 向量化环境自动重置前的实际步后状态。正常终局的自举值为零。用下面的有界验证覆盖一次 PPO 更新、NDJSON 与 TensorBoard 对比以及检查点读写。

```bash
python scripts/smoke_terminal_reward.py --num-envs 8 --episodes 256
```

<a id="hypothetical-search-rollouts"></a>

### 用假想分支做搜索推演

Rust 向量化环境为未来的树搜索提供隔离的分支、单步推进和编码接口。40 项精确搜索对照用例表明，快速战斗结算器对需要保留卡牌、合并多项格挡资源的长序列存在确定性的悲观偏差。增加 MCTS 访问次数无法抵消这一偏差。经过这种结算模式的搜索，应先用完整战斗搜索定期校准，或采用经过验证的叶节点价值修正。进展见[问题 #1123](https://github.com/mage-knight-digital/MageKnight/issues/1123)。

`sim/rl/mcts.py` 的 `BatchedMCTS` 提供独立的 PUCT 搜索。它将互相独立的根节点放在一批里做叶节点推理和子分支推进，也可启用根节点 Dirichlet 噪声和子树复用。目前这个搜索与 PPO 的采样流程各自运行。以下命令使用实际引擎进行计时演示。

```bash
python scripts/benchmark_mcts.py --num-envs 4 --budgets 16 32 64
```

<a id="tensorboard"></a>

### TensorBoard

安装 `.[rl]` 附加依赖后，训练会自动记录 TensorBoard 指标。可并排比较多次运行。

```bash
# Compare all runs side-by-side:
./scripts/run-tensorboard
# Or manually:
tensorboard --logdir training/runs
```

<a id="artifact-viewer"></a>

## 模拟产物查看器

Flask 页面用于查看行动轨迹和对局状态快照。

```bash
pip install -e ".[viewer]"
mage-knight-viewer
# Open http://127.0.0.1:8765
```

<a id="skill-evaluation-and-adaptive-curriculum"></a>

## 技能评估与自适应课程

版本化的 `mk-solo-skill-v1` 评估集覆盖留出的完整对局、英雄迁移、战斗和探索。它记录正式对局得分、终局效率、资源和名望。离线排行榜用同一批用例对照随机策略、v13 和冠军检查点，也可以为常规 PPO 训练生成目标区间为 40% 至 70% 的自适应课程。

```bash
mage-knight-evaluate verify-suite
mage-knight-evaluate run --checkpoint training/runs/example/checkpoints/policy_final.pt --name example
mage-knight-evaluate adaptive-plan evaluation/results/mk-solo-skill-v1/example \
  --episodes 50000 --output evaluation/adaptive/next.json
mage-knight-train-rl --ppo --curriculum-plan evaluation/adaptive/next.json
```

固定评估契约、晋级门槛、基线登记表和初始结果见[评估文档](evaluation/README.zh-CN.md)。

<a id="tests"></a>

## 测试

```bash
source .venv/bin/activate
python3 -m unittest discover -s tests -p 'test_*.py'
```
