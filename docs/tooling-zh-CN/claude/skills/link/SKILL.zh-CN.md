> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/link/SKILL.md)

```yaml
name: link
description: "Link GitHub issues as sub-issues or blockers. Use when organizing epics or marking dependencies between issues."
user-invocable: true
argument-hint: "<child> to <parent> | <issue> blocked by <blocker>"
```

<a id="link-github-issues"></a>

# 链接GitHub 问题

建立问题之间的关系：子问题(parent/child)和阻塞(依赖).

<a id="usage"></a>

## 使用量

```
/link #45 to #103          # Make #45 a sub-issue of epic #103
/link #45 blocked by #108  # Mark #45 as blocked by #108
```

<a id="getting-node-ids"></a>

## 获取节点 IDs

两个突变都取 GraphQL 节点 IDs ,而不是发行号。从 repo 内部运行，从而 `gh` 填入 `{owner}/{repo}` 从当前远程(不要硬码所有者；repo 已经移动过) :

```bash
gh api repos/{owner}/{repo}/issues/<number> --jq '.node_id'
```

<a id="sub-issues-parentchild"></a>

## 子问题(Parent/Child)

子问题在史诗下组织工作，儿童问题出现在史诗的子问题列表中.

```bash
PARENT_ID=$(gh api repos/{owner}/{repo}/issues/<parent_number> --jq '.node_id')
CHILD_ID=$(gh api repos/{owner}/{repo}/issues/<child_number> --jq '.node_id')

gh api graphql -f query="
mutation {
  addSubIssue(input: {
    issueId: \"$PARENT_ID\"
    subIssueId: \"$CHILD_ID\"
  }) {
    issue { number }
    subIssue { number }
  }
}"
```

问题只能有一个父版。 要将其移动到不同的史诗， 请在输入中添加 `replaceParent: true` 。

<a id="finding-epics"></a>

### 查找 Epics

列出开放的史诗，而不是依赖一个硬编码的表格，该表格将变得僵化：

```bash
gh issue list --label epic --state open --limit 50
```

<a id="blockers-dependencies"></a>

## 阻塞器( 依赖)

Blockers指一个问题在另一个问题解决之前无法完成. `issueId`是**被封**的问题；`blockingIssueId`是**被封**的问题.

```bash
BLOCKED_ID=$(gh api repos/{owner}/{repo}/issues/<blocked_number> --jq '.node_id')
BLOCKER_ID=$(gh api repos/{owner}/{repo}/issues/<blocker_number> --jq '.node_id')

gh api graphql -f query="
mutation {
  addBlockedBy(input: {
    issueId: \"$BLOCKED_ID\"
    blockingIssueId: \"$BLOCKER_ID\"
  }) {
    issue { number }
    blockingIssue { number }
  }
}"
```

要撤销链接，请使用`removeBlockedBy`(相同的输入)或`removeSubIssue`(`issueId`+`subIssueId`).

<a id="complete-example"></a>

## 完整示例

**情景：** 将#150号问题作为史诗#103的子问题，并标注它被#108.

```bash
EPIC_ID=$(gh api repos/{owner}/{repo}/issues/103 --jq '.node_id')
NEW_ID=$(gh api repos/{owner}/{repo}/issues/150 --jq '.node_id')
BLOCKER_ID=$(gh api repos/{owner}/{repo}/issues/108 --jq '.node_id')

gh api graphql -f query="
mutation {
  addSubIssue(input: { issueId: \"$EPIC_ID\", subIssueId: \"$NEW_ID\" }) {
    issue { number }
    subIssue { number }
  }
}"

gh api graphql -f query="
mutation {
  addBlockedBy(input: { issueId: \"$NEW_ID\", blockingIssueId: \"$BLOCKER_ID\" }) {
    issue { number }
    blockingIssue { number }
  }
}"
```

<a id="errors"></a>

## 错误

- **`Field '...' doesn't exist on type 'Mutation'`**:GitHub 重新命名为变种。
  `gh api graphql -f query='{ __type(name:"Mutation"){ fields { name } } }' --jq '.data.__type.fields[].name' | grep -iE "subissue|blocked"`
  并更新这一技能。
- **速率有限**:在几分钟内告诉用户并建议再次尝试，或在GitHubUI中手动连接.

<a id="workflow"></a>

## 工作流程

1. **解析输入**:提取问题编号和关系类型.
2. **获得节点IDs **:每期`gh api repos/{owner}/{repo}/issues/<n> --jq '.node_id'`.
3. **创建关系**: `addSubIssue` 或 `addBlockedBy`.
4. **报告回**:确认链接被创建.

<a id="report-back"></a>

## 返回报告

```
Linked #150 → #103 (sub-issue)
Linked #150 ← blocked by #108
```
