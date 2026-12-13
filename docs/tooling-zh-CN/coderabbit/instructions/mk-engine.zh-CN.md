> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.coderabbit/instructions/mk-engine.md)

```yaml
id: mk-engine name: Engine Core Invariants paths:
  - "packages/engine-rs/crates/mk-engine/src/**"
```
注重核心`mk-engine` 变量：

- 合法行动生成与行动执行之间的数量-vs-执行均等.
- 定律 `BTreeMap` 迭代顺序(从不依赖`HashMap` 迭代).
- 明确`RngState` 线程在所有随机。
- 在变异`GameState`或`UndoStack`之前，对交易进行全部验证.
- 对于范围重构PRs,尊重现有规则书和甲板行为，以现有测试为支撑，而不是标注在PR范围外的原有行为.
