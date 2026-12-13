> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/work/SKILL.md)

```yaml
name: work
description: "Start working on a GitHub issue. Use when user says 'work on #123', 'start issue 42', or 'pick up the next task'."
user-invocable: true
argument-hint: "[#issue-number or 'next'] [--worktree]"
```

<a id="start-working-on-issue"></a>

# 开始研究问题

开始研究GitHub个问题，跟踪项目委员会的进展情况。

<a id="workflow"></a>

## 工作流程

<a id="1-identify-the-issue"></a>

### 1. 确定问题

**如果提供发行号**(例如`/work #42`或`/work 42`):
```bash
gh issue view $ARGUMENTS --json number,title,body,labels,state
```

**如果没有提供数字**(`/work`或`/work next`):
```bash
# Get highest priority issue from project
gh issue list --label "P0-critical" --state open --limit 1
# If none, try P1-high
gh issue list --label "P1-high" --state open --limit 1
```

<a id="2-check-for-epic-label"></a>

### 2. 检查Epic标签

如果问题有`epic`个标签，则**不直接着手**。
- 通知用户这是史诗( 父母的问题)
- 列出其子问题(如有)
- 建议选择一个子问题来研究

```bash
# Check if issue has epic label
gh issue view ISSUE_NUM --json labels --jq '.labels[].name' | grep -q "^epic$"
```

<a id="25-check-not-already-in-progress"></a>

### 2.5. 检查尚未执行中

校验这个问题还没有开始研究：
```bash
# Get current project item status (GraphQL — may hit rate limits)
ITEM_ID=$(gh project item-list 1 --owner eshaffer321 --format json --limit 100 | jq -r '.items[] | select(.content.number == ISSUE_NUM) | .id')
```

如果利率有限制， 请跳过此检查并继续 。

如果已经"In Progress",请警告用户，确认他们想要继续使用.

<a id="3-move-to-in-progress"></a>

### 3. 移到进行中

更新项目董事会状况，防止其他代理人抓住同一问题：

```bash
# Get the item ID for this issue (GraphQL — may hit rate limits)
ITEM_ID=$(gh project item-list 1 --owner eshaffer321 --format json --limit 100 | jq -r '.items[] | select(.content.number == ISSUE_NUM) | .id')

# Move to "In Progress" status
# Project ID: PVT_kwHOAYaRMc4BNjzC
# Status field ID: PVTSSF_lAHOAYaRMc4BNjzCzg8hL6U
# "In Progress" option ID: 47fc9ee4
gh project item-edit --project-id "PVT_kwHOAYaRMc4BNjzC" --id "$ITEM_ID" --field-id "PVTSSF_lAHOAYaRMc4BNjzCzg8hL6U" --single-select-option-id "47fc9ee4"
```

如果在项目板更新上限制费率，则跳过并进行——与`Closes #XX`合并后的PR将处理状态.

将`ISSUE_NUM`改为实际发行号。

<a id="4-add-comment"></a>

### 4. 添加注释

```bash
gh issue comment ISSUE_NUM --body "Starting work on this issue."
```

<a id="5-create-branch-and-optionally-worktree"></a>

### 5. 创建处(和可选的工作树)

**标准模式**(默认):
```bash
# Create feature branch from main
BRANCH_NAME="issue-${ISSUE_NUM}-$(echo "$TITLE" | tr '[:upper:]' '[:lower:]' | tr ' ' '-' | sed 's/[^a-z0-9-]//g' | cut -c1-30)"
git checkout -b "$BRANCH_NAME"
```

**工作树模式**(如果`--worktree`旗或从/执行中调用):
```bash
# Generate branch name
BRANCH_NAME="issue-${ISSUE_NUM}-$(echo "$TITLE" | tr '[:upper:]' '[:lower:]' | tr ' ' '-' | sed 's/[^a-z0-9-]//g' | cut -c1-30)"

# Create worktree in dedicated directory
WORKTREE_DIR="$HOME/.claude-worktrees/mage-knight"
mkdir -p "$WORKTREE_DIR"
WORKTREE_PATH="${WORKTREE_DIR}/${BRANCH_NAME}"
git worktree add "$WORKTREE_PATH" -b "$BRANCH_NAME"

echo "Created worktree at: $WORKTREE_PATH"
echo "To work in worktree: cd $WORKTREE_PATH"
echo "Add to Claude context: /add-dir ~/.claude-worktrees/mage-knight/"
```

向用户报告分支名称和工作树路径(如果适用)。

<a id="6-gather-context"></a>

### 6. 收集背景

- 读完发行机构
- 如果在 `docs/tickets/` 中引用一个下划线， 请读取该文件
- 从问题描述中识别受影响的文件
- 读取相关源文件以了解当前执行
- **从发行机构提取接受标准**(核对框、编号清单或AC节)

<a id="7-create-implementation-plan"></a>

### 7. 制定实施计划

使用TodoWrite工具根据问题的接受标准创建任务列表.

<a id="8-begin-implementation"></a>

### 8. 开始执行

开始通过任务列表工作，实施修改.

<a id="status-tracking"></a>

## 状态跟踪

在整个执行过程中：
- 任务完成时更新待办事宜
- 如果你发现阻塞器，请评论这个问题
- 向用户通报进展情况

<a id="example"></a>

## 示例

用户：`/work #32`

答复：
1. 获取第32期的细节
2. "开始在32号工作：强制卡Play/Discard 每一个转弯"
3. 如果存在， 则读取链接的 spec
4. 从接受标准创建待办事宜列表
5. 开始执行

用户：`/work`

答复：
1. "寻找最优先的问题..."
2. "Found #33(P1-高):以允许的卡牌玩法作为国家休养".
3. "开始在33号工作..."

<a id="summary-output"></a>

## 产出摘要

在收集背景并创建实施计划后，提供一个**验证步骤**节，告诉用户完成后如何核实工作：

```markdown
## Validation Steps

To verify this feature works correctly:
1. [Step-by-step user journey to test the feature]
2. [Expected behavior at each step]
3. [Edge cases to check]
```

例如，如果问题涉及强制卡牌播放：
- "开始新的游戏，开始轮到你"
- "尝试结束转弯而不打牌 - 应该看到错误"
- "打一张牌，然后结束转弯 - 应该成功"
- "用边道玩的试验也一样"

这有助于用户确切知道在实施完成后要测试什么。
