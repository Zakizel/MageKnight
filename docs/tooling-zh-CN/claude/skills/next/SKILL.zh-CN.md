> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/next/SKILL.md)

```yaml
name: next
description: "Recommend what issue to work on next based on priority, complexity, and dependencies. Use when user asks 'what should I work on', 'what's next', or 'pick something for me'."
user-invocable: true
argument-hint: "[optional: 'quick' for low complexity, 'important' for P1 only]"
```

<a id="recommend-next-issue"></a>

# 建议下一期

分析积压情况，并建议下一步工作的最佳问题。

<a id="workflow"></a>

## 工作流程

<a id="1-fetch-open-issues-and-board-status"></a>

### 1. 获取未决问题和董事会状况

```bash
# Get open issues (REST — reliable)
gh issue list --state open --limit 100 --json number,title,labels,body

# Get project board status to exclude "In Progress" items (GraphQL — may hit rate limits)
gh project item-list 1 --owner eshaffer321 --format json --limit 100 | jq '[.items[] | select(.status == "In Progress") | .content.number]'
```

如果`gh project`命令是限速的，跳过它，只是根据问题labels/priority.向用户建议，你无法检查棋盘中进行中的项目.

**重要：**
- 不包括项目板上已经"在进展"的问题(如果有的话)——另一个代理商可能正在研究这些问题.
- 不包括标签上的问题`epic` - 这些都是通过子问题跟踪的母问题，没有直接研究.

<a id="2-apply-recommendation-logic"></a>

### 2. 应用建议逻辑

**优先权顺序：**
1. P0 - 关键值( 总是第一)
2. P1-高频
3. P2-中型
4. P3-低频

**在同一优先范围内，考虑：**
- 复杂程度(为速赢优胜优胜优胜)
- 依赖性(排除其他工作障碍的问题)
- 地区分组(如果用户最近从事战斗工作，建议相关的战斗问题)

<a id="3-quick-win-filter"></a>

### 3. 快速赢取过滤器

如果用户说`/next quick`或要求"快一点":
- 只过滤到 `complexity:low`
- 在该组内优先安排P1 > P2

<a id="4-important-filter"></a>

### 4. 重要过滤器

如果用户说`/next important`:
- 只过滤到`P0-critical`和`P1-high`
- 包含甚至高复杂度项目

<a id="5-present-recommendations"></a>

### 5. 现建议

提供前3项建议的推理：

```
## Recommended: #32 Mandatory Card Play/Discard Per Turn

**Why this one:**
- P1-high priority (important for core rules)
- Low complexity (can complete quickly)
- No dependencies on other issues
- Foundational rule that should be enforced early

**Labels:** P1-high, complexity:low, area:turn, area:cards, edge-case

**Summary:** The engine doesn't enforce that players must play at least one card per turn...

---

## Alternatives

**#33 Resting as State** (P1-high, complexity:high)
- Also high priority but more complex
- Good if you have more time

**#58 Unit Combat Integration** (P1-high)
- Important for gameplay
- Moderate scope
```

<a id="6-offer-to-start"></a>

### 6. 启动提议

经建议后，提议：
"你希望我开始研究32号吗？ `/work #32`"

<a id="consideration-factors"></a>

## 考虑因素

1. **Momentum**:如果用户刚刚完成一个战斗问题，建议相关的战斗工作.
2. **平衡**:如果最近做了许多边缘情况，则说明一个特征
3. **依赖性**:如果一个问题取决于另一个问题(稀有，但检查"依赖性"或"被锁"的发行机构),请注意.
4. **时间**:如果晚点，建议迅速胜过复杂任务(如果知道的话)

<a id="example"></a>

## 示例

用户：`/next`

答复：
"根据你的积压，我建议**#32:强制卡Play/Discard Per Turn**

- **优先级：** P1-高
- **复杂性：** 低
- **区域：** 转动管理，卡
- **为什么：** 这是快速执行的基本规则执行，它将在不进行大量投资的情况下提高游戏精度.

**替代品：**
- #33 休养状态(P1-高但复杂)
- #58 单位战斗一体化(P1-高，范围更广)

想让我从32号开始吗？"
