> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.coderabbit/pre-merge-checks/anti-slop-architecture.md)

```yaml
id: anti-slop-architecture name: Anti-Slop Architecture & Drift mode: error paths:
  - "**/*.rs"
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.py"
exclude:
  - "**/dist/**"
  - "**/node_modules/**"
  - "**/target/**"
  - "**/.venv/**"
```
整体评价PR 当地可行的变化，这些变化会降低全球代码库的一致性或增加不必要的复杂性。

如果失败PR:
1. 引入一个重复的帮助器或不同的模式，用于处理存储器中其它地方已经解决的问题(输入新的PR路径和现有的repo对应器)。
2. 添加空心抽象：单执行traits/interfaces,通过包装层或没有真正间接需要的工厂，或防御性锅炉板，用于被类型系统或上游无变体阻止的状态.
3. 留下死代码，孤文件，或者从一个重构物中留下一半的图案.

如果抽象获得保留， 并且更改符合现有的寄存器模式， 则通过 。

格式化、样式偏好或推测性建议都不得失败。对于任何失败，请引用精确的参考文献`file:line`,说明具体的失败模式或维护成本，并描述最小的清洁修复。

严格对照当前PR diff 和寄存器状态进行评估。 在无法提供先前的评估细节或不存在具体的当前状态`file:line` 违反时， 绝不保留先前的FAIL 。
