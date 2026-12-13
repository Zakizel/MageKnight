> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/done/SKILL.md)

```yaml
name: done
description: "Complete work on current issue, create PR, and update project board. Use when implementation is complete and ready for review."
user-invocable: true
argument-hint: "[optional: #issue-number if not obvious from context]"
```

<a id="complete-work-on-issue"></a>

# 完成关于问题的工作

总结实施，创建拉取请求，更新跟踪.

<a id="workflow"></a>

## 工作流程

<a id="1-verify-implementation-complete"></a>

### 1. 核查执行情况

在进行之前，确保：
- 符合该问题的所有接受标准
- 考试通过： `bun run test`
- 构建成功 : `bun run build`
- 林特通行证：`bun run lint`

如果任何检查失败，在完成前先修好.

<a id="2-identify-the-issue"></a>

### 2. 确定问题

确定我们要解决的是什么问题：
- 如果给定， 则使用所提供的参数
- 检查最近的承诺信件以获取引用
- 检查当前分支名称以获取议题编号
- 询问用户是否不明

<a id="3-rebase-and-resolve-conflicts"></a>

### 3. 重建和解决冲突

在创建 PR 之前， 确保该分支与主要 :

```bash
# Fetch latest main
git fetch origin main

# Rebase onto main
git rebase origin/main
```

**如果发生冲突：**

1. 识别相冲突文件 : `git status`
2. 对于每个相冲突文件 :
   - 读取文件以了解两个版本
   - 解决冲突，保持两种变化的意图
   - 偏好为不相关的代码进行主更改
   - 保持我们为特性而做的修改
3. 解决后： `git add <resolved-files> && git rebase --continue`
4. 如果冲突过于复杂( 触摸相同的逻辑) , 需要用户审查的旗号

**成功重新基准后：**

```bash
# Re-run tests to catch integration issues
bun run build && bun run lint && bun run test
```

如果测试在重新基础后失败，在进行之前先解决整合问题。

<a id="35-local-coderabbit-review"></a>

### 3.5 当地审查CodeRabbit

按"前PRCodeRabbit评论"CLAUDE. md后再创建PR.

<a id="4-update-issue---check-ac-boxes"></a>

### 4. 更新问题 -- -- 检查AC 框

在创建 PR 之前， 更新发行机构以检查完成的接受标准：

```bash
# Get current issue body
BODY=$(gh issue view $ISSUE_NUM --json body -q '.body')

# For each acceptance criterion that was implemented:
# - Find the checkbox line: "- [ ] <criterion>"
# - Replace with: "- [x] <criterion>"

# Update the issue with checked boxes
gh issue edit $ISSUE_NUM --body "$UPDATED_BODY"
```

这确保了问题准确地反映已经取得的成就。

<a id="5-create-pull-request"></a>

### 5. 创建拉取请求

```bash
gh pr create \
  --title "Brief description of changes" \
  --body "$(cat <<'EOF'
## Summary
Brief description of what was implemented.

## Changes
- Change 1
- Change 2

## Test Plan
- How to test this change

Closes #ISSUE_NUMBER
EOF
)"
```

**重要**:将`Closes #XX` 包含在PR 机体中，以便在合并时自动关闭问题.

<a id="6-add-completion-comment"></a>

### 6. 添加补全注释

```bash
gh issue comment ISSUE_NUM --body "Implementation complete. PR: #PR_NUMBER"
```

<a id="7-project-board-status"></a>

### 7. 项目委员会

这个问题一直保留"In Progress"直到合并PR. 合并后，GitHub自动通过`Closes #XX`关闭问题，项目委员会应当将其自动移动到"Done".

如果您需要手动移动到 Done (GraphQL ——可能达到利率限制，如果利率限制的话跳过，因为 `Closes #XX` 输入 PR 在合并时处理它 :
```bash
ITEM_ID=$(gh project item-list 1 --owner eshaffer321 --format json --limit 100 | jq -r '.items[] | select(.content.number == ISSUE_NUM) | .id')
gh project item-edit --project-id "PVT_kwHOAYaRMc4BNjzC" --id "$ITEM_ID" --field-id "PVTSSF_lAHOAYaRMc4BNjzCzg8hL6U" --single-select-option-id "98236657"
```

<a id="8-report-to-user"></a>

### 8. 向用户报告

提供：
- PR URL
- 所作改动摘要
- 任何供审查的说明

<a id="commit-message-format"></a>

## 提交信件格式

使用常规承诺 :
- `feat: description` - 新特性
- `fix: description` - 错误修正
- `refactor: description` - 代码更改，既不修正错误，也不添加特性
- `docs: description` - 仅限文件
- `test: description` - 添加试验

包括问题参考：`feat: implement mandatory card play (#32)`

<a id="example"></a>

## 示例

用户："看起来不错，收尾"

答复：
1. 运行 `bun run build && bun run lint && bun run test`
2. 如果传递， 则创建带有正确消息的承诺
3. 推动分支
4. 以"关闭 #32"创建 PR
5. 与PR 链接对问题的评论
6. "创刊PR#XX 发行#32. 准备审查".
