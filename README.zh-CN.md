# Mage Knight Digital（魔法骑士数字版）

这是 Vlaada Chvátil 的桌游《魔法骑士》的开源、非商业数字实现，支持单人和合作游玩，也可以作为强化学习和游戏 AI 的研究环境。游戏结合了牌组构筑、六角格探索和战术战斗。项目将规则准确性、局面可读性和可复现的模拟作为设计目标。[英文 README](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/README.md)

- **Rust 规则引擎**通过显式的 `VecDeque` 效果队列解析多步骤卡牌与技能，处理元素战斗、昼夜魔力、地形、据点攻占和基于快照的撤销。原项目报告了 2,300 多项测试。
- **网页客户端**以 React 19、PixiJS v8 和 TypeScript 实现，通过 WebSocket 与 `mk-server` 通信。引擎给出的 `LegalActionSet` 决定按钮、可打出的牌和有效的地图移动。
- **Python 强化学习环境**通过 PyO3 绑定和 Rayon 向量化环境并行训练 PPO 与 REINFORCE 智能体。项目还提供基于穷举 DFS 的战斗搜索、TensorBoard 日志与回放查看器。

<a id="highlights--game-content"></a>

## 功能与游戏内容

| 范围 | 内容 |
| --- | --- |
| 英雄 | 基础版的 Arythea、Tovak、Goldyx、Norowas，以及 Wolfhawk、Krang、Braevalar。 |
| 卡牌与技能 | 120 多张基础或高级行动牌、24 张法术、25 件神器、70 个英雄技能，以及昼夜战术、伤口和单人自动玩家。 |
| 单位与敌人 | 31 种可招募单位和 72 种以上敌人定义。可招募单位含常规与精英两类，共 16 种能力类型。 |
| 地图与地点 | 基础版与 *The Lost Legion* 的乡村、核心板块，以及村庄、修道院、要塞、法师塔、地牢、墓穴、遗迹、矿山、魔法林地、孵化场、迷宫和城市。 |
| 战斗 | 远程／攻城、格挡、分配伤害和攻击四阶段。处理物理、火、冰、冷火的抗性，以及防御工事、迅捷、凶暴、中毒、麻痹、召唤、吸血、闪避、奥术免疫、暗杀等能力和合作攻城。 |
| 魔力 | 公共魔力源骰子、随昼夜变化的金色与黑色魔力、临时魔力及可储存的晶体。 |
| AI 与搜索 | 状态和动作特征编码、穷举 DFS 战斗搜索、PPO 与 REINFORCE 训练和课程评估。 |

<a id="quick-start"></a>

## 快速开始

浏览器试玩需要 [Rust 稳定版](https://rustup.rs/)和 [Bun](https://bun.sh/)。研究强化学习或使用部分回放工具时还需要 Python 3.11 或以上版本。要游玩本中文分支，检出以下仓库与分支。

```powershell
git clone --branch feat/zh-cn-localization https://github.com/Zakizel/MageKnight.git
cd MageKnight
bun install
bun run dev
```

前端默认监听 `http://localhost:3000`。若端口被占用，以终端打印的地址为准。原项目也提供 `bun run cli` 以在终端运行无界面游戏。下列代码保留了[上游快速开始](https://github.com/mage-knight-digital/MageKnight#quick-start)中的命令。

### 初始化与终端启动

```bash
git clone https://github.com/mage-knight-digital/MageKnight.git
cd MageKnight
bun install
git config core.hooksPath .githooks
```

获取上游源码后，启动 WebSocket 服务和网页客户端。

```bash
bun run dev
```

仅使用 Rust 终端版时运行下列命令。

```bash
bun run cli
```

### 测试与检查

在仓库根目录执行 Bun 命令，在 Rust 工作区目录运行 Cargo 命令。

```bash
# Fast optimized Rust workspace test run
bun run test:fast

# Full Rust workspace checks
cd packages/engine-rs
cargo check
cargo test
cargo clippy --workspace -- -D warnings

# Client & shared TypeScript build + oxlint
bun run build && bun run lint
```

## 强化学习与 AI 研究

《魔法骑士》的对局很长，具有牌组演化、随机地图和敌人揭露、隐藏信息、资源转化与动态动作集合。引擎建模约 70 种 `PlayerAction`，可用于测试序贯决策策略。

### 构建 Python 扩展与训练智能体

```bash
# 1. Create virtualenv and install RL dependencies (PyTorch + TensorBoard)
cd packages/python-sdk
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[rl,viewer]"

# 2. Compile the Rust engine into the Python environment via maturin / PyO3
cd ../engine-rs
maturin develop --release

# 3. Train a PPO agent or run native simulations
mage-knight-run-native --seed 42 --hero arythea
mage-knight-train-rl --ppo --episodes 1000 --batch-episodes 16
```

### Python 调用示例

```python
from mage_knight_sdk import run_native_game

result = run_native_game(seed=42, hero="arythea", max_steps=5000)
print(f"Outcome: {result.outcome} | Steps: {result.steps} | Fame: {result.fame}")
```

[Python SDK 使用说明](packages/python-sdk/README.zh-CN.md)包含向量化环境、奖励配置、检查点评估排行榜、TensorBoard 指标与互动回放。

## 架构

### 仓库目录结构

```text
MageKnight/
├── packages/
│   ├── engine-rs/              # Canonical Rust game engine & RL core
│   │   ├── crates/
│   │   │   ├── rl-core/            # Generic vectorized RL framework for turn-based games
│   │   │   ├── mk-types/           # Branded IDs, enums, GameState, PlayerAction, Mulberry32 RNG
│   │   │   ├── mk-data/            # Static cards, skills, units, enemies, tiles, sites, tactics
│   │   │   ├── mk-engine/          # Action pipeline, VecDeque effect queue, combat, undo, oracle
│   │   │   ├── mk-features/        # RL state (85 scalars + pools) & action feature encoders
│   │   │   ├── mk-adapter/         # Mage Knight adapter implementing rl-core traits
│   │   │   ├── mk-env/             # Rayon-parallelized VecEnv / SingleEnv with combat oracle
│   │   │   └── mk-python/          # PyO3 native extension module for Python
│   │   └── tools/
│   │       ├── mk-cli/             # Terminal game runner (human & random policy modes)
│   │       ├── mk-server/          # WebSocket game server bridging Rust engine to browser UI
│   │       └── mk-combat-search/   # Exhaustive DFS vs MCTS combat tree search benchmark
│   ├── client/                 # React 19 + PixiJS v8 hex-map UI & replay viewer
│   ├── shared/                 # Static game data catalogs, hex/terrain utils, narration & UI constants
│   ├── python-sdk/             # PPO/REINFORCE training, evaluation suites, TensorBoard tools
│   └── mage-dev/               # Trace generation and developer debugging CLI
├── docs/                       # Consolidated rules reference, effect specs, and design notes
├── monitoring/                 # Prometheus + Grafana observability stack
└── terraform/                  # Optional self-hosted Cloudflare + Hetzner deployment modules
```

### 引擎和客户端之间的数据流

```mermaid
flowchart LR
  subgraph Rust["Rust Workspace (packages/engine-rs)"]
    Types["mk-types"] --> Data["mk-data"]
    Data --> Engine["mk-engine"]
    Engine --> Features["mk-features"]
    RLCore["rl-core"] --> Adapter["mk-adapter"]
    Features --> Adapter
    Adapter --> Env["mk-env (Rayon)"]
    Env --> Py["mk-python (PyO3)"]
    Engine --> Server["mk-server (WS)"]
  end

  Server <-->|"PlayerAction / LegalActionSet"| Client["Web Client (React 19 + PixiJS v8)"]
  Py <-->|"Zero-IPC Tensors"| SDK["Python RL SDK (PPO / REINFORCE)"]
```

## 文档

- [产品设计目标](PRODUCT.zh-CN.md)说明核心体验、规则可信度和单人使用场景。
- [界面设计规范](DESIGN.zh-CN.md)包含 OKLCH 色彩、纸面叠层、排版与布局。
- [中文文档目录](docs/README.zh-CN.md)汇总规则、设计、实现和部署文档。
- [Python SDK](packages/python-sdk/README.zh-CN.md)介绍训练命令、课程和回放。


## 参与贡献

欢迎提交规则边界问题、缺陷报告和 AI 研究实验。先查看[上游问题列表](https://github.com/mage-knight-digital/MageKnight/issues)。修复规则问题时，先在 `mk-engine` 添加能复现问题的最小 Rust 测试，再实现修复并执行 `cargo test && cargo clippy --workspace -- -D warnings`。修改客户端或共享协议时，在向 `main` 提交 PR 前运行 `bun run build && bun run lint`。

<a id="non-commercial-disclaimer--attribution"></a>

## 非商业性质与来源

这是独立的业余软件和 AI 研究项目。其非商业承诺包括销售、订阅、内购、广告等全部盈利方式。桌游由 Vlaada Chvátil 设计、WizKids／NECA 发行，桌游相关名称、商标与美术归相应权利人所有。项目没有获得上述权利人赞助、背书或合作关系。仓库在 Git 中忽略了 `packages/client/public/`，项目源码采用 [MIT 许可证](LICENSE)。实体桌游见[发行商的产品页](https://wizkids.com/mage-knight-ultimate-edition/)。
