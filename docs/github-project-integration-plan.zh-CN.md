> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/github-project-integration-plan.md)

<a id="github-project-integration-plan"></a>

# GitHub 项目一体化计划

<a id="overview"></a>

## 概览

这项计划建立了一个GitHub 问题+项目工作流程，并严格整合Claude Code,目的是在使克劳德能够参与PM工作流程的同时，将高层次的能见度纳入优先事项和进展。

---

<a id="part-1-github-setup"></a>

## 第1部分：GitHub 设置

<a id="11-labels"></a>

### 1.1 标签

创建过滤和分类标签 :

**优先** (颜色：红色 ~ 绿色梯度)
| 标签 | 颜色 | 说明 |
|-------|-------|-------------|
| `P0-critical` | `#b60205` | 块块游戏游戏，必须立即修复 |
| `P1-high` | `#d93f0b` | 对核心经验很重要 |
| `P2-medium` | `#fbca04` | 应该如此，但并不急 |
| `P3-low` | `#0e8a16` | 很高兴有，积压 |

**类型** (颜色： blues/purples).
| 标签 | 颜色 | 说明 |
|-------|-------|-------------|
| `bug` | `#d73a4a` | 有东西坏了 |
| `feature` | `#0075ca` | 新功能 |
| `edge-case` | `#7057ff` | 未处理的规则书边缘案件 |
| `tech-debt` | `#5319e7` | 代码质量， 重构 |
| `docs` | `#0052cc` | 仅限文件 |

**面积** (颜色：greens/teals)
| 标签 | 颜色 | 说明 |
|-------|-------|-------------|
| `area:combat` | `#1d76db` | 战斗系统 |
| `area:cards` | `#1d76db` | 甲板卡牌效果 |
| `area:mana` | `#1d76db` | 马纳系统 |
| `area:turn` | `#1d76db` | 转动结构、阶段 |
| `area:rest` | `#1d76db` | 休养力学 |
| `area:movement` | `#1d76db` | 地形移动 |
| `area:units` | `#1d76db` | 单位，招募 |
| `area:sites` | `#1d76db` | 遗址、征服 |
| `area:ui` | `#1d76db` | Client/UI |

**复杂性**
| 标签 | 颜色 | 说明 |
|-------|-------|-------------|
| `complexity:low` | `#c5def5` | 小变动， < 1小时 |
| `complexity:high` | `#0e8a16` | 重要工作， 多个文件 |

<a id="12-project-board"></a>

### 1.2 项目委员会

创建一个带有这些列的工程 GitHub :

| 栏 | 目的 |
|--------|---------|
| **后置日志** | 所有尚未列为优先工作事项的问题 |
| **上下** | 确定优先事项，准备着手 |
| **在进行中** | 目前正在进行中 |
| **《审查》** | PR 尚未开放，等待review/merge |
| **完成** | 已完成和合并 |

<a id="13-migrate-existing-tickets"></a>

### 1.3 现有车票

每张加码罚单在`docs/tickets/`:
1. 从票中创建标题GitHub 发行
2. 将标记下的内容复制为发行机构
3. 根据票面元数据应用适当的标签
4. 添加到工程板( acklog 列)
5. 将链接添加到原有的标记下文件
6. 更新下标文件， 在顶端有问题链接

---

<a id="part-2-claude-code-skills"></a>

## 第2部分：技能Claude Code

<a id="21-ticket---create-new-ticket"></a>

### 2.1 `/ticket` - 创建新票

创建调查GitHub期，增加项目.

```
.claude/skills/ticket/SKILL.md
```

**目的**:当你说"调查X并创造一张票"时，克劳德调查，写出问题，在GitHub中创造，并增加项目.

**其行为**:
1. 研究密码库中的issue/feature
2. 用GitHub 发行格式写票
3. 以适当的标签创建问题
4. 添加到项目板( 备份)
5. 在 `docs/tickets/` 中为复杂问题可选择创建标记下谱

<a id="22-work---start-working-on-issue"></a>

### 2.2 `/work` - 开始研究问题

提出一个问题，确定状况，开始执行。

```
.claude/skills/work/SKILL.md
```

**目的**:用`/work #123`或`/work`(从Up Next中摘取)来输入。

**其行为**:
1. 从 GitHub 获取发行细节
2. 将发行期移至项目板上的“ In Progress”
3. 读取任何链接的下划线光谱
4. 罚单后开始执行
5. 视需要随进展情况评论而更新问题

<a id="23-done---complete-work-on-issue"></a>

### 2.3 `/done` - 完成关于问题的工作

完成当前工作，更新GitHub.

```
.claude/skills/done/SKILL.md
```

**目的**:完成执行时，要清理完成.

**其行为**:
1. 创建链接到问题的 PR (如果还没有)
2. 将一期移至“ In Review” 中
3. 添加补全注释以发布
4. 以执行说明更新任何降标规格

<a id="24-board---view-project-status"></a>

### 2.4 `/board` - 查看项目状态

显示当前工程板状态 。

```
.claude/skills/board/SKILL.md
```

**目的**:快速看一看在进行中，下一步等.

**其行为**:
1. 获取工程板状态
2. 按栏显示问题
3. 突出优先事项

<a id="25-next---what-should-i-work-on"></a>

### 2.5`/next` - 我该做什么工作？

根据优先顺序建议下一期。

```
.claude/skills/next/SKILL.md
```

**目的**:当你问"我该做什么工作？"时，给出建议.

**其行为**:
1. 查看“ 上下” 一栏
2. 考虑优先标签
3. 考虑问题之间的依赖性
4. 建议处理1-3个最高问题

---

<a id="part-3-workflow"></a>

## 第3部分：工作流程

<a id="creating-new-tickets"></a>

### 创建新票

**你**:"调查为什么XYZ不起作用，创造一张票".
**Claude**:调查，运行 `/ticket` 用标签创建问题

**你**: `/ticket Add support for Lost Legion expansion`
**克劳德**: 与您的描述直接创建问题.

<a id="working-on-issues"></a>

### 关于问题的工作

**你**: `/work #42`
**克劳德**:
- 将42号移动到“ In Progress”
- 读取 + 任何标记下谱
- 执行feature/fix
- 关于进展问题的评论

**你**: `/work` (无编号)
**克劳德**:从"Up Next"中选择最高优先级并开始

<a id="completing-work"></a>

### 正在完成工作

**你**:"看起来不错，把它包起来"
**克劳德**: 运行 `/done`
- 以"关闭 #42"创建 PR
- 将发行移至“ 在回顾”
- 添加摘要注释

<a id="checking-status"></a>

### 正在检查状态

**你**: `/board`
**克劳德**: shows:
```
## In Progress
- #42 Combat damage calculation bug (P1-high, complexity:low)

## Up Next
- #38 Resting state implementation (P1-high, complexity:high)
- #41 Mandatory card play per turn (P1-high, complexity:low)

## Backlog (top 5 by priority)
- ...
```

**你**: `/next`
**克劳德**:"基于优先性和复杂性，我推荐#41(每转弯必打牌)——这是P1高但低的复杂度，好快赢".

---

<a id="part-4-integration-behavior"></a>

## 第4部分：融合行为

<a id="automatic-behaviors-via-skill-instructions"></a>

### 自动行为( 通过技能指示)

在研究任何问题时：
- 承诺信息中的参考问题编号(`fix: resolve combat bug (#42)`)
- 与问题的联系PRs
- starting/completing 工作时更新发行状态
- 添加对重大进展的评论

<a id="markdown-specs"></a>

### 标记下光谱

对于复杂问题(复杂度：高),我们保留下调的规格`docs/tickets/`:
- 更多可搜索的克劳德
- 版本控制
- 可包含代码示例， 图表
- 向下标记文件发布链接

简单的问题只是使用 GitHub 发行机构。

---

<a id="part-5-commands-summary"></a>

## 第5部分：命令摘要

| 命令 | 目的 |
|---------|---------|
| `/ticket [description]` | 创建新版本 |
| `/work [#number]` | 开始研究问题 |
| `/done` | 完成当前问题，创建PR |
| `/board` | 查看工程板状态 |
| `/next` | 获得下一期的建议 |

---

<a id="implementation-steps"></a>

## 执行步骤

1. **创建标签** 通过 `gh label create`
2. **通过`gh project create` 创建项目**
3. **搬迁票** - 从markdown文件中创建问题
4. **在`.claude/skills/`中创建技能**
5. **试验工作流程**,附带一个简单的问题

---

<a id="questions-for-you"></a>

## 对你的问题

1. **项目范围**:仅此重播，还是要单项项目跨越多个重播？.

2. **标记下规格**:保留所有问题，还是只保留复杂的问题？

3. **自动派任**:问题在创建时是否应该自动派给您？

4. **里程碑**: 想要按里程碑划分问题(如"v1.0核心规则完成")吗？

5. **附加标签**:你认为其他分类有用吗？
