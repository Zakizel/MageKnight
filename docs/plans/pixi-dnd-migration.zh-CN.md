> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/plans/pixi-dnd-migration.md)

<a id="plan-pixijs-drag-and-drop-for-combat-damage-assignment"></a>

# 计划：PixiJS 为战斗损害分配拖船

<a id="problem"></a>

## 问题

HTML 拖放池(使用`@dnd-kit`)在战斗中因HTML元素和PixiJS帆布之间的z-index堆叠上下文问题而看不见，这是**个基本浏览器限制** —HTML,帆布存在于单独的堆叠层中，没有CSS可以可靠地覆盖所有browsers/scenarios.帆布上HTML

<a id="decision-move-to-pixijs"></a>

## 决定：移至PixiJS

与其继续战斗 CSS 堆叠上下文，不如在 PixiJS 中本土地执行拖放。 这与所有战斗视觉已经PixiJS — — 基于(背景、敌人标志、相位铁路、手卡)的现有架构相一致。

**养恤金：**
- 单一坐标系统和事件模式
- 统一z指数等级(已经定义于`pixiLayers.ts`).
- GPU - 拖曳时加速视觉效果
- 消除HTML/扫描层复杂度

**权衡：**
- 内置键盘的可访问性损失(记录为已知限制)
- 自定义执行而不是战斗测试库
- 需要重新实施电源线视觉效果

---

<a id="architecture-overview"></a>

## 结构概览

<a id="state-management"></a>

### 州管理层

创建一个新的 React 上下文， 在 PixiJS 组件之间共享拖动状态 :

```typescript
// New file: contexts/CombatDragContext.tsx

interface DragState {
  isDragging: boolean;
  activeChip: ChipData | null;
  startPosition: { x: number; y: number } | null;
  currentPosition: { x: number; y: number } | null;
  hoveredEnemyId: string | null;
}

interface CombatDragContextValue {
  dragState: DragState;
  startDrag: (chip: ChipData, position: { x: number; y: number }) => void;
  updateDrag: (position: { x: number; y: number }) => void;
  setHoveredEnemy: (instanceId: string | null) => void;
  endDrag: () => { chip: ChipData; enemyId: string } | null;
  cancelDrag: () => void;
}
```

这一背景表现为：
- `PixiAttackPool` / `PixiBlockPool` — 启动拖曳，渲染芯片
- `PixiEnemyTokens` — 探测悬浮， 显示亮度， 报告界限
- `PixiPowerLine` — 拖动时渲染连接线

<a id="enemy-position-registry"></a>

### 敌方职位登记册

敌人的标志必须暴露其命中测试的界限。 加到上下文中 :

```typescript
interface EnemyBounds {
  instanceId: string;
  bounds: { x: number; y: number; radius: number };
}

// In context:
enemyBounds: Map<string, EnemyBounds>;
registerEnemyBounds: (instanceId: string, bounds: EnemyBounds) => void;
unregisterEnemyBounds: (instanceId: string) => void;
```

`PixiEnemyTokens` 登记册中mount/update. 池组件的点击测试。

---

<a id="phase-1-create-combatdragcontext"></a>

## 第一阶段：创建CombatDragContext

**文件：** `packages/client/src/contexts/CombatDragContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback, useRef } from "react";
import type { ReactNode } from "react";
import type { AttackType, AttackElement } from "@mage-knight/shared";

// Types
export interface DamageChipData {
  id: string;
  attackType: AttackType;
  element: AttackElement;
  amount: number;
  poolType: "attack";
}

export interface BlockChipData {
  id: string;
  element: AttackElement;
  amount: number;
  poolType: "block";
}

export type ChipData = DamageChipData | BlockChipData;

interface Position {
  x: number;
  y: number;
}

interface EnemyBounds {
  instanceId: string;
  x: number;
  y: number;
  radius: number;
}

interface DragState {
  isDragging: boolean;
  activeChip: ChipData | null;
  startPosition: Position | null;
  currentPosition: Position | null;
  hoveredEnemyId: string | null;
}

interface CombatDragContextValue {
  dragState: DragState;
  startDrag: (chip: ChipData, position: Position) => void;
  updateDrag: (position: Position) => void;
  endDrag: () => { chip: ChipData; enemyId: string } | null;
  cancelDrag: () => void;
  registerEnemyBounds: (bounds: EnemyBounds) => void;
  unregisterEnemyBounds: (instanceId: string) => void;
  getHoveredEnemy: (position: Position) => string | null;
}

// Implementation in context provider...
```

**主要执行细节：**
- `getHoveredEnemy()` 进行命中试验：`distance(pos, enemy) < enemy.radius`
- `updateDrag()` 电话`getHoveredEnemy()` 和更新`hoveredEnemyId`
- `endDrag()` 如果有效投放， 返回芯片+enemyId, 如果取消， 则无效

---

<a id="phase-2-create-pixiattackpool-component"></a>

## 第2阶段：创建PixiAttackPool部分

**文件：** `packages/client/src/components/Combat/PixiAttackPool.tsx`

<a id="texture-loading"></a>

### 纹理加载

挂载时预装元素图标( 遵循 `PixiEnemyTokens` 模式 ):

```typescript
const ELEMENT_ICONS: Record<AttackElement, string> = {
  physical: "/assets/icons/attack.png",
  fire: "/assets/icons/fire_attack.png",
  ice: "/assets/icons/ice_attack.png",
  coldFire: "/assets/icons/cold_fire_attack.png",
};

useEffect(() => {
  const loadTextures = async () => {
    const urls = Object.values(ELEMENT_ICONS);
    await Promise.all(urls.map(url => Assets.load(url).catch(() => {})));
    setTexturesLoaded(true);
  };
  loadTextures();
}, []);
```

<a id="chip-rendering"></a>

### 芯片渲染

每个芯片都是一个容器，有：
- 背景 `Graphics` (圆形矩形，元素色)
- `Sprite` 元素图标
- `Text` 数量和攻击类型标签

```typescript
const createChip = (chip: DamageChipData): Container => {
  const container = new Container();
  container.eventMode = "static";
  container.cursor = "grab";

  // Background pill
  const bg = new Graphics();
  bg.roundRect(0, 0, CHIP_WIDTH, CHIP_HEIGHT, 8);
  bg.fill({ color: getElementColor(chip.element), alpha: 0.9 });
  bg.stroke({ color: 0x5c4a3a, width: 2 });
  container.addChild(bg);

  // Element icon sprite
  const texture = Assets.get(ELEMENT_ICONS[chip.element]) ?? Texture.EMPTY;
  const icon = new Sprite(texture);
  icon.width = 24;
  icon.height = 24;
  icon.anchor.set(0.5);
  icon.position.set(20, CHIP_HEIGHT / 2);
  container.addChild(icon);

  // Amount text
  const amountText = new Text({
    text: String(chip.amount),
    style: { fontSize: 18, fontWeight: "bold", fill: 0xf0e6d2 }
  });
  amountText.anchor.set(0.5);
  amountText.position.set(CHIP_WIDTH - 30, CHIP_HEIGHT / 2);
  container.addChild(amountText);

  // Type label (R/S/M)
  const typeText = new Text({
    text: TYPE_LABELS[chip.attackType],
    style: { fontSize: 12, fill: 0xb0a090 }
  });
  typeText.anchor.set(0.5);
  typeText.position.set(CHIP_WIDTH - 12, CHIP_HEIGHT / 2);
  container.addChild(typeText);

  return container;
};
```

<a id="drag-behavior"></a>

### 拖动行为

```typescript
const DRAG_THRESHOLD = 8; // pixels before drag starts

chip.on("pointerdown", (event: FederatedPointerEvent) => {
  // Capture pointer for smooth dragging
  event.target.setPointerCapture?.(event.pointerId);

  dragStartRef.current = {
    pointerId: event.pointerId,
    startX: event.globalX,
    startY: event.globalY,
    chipData: chip.data,
    hasDragStarted: false,
  };
});

// Global pointermove on stage
app.stage.on("pointermove", (event: FederatedPointerEvent) => {
  const dragStart = dragStartRef.current;
  if (!dragStart) return;

  const dx = event.globalX - dragStart.startX;
  const dy = event.globalY - dragStart.startY;
  const distance = Math.sqrt(dx * dx + dy * dy);

  // Check threshold
  if (!dragStart.hasDragStarted && distance >= DRAG_THRESHOLD) {
    dragStart.hasDragStarted = true;
    startDrag(dragStart.chipData, { x: dragStart.startX, y: dragStart.startY });
  }

  if (dragStart.hasDragStarted) {
    updateDrag({ x: event.globalX, y: event.globalY });
    updateDragPreview(event.globalX, event.globalY);
  }
});

// Global pointerup
app.stage.on("pointerup", (event: FederatedPointerEvent) => {
  const dragStart = dragStartRef.current;
  if (!dragStart) return;

  event.target.releasePointerCapture?.(event.pointerId);

  if (dragStart.hasDragStarted) {
    const result = endDrag();
    if (result) {
      onAssignDamage(result.chip, result.enemyId);
    }
  }

  dragStartRef.current = null;
  clearDragPreview();
});
```

<a id="escape-key-cancellation"></a>

### 退出密钥取消

```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && dragState.isDragging) {
      e.preventDefault();
      cancelDrag();
      clearDragPreview();
    }
  };
  window.addEventListener("keydown", handleKeyDown);
  return () => window.removeEventListener("keydown", handleKeyDown);
}, [dragState.isDragging, cancelDrag]);
```

<a id="visual-feedback-during-drag"></a>

### 拖曳过程中的视觉反馈

- **原芯片：** `alpha = 0.4`, `scale = 0.95`
- **拖曳预览：** 光标后分离容器，`scale = 1.2`,略降阴影
- **连接线：** 由`PixiPowerLine`个组件(第4阶段)编成

---

<a id="phase-3-create-pixiblockpool-component"></a>

## 第3阶段：创建PixiBlockPool个构成部分

**文件：** `packages/client/src/components/Combat/PixiBlockPool.tsx`

与`PixiAttackPool`相同，但有差异：
- 没有攻击类型标签(块没有ranged/siege/melee).
- Verdigris/teal 配色方案 (`0x2e6b5a`)
- 盾牌图标而不是攻击图标
- 仅在块状阶段可见

```typescript
const BLOCK_ICONS: Record<AttackElement, string> = {
  physical: "/assets/icons/block.png",
  fire: "/assets/icons/fire_block.png",
  ice: "/assets/icons/ice_block.png",
  coldFire: "/assets/icons/cold_fire_block.png",
};
```

---

<a id="phase-4-create-pixipowerline-component"></a>

## 第4阶段：建立PixiPowerLine个构成部分

**文件：** `packages/client/src/components/Combat/PixiPowerLine.tsx`

使用PixiJS图形重新执行HTML版本的动画动力线.

```typescript
interface PixiPowerLineProps {
  // Consumes drag state from context
}

export function PixiPowerLine() {
  const { dragState } = useCombatDrag();
  const { app, overlayLayer } = usePixiApp();

  // Only render when dragging
  if (!dragState.isDragging || !dragState.startPosition || !dragState.currentPosition) {
    return null;
  }

  // Render in useEffect
  useEffect(() => {
    const container = new Container();
    container.zIndex = PIXI_Z_INDEX.DRAG_PREVIEW;
    overlayLayer.addChild(container);

    const { startPosition, currentPosition, activeChip } = dragState;
    const color = getElementColor(activeChip?.element ?? "physical");

    // Main line
    const line = new Graphics();
    line.moveTo(startPosition.x, startPosition.y);
    line.lineTo(currentPosition.x, currentPosition.y);
    line.stroke({ color, width: 3, alpha: 0.8 });
    container.addChild(line);

    // Glow line (behind, blurred)
    const glow = new Graphics();
    glow.moveTo(startPosition.x, startPosition.y);
    glow.lineTo(currentPosition.x, currentPosition.y);
    glow.stroke({ color, width: 8, alpha: 0.4 });
    glow.filters = [new BlurFilter({ strength: 8 })];
    container.addChildAt(glow, 0);

    // Animated particles along line (using ticker)
    const particles: Graphics[] = [];
    const particleCount = 3;
    for (let i = 0; i < particleCount; i++) {
      const particle = new Graphics();
      particle.circle(0, 0, 4 - i);
      particle.fill({ color: i === 1 ? 0xffffff : color });
      container.addChild(particle);
      particles.push(particle);
    }

    // Animate particles
    let elapsed = 0;
    const animate = (delta: number) => {
      elapsed += delta * (1 / 60); // Normalize to seconds
      particles.forEach((p, i) => {
        const t = ((elapsed * 2 + i * 0.15) % 1); // 0.5s cycle
        p.x = startPosition.x + (currentPosition.x - startPosition.x) * t;
        p.y = startPosition.y + (currentPosition.y - startPosition.y) * t;
      });
    };
    app.ticker.add(animate);

    // Pulsing origin point
    const origin = new Graphics();
    origin.circle(startPosition.x, startPosition.y, 6);
    origin.fill({ color, alpha: 0.6 });
    container.addChild(origin);

    // Pulse animation on origin
    let pulseElapsed = 0;
    const pulseAnimate = (delta: number) => {
      pulseElapsed += delta * (1 / 60);
      const scale = 1 + 0.3 * Math.sin(pulseElapsed * 8);
      origin.scale.set(scale);
      origin.alpha = 0.6 - 0.3 * Math.sin(pulseElapsed * 8);
    };
    app.ticker.add(pulseAnimate);

    return () => {
      app.ticker.remove(animate);
      app.ticker.remove(pulseAnimate);
      container.destroy({ children: true });
    };
  }, [dragState, app, overlayLayer]);

  return null;
}
```

---

<a id="phase-5-update-pixienemytokens-for-drop-targets"></a>

## 第5阶段：更新PixiEnemyTokens 投放目标

**文件：** `packages/client/src/components/Combat/PixiEnemyTokens.tsx`

<a id="register-bounds"></a>

### 登记册边界

在现有组件中添加：

```typescript
const { registerEnemyBounds, unregisterEnemyBounds, dragState } = useCombatDrag();

// In the enemy creation loop, after positioning:
registerEnemyBounds({
  instanceId: enemy.instanceId,
  x: pos.x,
  y: pos.y,
  radius: tokenSize / 2,
});

// In cleanup:
return () => {
  enemies.forEach(e => unregisterEnemyBounds(e.enemy.instanceId));
  // ... existing cleanup
};
```

<a id="highlight-on-hover"></a>

### 高亮显示 Hover

```typescript
// Add hover highlight effect
useEffect(() => {
  if (!dragState.isDragging) return;

  enemies.forEach(({ enemy }) => {
    const container = tokenContainersRef.current.get(enemy.instanceId);
    if (!container) return;

    const isHovered = dragState.hoveredEnemyId === enemy.instanceId;
    const highlight = container.getChildByLabel("drop-highlight");

    if (isHovered && !highlight) {
      // Add highlight ring
      const ring = new Graphics();
      ring.label = "drop-highlight";
      ring.circle(0, 0, tokenSize / 2 + 12);
      ring.stroke({ color: 0xffd700, width: 4, alpha: 0.8 });
      ring.zIndex = -2;
      container.addChildAt(ring, 0);

      // Scale up slightly
      animManager.animate(`drop-hover-${enemy.instanceId}`, container, {
        endScale: 1.1,
        duration: 100,
        easing: Easing.easeOutQuad,
      });
    } else if (!isHovered && highlight) {
      // Remove highlight
      container.removeChild(highlight);
      highlight.destroy();

      animManager.animate(`drop-hover-${enemy.instanceId}`, container, {
        endScale: 1,
        duration: 100,
        easing: Easing.easeOutQuad,
      });
    }
  });
}, [dragState.hoveredEnemyId, dragState.isDragging, enemies]);
```

<a id="damage-preview-on-hover"></a>

### Hover 上的损坏预览

徘徊时显示计算出的损坏( 重用已有的计算逻辑 ) :

```typescript
if (isHovered && !enemy.isDefeated) {
  // Calculate effective damage
  const effectiveDamage = calculateEffectiveDamage(
    dragState.activeChip,
    enemy
  );

  // Show damage preview text
  const preview = new Text({
    text: `-${effectiveDamage}`,
    style: { fontSize: 24, fontWeight: "bold", fill: 0xff4444 }
  });
  preview.label = "damage-preview";
  preview.anchor.set(0.5);
  preview.position.set(0, -tokenSize / 2 - 20);
  container.addChild(preview);
}
```

---

<a id="phase-6-update-pixilayersts"></a>

## 第6阶段：更新pixiLayers.ts

**文件：** `packages/client/src/utils/pixiLayers.ts`

添加新的 Z 索引常数 :

```typescript
export const PIXI_Z_INDEX = {
  // Background layers
  COMBAT_BACKGROUND: -100,

  // Combat UI (10-99)
  ENEMY_TOKENS: 5,
  PHASE_RAIL: 10,
  SCREEN_EFFECTS: 50,
  TACTIC_CAROUSEL: 60,

  // Interactive layers (100-499)
  HAND: 100,
  ATTACK_POOL: 120,    // NEW - Above hand
  BLOCK_POOL: 120,     // NEW - Above hand

  // Menus and overlays (500-999)
  CONTEXT_MENU: 500,

  // Modal overlays (1000+)
  PIE_MENU: 1000,
  HAND_ACTIVE: 1100,
  DRAG_PREVIEW: 1200,  // NEW - Above everything during drag
  POWER_LINE: 1150,    // NEW - Below drag preview, above active card
} as const;
```

---

<a id="phase-7-integration"></a>

## 第7阶段：一体化

**文件：** `packages/client/src/components/Combat/CombatOverlay.tsx`

<a id="remove-html-components"></a>

### 删除 HTML 组件

```diff
- import { CombatDnDProvider } from "./DnDContext";
- import { AttackPool } from "./AttackPool/AttackPool";
- import { BlockPool } from "./BlockPool/BlockPool";
+ import { CombatDragProvider } from "../../contexts/CombatDragContext";
+ import { PixiAttackPool } from "./PixiAttackPool";
+ import { PixiBlockPool } from "./PixiBlockPool";
+ import { PixiPowerLine } from "./PixiPowerLine";
```

<a id="update-jsx-structure"></a>

### 更新JSX 结构

```tsx
export function CombatOverlay({ ... }) {
  return (
    <CombatDragProvider onAssignDamage={handleAssignDamage}>
      {/* PixiJS components render to overlay layer, no DOM elements */}
      <PixiAttackPool
        attacks={attackPool}
        visible={phase === "attack"}
      />
      <PixiBlockPool
        blocks={blockPool}
        visible={phase === "block"}
      />
      <PixiPowerLine />

      {/* Enemy tokens already PixiJS */}
      <PixiEnemyTokens enemies={enemyData} onEnemyClick={handleEnemyClick} />

      {/* Keep HTML for detail panels, modals */}
      {selectedEnemy && <EnemyDetailPanel enemy={selectedEnemy} />}
    </CombatDragProvider>
  );
}
```

---

<a id="phase-8-cleanup"></a>

## 第8阶段：清理

<a id="files-to-delete"></a>

### 要删除的文件

```
packages/client/src/components/Combat/DnDContext.tsx
packages/client/src/components/Combat/AttackPool/AttackPool.tsx
packages/client/src/components/Combat/AttackPool/AttackPool.css
packages/client/src/components/Combat/AttackPool/DamageChip.tsx
packages/client/src/components/Combat/BlockPool/BlockPool.tsx
packages/client/src/components/Combat/BlockPool/BlockPool.css
packages/client/src/components/Combat/BlockPool/BlockChip.tsx
```

<a id="other-cleanup"></a>

### 其他清理

- 如果在其他地方不再使用，则从`package.json`中删除`@dnd-kit/core`
- 从`App.tsx` 中删除调试重叠(在调查期间添加)
- 更新引用旧组件的导入

---

<a id="file-summary"></a>

## 文件摘要

| 文件 | 变动 |
|------|--------|
| `contexts/CombatDragContext.tsx` | ** NEW ** - 共享拖曳状态和敌方边界登记册 |
| `components/Combat/PixiAttackPool.tsx` | ** NEW ** - 可拖动的攻击芯片 |
| `components/Combat/PixiBlockPool.tsx` | ** NEW ** - 可拖动块芯片 |
| `components/Combat/PixiPowerLine.tsx` | ** NEW ** - 拖动时的动画连接线 |
| `components/Combat/PixiEnemyTokens.tsx` | 添加边框注册、 降下突出显示、 损坏预览 |
| `components/Combat/CombatOverlay.tsx` | 删除 HTML 集合，整合 PixiJS 集合 |
| `utils/pixiLayers.ts` | 增加ATTACK_POOL、BLOCK_POOL、DRAG_PREVIEW、POWER_LINEz指数 |
| `App.tsx` | 删除调试覆盖 |
| `components/Combat/DnDContext.tsx` | **DELETE** |
| `components/Combat/AttackPool/*` | **DELETE** |
| `components/Combat/BlockPool/*` | **DELETE** |

---

<a id="known-limitations"></a>

## 已知的限制

<a id="accessibility"></a>

### 无障碍

这一实施**不包括基于键盘的损坏分配**,先前的`@dnd-kit`实施`KeyboardSensor`用于Tab/Enter导航。

**未来可能的增强：** 在下列情况下添加键盘模式：
- 通过敌人的标签循环
- 输入指定选中敌人的所有匹配损坏
- 数字键选择特定的芯片类型

这被跟踪作为单独的增强，而不是阻挡初始迁移.

<a id="touch-devices"></a>

### 触摸设备

指针事件处理触摸，但没有特定的移动优化：
- 触摸时没有徘徊预览( 无徘徊状态)
- 手指可能需要更大的命中目标
- 装运前对实际设备的测试

---

<a id="verification-checklist"></a>

## 核查核对清单

1. **基本拖动流量：**
   - [ ] 进入一个有敌人的战场
   - [ ] 玩牌积累攻击
   - [ ] 校验手牌上方的攻击池芯片
   - [ ] 拖动一个芯片- 验证它跟随光标
   - [ ] 校验电源线从源到光标
   - [ ] 投放敌人——核查已执行的行动
   - [ ] 在敌人身上拖放 NOT —— 清空验证取消

2. **视觉反馈：**
   - [ ] 敌人在拖过时突出显示(金戒指)
   - [ ] 敌人在悬浮时稍稍上升
   - [ ] 在徘徊的敌人上显示损害预览
   - [ ] 拖动时原始芯片暗化
   - [ ] 在更大的尺度上拖曳在光标之后的预览

3. **边缘案件：**
   - [ ] 拖曳时按“逃逸”键——取消
   - [ ] 拖动外部窗口并释放—— 清除取消
   - [ ] 池子里的多个芯片——全部可拖动
   - [ ] 失败的敌人不会突出为投弹目标

4. **区块阶段：**
   - [ ] 块芯片在块状阶段出现
   - [ ] 块芯片有纹理颜色方案
   - [ ] 块分配工作正确

5. **建立核查：**
   ```bash
   pnpm build && pnpm lint && pnpm test
   ```

---

<a id="references"></a>

## 参考资料

- [PixiJS 拖动示例](https://pixijs.com/7.x/examples/events/dragging)
- [PixiJS 指针事件](https://pixijs.com/guides/components/interaction)
- 现有模式：`PixiPieMenu.tsx`、`PixiEnemyTokens.tsx`、`PixiPhaseRail.tsx`
- 以前的执行情况：`DnDContext.tsx`、`DamageChip.tsx`
