> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/commands/implement.md)

```yaml
description: Implement a GitHub issue and create a PR
argument-hint: "#issue-number"
allowed-tools: Bash(*), Read, Write, Edit, Glob, Grep, Task, TodoWrite
```

<a id="implement-issue"></a>

# 执行问题

执行GitHub 期端对端并创建PR 关闭.

**假设：** 已经安装正确 worktree/branch. 附属物，只需执行和PR。

<a id="phase-1-get-the-issue"></a>

## 第一阶段：获取问题

```bash
gh issue view $ARGUMENTS --json number,title,body,labels
```

仔细读取发文体。
- 问题编号和标题
- 接受标准(核对框、编号清单或AC节)
- 如果它引用了 `docs/tickets/` 中的规格， 请也读读该文件

从接受标准创建待办事宜列表 。

---

<a id="phase-2-codebase-exploration"></a>

## 第二阶段：密码库勘探

发射2-3 **代码探索器** 剂在 PARALLEL 中，以了解需要改变的：

1. **类似地物**:"寻找与[地相似的地物并追踪其实施".
2. **建筑**:"绘制[受影响地区]的建筑和图案".
3. **影响**:"确定所有受[地影响的文件和系统".

代理完成后，READ 所有已确认的关键文件.

---

<a id="phase-3-implementation"></a>

## 第3阶段：实施

1. 遵循已有的代码库模式
2. 执行每个接受标准
3. 写入新行为的测试
4. 更新您正在进展的待办事宜
5. 随你去吧： `feat: description (#XX)`

定期运行 :
```bash
bun run build && bun run lint && bun run test
```

---

<a id="phase-4-create-pr"></a>

## 第4阶段：创建PR

<a id="41-rebase-on-main"></a>

### 4.1 以主为基础

```bash
git fetch origin main
git rebase origin/main
```

如果发生冲突，请解决。在重新基准后重新核实：
```bash
bun run build && bun run lint && bun run test
```

<a id="415-local-coderabbit-review"></a>

### 4.1.5 当地审查CodeRabbit

按"前PRCodeRabbit评论"CLAUDE. md 推前.

<a id="42-push-and-create-pr"></a>

### 4.2 推和创建PR

```bash
git push -u origin $(git branch --show-current)

PR_URL=$(gh pr create \
  --title "<Brief description>" \
  --body "$(cat <<'EOF'
## Summary
<What was implemented>

## Changes
- <Change 1>
- <Change 2>

Closes #ISSUE_NUM
EOF
)")

echo "PR created: $PR_URL"
```

**临界**: `Closes #XX` 必须位于机体PR.

---

<a id="phase-5-report"></a>

## 第5阶段：报告

```markdown
## Implementation Complete

**Issue:** #XX - <Title>
**PR:** <PR_URL>

### Changes Made
- <Key changes>

### Acceptance Criteria
- [x] AC 1
- [x] AC 2

**PR Link:** <PR_URL>
```
