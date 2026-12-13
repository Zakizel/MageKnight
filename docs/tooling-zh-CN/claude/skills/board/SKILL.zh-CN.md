> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/board/SKILL.md)

```yaml
name: board
description: "View GitHub project board status. Shows issues by status (In Progress, Up Next, Backlog) with priority labels. Use when user asks 'what's the status', 'show me the board', or 'what's in progress'."
user-invocable: true
```

<a id="view-project-board-status"></a>

# 查看工程董事会状态

显示当前MageKnight开发项目板的状况.

<a id="rate-limits"></a>

## 费率限制

`gh project` 命令使用 GraphQL 并频繁获得限制率。如果得到限制率错误，请返回 REST :

```bash
# REST fallback for project board data
gh issue list --state open --limit 100 --json number,title,labels,state
```

您无法通过 REST 获得项目板状态列， 但你仍然可以显示由 priority/area/labels. 分组的问题 。

<a id="workflow"></a>

## 工作流程

<a id="1-fetch-project-data"></a>

### 1. 获取项目数据

```bash
# List all items in the project (uses GraphQL — may hit rate limits)
gh project item-list 1 --owner eshaffer321 --format json
```

如果利率限制，则回落到`gh issue list`(REST),并跳过棋盘状态列.

<a id="2-fetch-open-issues-with-labels"></a>

### 2. 用标签获取开放问题

```bash
# Get all open issues with their labels
gh issue list --state open --limit 100 --json number,title,labels
```

<a id="3-categorize-by-priority"></a>

### 3. 按优先顺序分类

按优先级分类的分组问题：
- **P0-临界**:必须立即修复
- **P1-高**:对核心经验很重要
- **P2-中型**:应当如此
- **P3-low**:有/积压的好

<a id="4-display-format"></a>

### 4. 显示格式

以明确格式介绍董事会地位：

```
## In Progress
- #42 Issue title (P1-high, area:combat)

## Up Next (Top 5 by Priority)
- #33 Resting as State (P1-high, complexity:high)
- #32 Mandatory Card Play (P1-high, complexity:low)
- #58 Unit Combat Integration (P1-high, area:combat)

## Backlog Summary
- P0-critical: 0 issues
- P1-high: 3 issues
- P2-medium: 18 issues
- P3-low: 5 issues
- Total open: 26 issues

## By Area
- area:combat: 12 issues
- area:cards: 8 issues
- area:ui: 7 issues
- area:turn: 4 issues
...
```

<a id="5-show-epic-progress"></a>

### 5. 显示 Epic 进展

单独列出任何带有`epic`标签的问题，显示子问题进度：

```bash
# Get epics
gh issue list --label "epic" --state open --json number,title
```

显示为 :
```
## Epics
- #91 Epic: All Spell Cards (8/36 sub-issues)
- #XX Epic: All Advanced Actions (0/24 sub-issues)
```

<a id="6-highlight-key-info"></a>

### 6. 突出显示密钥信息

呼唤：
- 任何P0关键问题(需要立即注意)
- 长期存在的问题
- 速胜(P1/P2+复杂度：低)

<a id="filtering-options"></a>

## 过滤选项

如果用户询问特定视图 :
- "给我看战斗问题" ~ 过滤 by `area:combat`
- "什么是高优先项" ~ 过滤 by `P1-high`
- “只显示错误” ~ 过滤器通过 `bug` 标签

<a id="example-output"></a>

## 示例输出

```
## MageKnight Development Board

### In Progress
(none currently)

### High Priority (P1)
- #33 Resting as State with Card Play Allowed (complexity:high, area:turn, area:rest)
- #32 Mandatory Card Play/Discard Per Turn (complexity:low, area:turn, area:cards)
- #58 Unit Combat Integration (area:combat, area:units)

### Quick Wins (P1/P2 + Low Complexity)
- #32 Mandatory Card Play/Discard Per Turn
- #35 Auto-Advance Combat Phases
- #39 Auto-Select Meaningless Choices

### Stats
- Total open: 30 issues
- High priority: 3
- Edge cases: 8
- Features: 18
```
