> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.coderabbit/instructions/test-integrity.md)

```yaml
id: test-integrity name: Test Integrity (Real vs. Theater) paths:
  - "packages/engine-rs/**/tests/**"
  - "packages/client/__tests__/**"
  - "packages/shared/__tests__/**"
  - "packages/python-sdk/tests/**"
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.spec.ts"
  - "**/*.spec.tsx"
```
对真实行为核查的审计测试，而不是覆盖：

1. **无试验剧院**
   - 旗舰测试严重嘲弄正在测试的系统，坚持内部执行细节而不是可观察到的行为，或者是同义的(如果核心逻辑破裂，仍然会通过).

2. **隔离和隔离力量**
   - 标志固定装置，在测试中，先行警卫遮掩验证或失败路径.
   - 旗子弱的断言(例如，检查non-empty/truthy,或只检查何时应坚持具体状态过渡或变化无常).

3. **关键路径的覆盖面**
   - 在PR中，缺少行为测试来行使实际的失败模式的标志新批判逻辑，状态过渡，或错误修正.

4. **无魔法弦**
   - 在 Rust 测试中执行导出或本地 ID 常数而不是原始的字符串字元.
