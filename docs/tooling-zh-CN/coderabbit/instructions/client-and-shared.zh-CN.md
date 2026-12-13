> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.coderabbit/instructions/client-and-shared.md)

```yaml
id: client-and-shared name: Client & Shared TypeScript paths:
  - "packages/client/src/**"
  - "packages/shared/src/**"
```
注重客户端和共享TypeScript完整性：

- RustWebSocket 协议合同对等和状态同步跨越`packages/shared`和`packages/client`.
- Pixi and React 生命周期清理(听众，纹理，订阅，动画循环).
- 平庸 TypeScript:旗子不必要 `any`,不安全的铸件，用于静态保证型号的冗余跑时警卫，以及空心包装 hooks/components.
- 对于重新使用现有共享覆盖或UI shell的标定特性或选择-线程PRs,除非PR引入新的回归或明确改变无障碍行为，否则不标出先前存在的覆盖全覆盖模式ARIA或焦点管理漏洞。
- 无魔法字符串规则的范围适用于包含运行时合同(domain/wire 实体IDs,协议类型，或标签在多个生产呼叫站点中向上浏览的字符串；不标注内线UI - 仅标注诸如Pixi `Container.label` debug/test names, CSS 类，或 `data-testid` 属性等标签.
- 将格式化和静态检查留给`oxlint`和`tsc`。
