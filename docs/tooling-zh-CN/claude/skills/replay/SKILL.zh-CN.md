> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/replay/SKILL.md)

```yaml
name: replay
description: "Generate UI-viewable replay artifacts from a trained RL checkpoint. Use when user asks to generate replays, view agent behavior, or step through games."
user-invocable: true
argument-hint: "[run-name or checkpoint-path] [--seeds 1-5] [--no-oracle]"
```

<a id="generate-replay-artifacts"></a>

# 生成回放文件

从一个训练有素的RL检查点生成JSON 产物文件，可以在客户端回放查看器中查看.

<a id="quick-reference"></a>

## 快速引用

```bash
cd packages/python-sdk && source .venv/bin/activate
python scripts/generate_replays.py <checkpoint> --artifact --combat-oracle --commerce-oracle --seeds 1-5 --output-dir sim-artifacts/<run-name>
```

<a id="workflow"></a>

## 工作流程

<a id="1-resolve-the-checkpoint"></a>

### 1. 解决检查点问题

**如果提供运行名称**(例如`/replay explore-fix-v1`):
```bash
# Find the latest checkpoint in the run
ls packages/python-sdk/training/runs/$1/checkpoints/ | sort | tail -1
```
检查点路径： `training/runs/$1/checkpoints/<latest>.pt`

**如果提供完整的检查点路径**:直接使用。

**如果没有参数**: 列出可用的运行并询问哪个。
```bash
ls packages/python-sdk/training/runs/
```

<a id="2-parse-options"></a>

### 2. 分析选项

- `--seeds N-M` — 种子范围( 默认： `1-5`)
- `--no-oracle` — 跳过精确战斗搜索( 默认： 启用精确求解器)
- 运行名称来自检查点路径或参数

<a id="3-generate-artifacts"></a>

### 3. 产生人工活性

**IMPORTANT**:输出目录必须使用`sim-artifacts/`(连字符，不下划线)来匹配Vite服务器配置.

```bash
cd packages/python-sdk && source .venv/bin/activate

python scripts/generate_replays.py \
  training/runs/<run-name>/checkpoints/<checkpoint>.pt \
  --artifact \
  --combat-oracle \
  --seeds 1-5 \
  --output-dir sim-artifacts/<run-name>
```

如果指定了`--no-oracle`,则Omit `--combat-oracle`。

<a id="4-report-results"></a>

### 4. 报告结果

显示结果列表 :
- 种子、英雄、步骤、名人、级别、回合、结果

告诉用户：
- 手动装置在`packages/python-sdk/sim-artifacts/<run-name>/`
- 要查看： 以 `bun run dev:rust` 开始 UI, 打开回放查看器， 从下拉( 或拖放任何 JSON 文件) 选择 。

<a id="notes"></a>

## 页:1

- `set_rl_mode(True)` 已被脚本调用 —— 这禁用取消动作
- 精确战斗搜索使用详尽的树搜索(1M节点限制)来进行最佳战斗游戏
- Artifact 文件包含每个步骤的完整状态快照，在 UI 中可逐帧查看
- Vite Dev服务器自动发现文物从`packages/python-sdk/sim-artifacts/`通过`/__artifacts`端点
- `sim-artifacts/` 目录被勾销
