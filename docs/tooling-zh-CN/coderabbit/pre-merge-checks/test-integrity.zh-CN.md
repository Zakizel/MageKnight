> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.coderabbit/pre-merge-checks/test-integrity.md)

```yaml
id: test-integrity name: Test Integrity (No Test Theater) mode: error paths:
  - "**/*.rs"
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.py"
  - "packages/python-sdk/src/**/*.json"
exclude:
  - "**/dist/**"
  - "**/node_modules/**"
  - "**/target/**"
  - "**/.venv/**"
```
本PR中增加了或修改了检查测试，同时修改了生产代码，以验证真实的行为覆盖，而不是覆盖补丁.

如果失败 :
1. 生产行为改变或bug修正缺乏一个行为测试，如果核心改变被恢复或破坏，则会失败.
2. 添加或修改的测试是测试剧场：重复断言，严重嘲弄的绕过测试中的逻辑的内部，或者更早的守卫遮掩目标验证的固定装置.

如果测试可以清真地验证可观测行为，或者如果PR严格来说是非行为(docs,config,格式化，或者一个已经包含在现有行为测试中的重构),则通过.

对于任何失败，请引用准确的`file:line`参考，并指明具体未经测试的无变数或蒙蔽路径.

严格对照当前PR diff 和寄存器状态进行评估。 在无法提供先前的评估细节或不存在具体的当前状态`file:line` 违反时， 绝不保留先前的FAIL 。
