# Mage Knight 中文文档目录

对应分支 `feat/zh-cn-localization`，基准提交 `592957bb`。文档使用简体中文，保留原始代码块。首页、产品说明、Python SDK 入门和 Terraform 部署说明已逐段校订，其余技术说明为机器翻译初稿，可从文首对照英文。

> [英文文档索引](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/README.md)

## 游戏规则

- [已有中文规则速查](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/rules/rulebook.zh-CN.md)涵盖轮次、回合、战斗、敌人能力和升级。
- [中文规则进阶指南](rules/playing-guide.zh-CN.md)补充开局、移动、当地互动、伤口治疗、合作攻城、剧本和计分。
- [英文规则书和剧本书](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/rules/rulebook.md)可核对原始定义和剧本细则。

## 项目入门

- [代码库维护说明](../CLAUDE.zh-CN.md)
- [界面设计规范](../DESIGN.zh-CN.md)
- [产品设计目标](../PRODUCT.zh-CN.md)
- [项目简介、安装与架构](../README.zh-CN.md)

## 设计与工程

- [新增卡牌效果](design/adding-new-card-effects.zh-CN.md)
- [专注牌的强化机制](design/concentration-card-boost.zh-CN.md)
- [敌人目标选择效果](design/enemy-targeting-effects.zh-CN.md)
- [分步分配战斗资源](design/incremental-combat-allocation.zh-CN.md)
- [魔力抽取的强化效果](design/mana-draw-powered-effect.zh-CN.md)
- [计分系统架构](design/scoring-system-architecture.zh-CN.md)
- [战术牌效果设计](design/tactic-effects-design.zh-CN.md)
- [GitHub 项目集成计划](github-project-integration-plan.zh-CN.md)
- [代码维护性重构计划](plans/codebase-health-refactor-plan.zh-CN.md)
- [允许黑色魔力作为任意颜色的方案](plans/mana-pull-black-as-any-color.zh-CN.md)
- [供应区界面设计](plans/offer-view-design.zh-CN.md)
- [PixiJS 拖放迁移](plans/pixi-dnd-migration.zh-CN.md)
- [纯 Rust 强化学习技术提案](plans/pure-rust-rl-rfc.zh-CN.md)
- [Rust WebSocket 契约提案](plans/rust-websocket-contract-rfc.zh-CN.md)
- [渲染架构分析](rendering-architecture-analysis.zh-CN.md)
- [开发工单模板](tickets/_template.zh-CN.md)

## SDK、评估与工具

- [强化学习注意力原型](../experiments/rl-attention-prototype/README.zh-CN.md)
- [Rust 引擎开发说明](../packages/engine-rs/CLAUDE.zh-CN.md)
- [战斗搜索基准工具](../packages/engine-rs/tools/mk-combat-search/README.zh-CN.md)
- [Python SDK 开发说明](../packages/python-sdk/CLAUDE.zh-CN.md)
- [Python SDK 使用说明](../packages/python-sdk/README.zh-CN.md)
- [技能评估与自适应课程](../packages/python-sdk/evaluation/README.zh-CN.md)
- [检查点评估报告](../packages/python-sdk/evaluation/REPORT.zh-CN.md)
- [单人技能评估排行榜](../packages/python-sdk/evaluation/leaderboard/mk-solo-skill-v1/leaderboard.zh-CN.md)

## Terraform 部署

- [Terraform 部署流程](../terraform/README.zh-CN.md)
- [Cloudflare 令牌初始化](../terraform/bootstrap/cloudflare-token/README.zh-CN.md)
- [Terraform 开发环境](../terraform/environments/dev/README.zh-CN.md)
- [Terraform 生产环境](../terraform/environments/prod/README.zh-CN.md)

## 开发助手与代码评审

- [代码架构设计助手](tooling-zh-CN/claude/agents/code-architect.zh-CN.md)
- [代码库探索助手](tooling-zh-CN/claude/agents/code-explorer.zh-CN.md)
- [代码评审助手](tooling-zh-CN/claude/agents/code-reviewer.zh-CN.md)
- [范围评估助手](tooling-zh-CN/claude/agents/scope-assessor.zh-CN.md)
- [实施命令](tooling-zh-CN/claude/commands/implement.zh-CN.md)
- [查看项目看板](tooling-zh-CN/claude/skills/board/SKILL.zh-CN.md)
- [完成工单](tooling-zh-CN/claude/skills/done/SKILL.zh-CN.md)
- [链接工单](tooling-zh-CN/claude/skills/link/SKILL.zh-CN.md)
- [挑选下一项工作](tooling-zh-CN/claude/skills/next/SKILL.zh-CN.md)
- [生成回放文件](tooling-zh-CN/claude/skills/replay/SKILL.zh-CN.md)
- [创建工单](tooling-zh-CN/claude/skills/ticket/SKILL.zh-CN.md)
- [检查虚拟机状态](tooling-zh-CN/claude/skills/vm-status/SKILL.zh-CN.md)
- [开始工单](tooling-zh-CN/claude/skills/work/SKILL.zh-CN.md)
- [代码质量复核要求](tooling-zh-CN/coderabbit/instructions/anti-slop.zh-CN.md)
- [客户端与共享包评审要求](tooling-zh-CN/coderabbit/instructions/client-and-shared.zh-CN.md)
- [Rust 游戏引擎评审要求](tooling-zh-CN/coderabbit/instructions/mk-engine.zh-CN.md)
- [Rust 惯用写法](tooling-zh-CN/coderabbit/instructions/rust-idioms.zh-CN.md)
- [测试有效性](tooling-zh-CN/coderabbit/instructions/test-integrity.zh-CN.md)
- [合并前架构检查](tooling-zh-CN/coderabbit/pre-merge-checks/anti-slop-architecture.zh-CN.md)
- [测试有效性](tooling-zh-CN/coderabbit/pre-merge-checks/test-integrity.zh-CN.md)

## 游戏组件英文资料

以下文件引用桌游原始卡牌、标记、规则书或玩家百科。通过链接可查到完整来源。

- [基础行动牌](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/basic-actions.md)
- [高级行动牌](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/advanced-actions.md)
- [法术](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/spells.md)
- [神器](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/artifacts.md)
- [技能](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/skills.md)
- [战术牌](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/tactics.md)
- [单位](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/units.md)
- [敌人能力](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/enemy-abilities.md)
- [地图地点](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/reference/sites.md)

## 原项目文档结构

```
docs/
├── design/                   # Design notes and effect specs
├── plans/                    # Proposed approaches and explorations
├── reference/                # Card text references and data sources
├── rules/                    # Rulebook and rules references
├── tickets/                  # Implementation tickets and tasks
├── rendering-architecture-analysis.md
└── README.md
```

工作进度可在[上游 GitHub 项目看板](https://github.com/users/eshaffer321/projects/1)查阅。
