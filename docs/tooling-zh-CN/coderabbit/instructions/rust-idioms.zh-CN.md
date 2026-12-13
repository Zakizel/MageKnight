> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.coderabbit/instructions/rust-idioms.md)

```yaml
id: rust-idioms name: Rust Idiomatic Fit & Inline Tests paths:
  - "packages/engine-rs/**/*.rs"
```
请检查access-date=中的日期值 (帮助) Rust diomical fit, 所有权清晰度， 以及内置测试完整性 :

1. **与语言相适应的平滑画**
   - 旗子对抗类型系统或借验器：格致`.clone()`,在存在品牌IDs,enums,或输出常数(无魔法字符串政策),`HashMap` 其中定型`BTreeMap`迭代关系重大，或缠绕状态所有权.
   - 标志字面翻译自 TypeScript / OOP 模式，标准字 Rust idioms(enums, `Option` / `Result` 梳理器， 迭代器， 明度借阅器) 更清洁.

2. **内在`#[cfg(test)]` 廉正**
   - 对源文件中的`#[cfg(test)]`个模块进行严格的测试整合审查：旗齿学断言(如果核心逻辑破裂的话，将保持绿色),测试与私人执行细节结合而不是可观察到的行为，以及早期的守卫在测试中遮掩验证或分支的固定装置.
