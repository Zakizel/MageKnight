> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/ticket/SKILL.md)

```yaml
name: ticket
description: "Create a new GitHub issue from investigation or description. Use when user says 'create a ticket', 'investigate and file an issue', or describes a bug/feature to track."
user-invocable: true
argument-hint: "[description or topic to investigate]"
```

<a id="create-github-issue"></a>

# 创建 GitHub 问题

根据用户的描述或调查，为MageKnight项目创建新的GitHub期.

<a id="workflow"></a>

## 工作流程

1. **如果给一个主题来调查**:首先研究代码库来了解当前状态，受影响的文件，以及范围. 然后写一个全面的问题.

2. **如果给出直接描述**:直接从描述中创建问题.

<a id="issue-creation"></a>

## 问题创建

使用这些参数 `gh issue create` :

```bash
gh issue create \
  --title "Clear, concise title" \
  --body "Issue body with problem statement, current behavior, expected behavior" \
  --label "LABELS" \
  --project "MageKnight Development"
```

<a id="labels-to-apply"></a>

## 要应用的标签

**优先权** (需要 - 选择一个):
- `P0-critical` - 块游戏游戏
- `P1-high` - 对核心经验很重要
- `P2-medium` - 应当这样做(默认)
- `P3-low` - 很高兴有

**类型** (需要 - 选择一个):
- `bug` - 有东西断了
- `feature` - 新功能
- `edge-case` - 未处理的规则书边缘案件
- `tech-debt` - 重构，代码质量
- `docs` - 仅限文件

**区域**(选择所有适用区域):
- `area:combat`, `area:cards`, `area:mana`, `area:turn`, `area:rest`
- `area:movement`, `area:units`, `area:sites`, `area:ui`

**复杂性**(如果知道):
- `complexity:low` - 快速修复
- `complexity:high` - 重要工作

<a id="issue-body-template"></a>

## 问题机构模板

```markdown
## Summary
Brief description of the issue.

## Problem Statement
What's wrong or what's needed.

## Current Behavior
How it works now (if applicable).

## Expected Behavior
How it should work.

## Affected Files
- List key files involved

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2
```

<a id="after-creation"></a>

## 创建后

1. 向用户报告URL
2. 如果这是一个复杂的问题，请询问他们是否想要在 `docs/tickets/` 中创建一个详细的减记光谱

<a id="example"></a>

## 示例

用户："为伤口不会被打乱到甲板上的虫子创造一张罚单".

答复：
1. 调查密码库的伤口处理
2. 创建有结果的问题
3. 应用标签： `bug`, `P1-high`, `area:cards`
4. 回归："创刊号#XX:伤痕没有打入甲板".
