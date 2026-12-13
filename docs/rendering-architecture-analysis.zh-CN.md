> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/rendering-architecture-analysis.md)

<a id="rendering-architecture-analysis-for-pixijs-migration"></a>

# PixiJS 迁移的建筑分析

<a id="1-rendering-architecture-whats-in-the-dom"></a>

## 1. 渲染建筑： DOM 中的内容

<a id="hex-gridtiles"></a>

### 十六进制 Grid/Tiles
- **技术**: SVG (`<svg>` 元件加上`viewBox` )
- **地点**: `packages/client/src/components/GameBoard/HexGrid.tsx`
- **结构**:
  - 单 `<svg>` 具有动态 `viewBox` 的元素，可调整为可见六进制
  - 瓷砖艺术： `<image>` 位于瓷砖中心坐标处的元素
  - Hex 覆盖： `<polygon>` 重击框和运动亮点的元素
  - 路径预览： `<polyline>` 移动路径可视化的元素
  - 英雄代号： `<circle>` 或 `<image>` 玩家位置
  - 敌方令牌： `<image>` 带有圆形剪辑路径的元素
  - 幽灵螺旋： `<polygon>` + `<text>` 用于探索选项

**样本 DOM 结构** (出自HexGrid.tsx1525-1666):
```html
<svg viewBox="minX minY width height" className="hex-grid">
  <defs>
    <radialGradient id="bloomGradient">...</radialGradient>
  </defs>

  <!-- Layer 1: Tile images -->
  <g className="tile-image--intro">
    <image href="/assets/tiles/..." x="..." y="..." width="..." height="..." />
  </g>

  <!-- Layer 2: Path lines -->
  <g className="path-line">
    <polyline points="..." stroke="#00FF00" />
  </g>

  <!-- Layer 3: Hex overlays -->
  <g transform="translate(x, y)" onClick={...}>
    <polygon points="..." fill="rgba(0,0,0,0)" stroke="..." />
    <circle r="12" fill="#00AA00"><text>3</text></circle>
    <!-- Enemy tokens -->
    <g clipPath="url(#enemy-clip-...)">
      <image href="/assets/enemies/..." />
    </g>
  </g>

  <!-- Layer 4: Ghost hexes -->
  <g transform="translate(x, y)" onClick={...}>
    <polygon points="..." strokeDasharray="8,4" />
    <text>?</text>
  </g>

  <!-- Layer 5: Hero token -->
  <g className="hero-token">
    <circle cx="..." cy="..." r="..." fill="#FF4444" />
  </g>
</svg>
```

<a id="unit-tokensmeeples"></a>

### 单位 Tokens/Meeples
- **技术**: CSS 宝石(背景-图像定位)
- **地点**: `packages/client/src/components/Hand/FloatingUnitCarousel.tsx`
- **结构**: `<div>` 元素CSS 地图集中的背景图像图示
- **渲染**:从`cardAtlas.ts`开始使用`getUnitSpriteStyle()`来计算背景位置

<a id="cards-in-hand"></a>

### 手持卡牌
- **技术**: CSS 灵石(背景-图像定位)+CSS 变换
- **地点**: `packages/client/src/components/Hand/FloatingHand.tsx`
- **结构**:
  - 集装箱： `<div className="floating-hand">`
  - 卡牌： `<div className="floating-card-wrapper">` 带有绝对定位
  - 卡牌视觉： `<div className="floating-card">` 有图示背景
- **布局**:采用CSS变型的扇形布局(translateX,translateY,旋转).

**样本 DOM 结构**:
```html
<div className="floating-hand floating-hand--ready">
  <div className="floating-hand__cards">
    <div className="floating-card-wrapper" style="transform: translateX(...) translateY(...) rotate(...)">
      <div className="floating-card floating-card--playable"
           style="background-image: url(...); background-position: ...; width: ...; height: ...">
      </div>
    </div>
    <!-- More cards... -->
  </div>
</div>
```

<a id="unit-offer-cards"></a>

### 单位提供卡
- **技术**: CSS 宝石(与手牌相同).
- **地点**: `packages/client/src/components/OfferView/OfferCard.tsx`
- **结构**:与手牌相似，但布局grid/carousel

<a id="combat-ui-elements"></a>

### 战斗UI
- **技术**:React 部件，定位CSS
- **地点**: `packages/client/src/components/Combat/CombatOverlay.tsx`
- **结构**:
  - 固定重叠：`<div className="combat-scene">`(位置：固定，z-index:200)
  - 敌方卡： `<div className="combat-scene__enemies">` 带有`<EnemyCard>` 组件
  - 阶段铁路： `<VerticalPhaseRail>` 部件
  - 资料来源：`<ManaSourceOverlay>` 组件
  - 效果： `<div className="combat-scene__effect">` 屏幕闪存

**样本 DOM 结构**:
```html
<div className="combat-scene" data-testid="combat-overlay">
  <div className="combat-scene__effect combat-scene__effect--damage"></div>
  <div className="combat-scene__backdrop">
    <img src="/assets/sites/mage_tower.png" />
  </div>
  <div className="combat-scene__layout">
    <div className="combat-scene__phase-rail">...</div>
    <div className="combat-scene__battlefield">
      <div className="combat-scene__enemies">
        <EnemyCard enemy={...} />
      </div>
    </div>
  </div>
</div>
```

<a id="other-game-pieces"></a>

### 其他游戏片段
- **Mana Source**: React 组件配有`<img>` 骰子标记 (`ManaSourceOverlay.tsx`).
- **顶杠**: React 组件为标准HTML (`TopBar.tsx`).
- **转动行动**:React 部分(`TurnActions.tsx`)
- **工具提示**:React 组件绝对定位(`HexTooltip.tsx`).
- **上下文菜单**:React 组件绝对定位(`HexContextMenu.tsx`).

<a id="2-interactivity-clickable-elements"></a>

## 2. 互动：可点击要素

<a id="tiles-hexes"></a>

### 斜线( 赫克斯)
- **目的**:移动、勘探、场地互动
- **事件处理**: React `onClick` 处理器在 SVG `<g>` 要素上
- **地点**: `HexGrid.tsx:1387-1431` (`handleHexClick`).
- **地物**:
  - 移动路径调查(A* 算法)
  - 移动费用显示
  - 徘徊时的路径预览
  - 点击时站点上下文菜单

<a id="cards"></a>

### 卡牌
- **目的**:玩牌，选择动作
- **事件处理**: React `onClick` 在卡牌包装器上
- **地点**: `FloatingHand.tsx:122-127`, `PlayerHand.tsx:298-317`
- **地物**:
  - 点击打开动作菜单 (`CardActionMenu`)
  - (升降、发光)
  - 可播放状态指示( 颜色编码的光)
  - 拖曳当前未执行( 只单击)

<a id="units"></a>

### 单位
- **目的**:以旋转木马显示单位，选择(未来)
- **事件处理**:目前只显示，没有点击处理器
- **地点**: `FloatingUnitCarousel.tsx`

<a id="other-interactive-elements"></a>

### 其他互动要素
- **Ghost Hexes**: 点击探索 (`HexGrid.tsx:1433-1449`).
- **战斗敌卡**:点击指定block/damage/attack (`CombatOverlay.tsx:237-252`).
- **Mana Dice**: 点击使用(通过`ManaSourceOverlay`)
- **背景菜单**:单击可选择站点动作

<a id="3-event-handling"></a>

## 3. 事件处理

<a id="current-approach"></a>

### B. 现行办法
- **React 事件处理器**:所有交互使用React的合成事件系统
  - `onClick` 用于单击
  - `onMouseEnter` / `onMouseLeave` 用于盘旋
  - `onMouseMove` 工具提示定位
- **不拖放**:卡牌只点击，不拖放执行
- **SVG事件**:SVG元素使用React事件处理器(如`<g>`上`onClick`).

<a id="examples"></a>

### 实例
```typescript
// Hex click (HexGrid.tsx:1387)
const handleHexClick = (coord: HexCoord) => {
  // Pathfinding and movement logic
  startPathAnimation(path);
};

// Card click (FloatingHand.tsx:122)
const handleClick = useCallback(() => {
  if (cardRef.current) {
    const rect = cardRef.current.getBoundingClientRect();
    onCardClick({ index: originalIndex, rect });
  }
}, [onCardClick, originalIndex]);
```

<a id="4-animation-current-state"></a>

## 4. 动画现状

<a id="animated-elements"></a>

### 动画元素

<a id="tile-exploration"></a>

#### 瓷砖勘探
- **Tech**: CSS 动画 (`@keyframes tile-reveal`).
- **地点**: `index.css:2098-2128`
- **期限**: 600ms
- **地物**:规模，不透明，模糊，亮度过渡
- **触发器**: 状态变化 (`isRevealing` prop).

<a id="card-draws"></a>

#### 卡牌绘制
- **Tech**: CSS 动画 (`@keyframes tactic-deal`,卡扇动画).
- **地点**: `FloatingHand.tsx`, `TacticCarouselPane.tsx`
- **期限**:错开(0.08+0.18) *
- **地物**:不透明，translateY,比例，rotateX

<a id="combat"></a>

#### 战斗
- **Tech**: CSS 动画+React 状态变化
- **地点**: `CombatOverlay.tsx:117-153`
- **地物**:
  - 敌人罢工动画(倒闭+猛击).
  - 屏幕闪光效果 (damage/block/attack).
  - 时间安排：setTimeout-基于协调

<a id="hero-movement"></a>

#### 英雄运动
- **技术**: React 状态+CSS 过渡
- **地点**: `HexGrid.tsx:919-995` (`AnimatedHeroToken`).
- **地物**:通过多个十六进制的平滑路径动画
- **执行**:国家驱动位置更新`requestAnimationFrame` - 类似行为

<a id="tile-intro-cascade"></a>

#### 砖瓦内科卡牌
- **Tech**: CSS 动画有错位延迟
- **地点**: `index.css:2227-2253`
- **期限**:每瓦600毫秒，交错
- **地物**:规模，translateY,模糊，亮度

<a id="enemy-token-reveal"></a>

#### 敌人Token Reveal
- **Tech**: CSS 动画(3D翻转效果)
- **地点**: `index.css:2194-2219`
- **期限**:500米，错开延误
- **地物**:视角旋转，尺度，translateY

<a id="animation-coordinator"></a>

### 动画协调员
- **地点**: `contexts/AnimationDispatcherContext.tsx`
- **办法**:基于事件调度器(不是React 组件级)
- **事件**:`intro-start`、`tiles-complete`、`enemies-complete`、`tactics-complete`、`intro-complete`
- **Usage**:动画完成后组件会发出事件，其他组件会听
- **例**: `HexGrid.tsx:1001` 使用 `useAnimationDispatcher()` 来发布事件.

<a id="animation-tech-summary"></a>

### 动画技术摘要
- **CSS 动画**:主方法(键框，过渡)
- ** CSS 过渡**: 对于徘徊效应，状态变化
- **React 状态**:驱动动画触发器和时间
- ** setTimeout **:用于协调(战斗效果，延迟)
- **No GSAP/Anime.js**:纯 CSS + React.

<a id="5-layout--positioning"></a>

## 5.布局和定位

<a id="fixed-on-screen"></a>

### 在屏幕上固定
- **手牌**:总是在底部可见(`position: fixed, bottom: 0`).
  - 查看模式： `board` (隐藏), `ready` (部分), `focus` (以)
- **上栏**: 固定在上栏(`TopBar.tsx`).
- **转动动作**:固定 UI 面板
- **Mana Source Overlay**: 右上方固定(`position: absolute` 板容器内固定)
- **战斗重叠**:固定全屏重叠 (`position: fixed, z-index: 200`).

<a id="scrollspans"></a>

### Scrolls/Pans
- **Hex Grid**:目前使用SVG `viewBox` 用于"拓扑"(根据可见的六进制进行重新计算viewBox)
  - 目前没有用户控制 pan/zoom
  - ViewBox 自动调整以包含所有可见的六角星 + 幽灵六角星
  - 地点： `HexGrid.tsx:1377-1385` (viewBox 计算)

<a id="camera-panzoom"></a>

### 相机 Pan/Zoom
- **当前状态**:无相机控制
- **ViewBox 计算**: `HexGrid.tsx:1377-1385`
  ```typescript
  const minX = Math.min(...allPositions.map((p) => p.x)) - HEX_SIZE * 2;
  const maxX = Math.max(...allPositions.map((p) => p.x)) + HEX_SIZE * 2;
  // Similar for Y, then: viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
  ```

<a id="game-board-size"></a>

### 游戏板大小
- **十六进制大小**: `HEX_SIZE = 50` 像素(中间到角)
- **瓦片大小**:~260x250 SVG 单位(覆盖7-赫克花图案)
- **典型可见区域**:取决于勘探的瓦片(动力学)
- **Max 探索区域**:无限制(作为玩家探索的成长)
- **ViewBox**:动态计算，以适应所有可见的六角星+粘贴

<a id="6-code-structure-state-management"></a>

## 6. 守则结构：国家管理

<a id="game-state-location"></a>

### 游戏状态位置
- **服务器状态**: `packages/server/src/index.ts` (`GameServer` 类).
- **客户国**: `packages/client/src/context/GameContext.tsx` (`GameProvider`)
- **国家流动**:
  1. 服务器维护权威`GameState` (`packages/core/src/state/GameState.ts`).
  2. 服务器通过`toClientState()`转换为`ClientGameState` (过滤器敏感数据)
  3. 服务器通过回调对所有连接客户端的广播
  4. 客户端更新React 通过`setState(newState)` 状态
  5. 部件通过`useGame()`钩接入

<a id="state-sync"></a>

### 状态同步
- **方法**:内存服务器(没有网络，过程相同)
- **地点**: `GameContext.tsx:34-64`
- **流量**:
  ```typescript
  server.connect(PLAYER_ID, (newEvents, newState) => {
    setEvents((prev) => [...prev, ...newEvents]);
    setState(newState);
  });
  ```
- **行动**:客户端通过`sendAction()`发送，服务器处理，广播结果

<a id="component-coupling"></a>

### 组合
- **分离**:游戏逻辑和渲染之间的良好分离
- **游戏逻辑**:在 `packages/core/` (引擎，状态，命令)
- **渲染**:生活于`packages/client/src/components/`
- **国道接入**:部件使用钩(`useGame()`,`useMyPlayer()`) 接入状态.
- **行动**:发出行动的部件呼叫`sendAction()`
- **拼接关卡**: Loose - 组件不知道游戏逻辑内部

<a id="state-structure"></a>

### 国家结构
```typescript
// ClientGameState (filtered from GameState)
{
  phase: GamePhase;
  roundPhase: RoundPhase;
  players: ClientPlayer[];
  map: {
    hexes: Record<string, ClientHexState>;
    tiles: TileState[];
  };
  combat: ClientCombatState | null;
  validActions: ValidActions;
  // ... more
}
```

<a id="7-migration-strategy-what-needs-pixijs-vs-react"></a>

## 7. 移徙战略：需要什么PixiJS对React

<a id="migrate-to-pixijs-game-world---needs-camera-control"></a>

### 迁移到PixiJS (Game World - 需要相机控制)
1. **螺旋网** (`HexGrid.tsx`).
   - 整个集装箱 SVG → PixiJS
   - 平板、六轴、路径、标志
   - 相机控制 pan/zoom
   - 英雄运动动画
   - 拼图显示动画
   - 敌方代号动画

2. **英雄托肯** (目前为HexGrid).
   - 动画通过十六进制
   - 立场更新

3. **敌手Tokens on board** (目前为HexGrid).
   - 用剪辑键入图像
   - 映射动画
   - 立场更新

4. **路径预览线**(目前为HexGrid).
   - 动画路径线
   - 箭头指示器

5. **幽灵之神**(目前为HexGrid).
   - 探索选项指标
   - 脉冲动画

<a id="keep-as-react-components-ui-overlays---fixed-position"></a>

### 保持为React 部件 (UI 重叠-固定位置)
1. **手持牌** (`FloatingHand.tsx`).
   - 固定在底部
   - CSS 以图示为基础的(工程精细)
   - 扇形布局(CSS 变型效果良好)

2. **战斗重叠** (`CombatOverlay.tsx`)
   - 全屏覆盖
   - 敌方卡(React 组件)
   - 阶段铁路
   - 屏幕效果

3. **顶杠** (`TopBar.tsx`)
   - 固定 UI 面板

4. **转动行动** (`TurnActions.tsx`)
   - 固定 UI 面板

5. **工具提示** (`HexTooltip.tsx`)
   - 绝对位置
   - React 组件

6. **背景菜单** (`HexContextMenu.tsx`).
   - 绝对位置
   - React 组件

7. **Mana源重报** (`ManaSourceOverlay.tsx`).
   - 固定职位
   - 虱子图像(可以保留React或移动到PixiJS).

8. **OfferView** (`OfferView.tsx`)
   - 模块样式覆盖
   - 卡牌网格

<a id="hybrid-approach-consider"></a>

### 混合办法(审议)
- **Mana Dice**:可以移动到PixiJS,以更好的滚动动动画.
- **卡牌螺丝**:可以使用PixiJS 而不是CSS ,但CSS 工作精细
- **战斗敌人卡牌**:可以使用PixiJS更好的动画，但React更为简单.

<a id="8-key-files-to-modify-for-migration"></a>

## 8. 为迁移而修改的关键文件

<a id="primary-migration-target"></a>

### 基本移徙目标
- `packages/client/src/components/GameBoard/HexGrid.tsx` (1688行).
  - 将整个SVG 替换为PixiJS 应用程序
  - 将所有层都移到 PixiJS 容器
  - 实施相机控制
  - 端口动画到 PixiJS tweens

<a id="supporting-files"></a>

### 辅助文件
- `packages/client/src/assets/assetPaths.ts` - 资产装载
- `packages/client/src/utils/cardAtlas.ts` - Sprite 地图集(可能需要PixiJS 版本)
- `packages/client/src/components/GameBoard/ManaSourceOverlay.tsx` - 考虑移徙

<a id="animation-system"></a>

### 动画系统
- `packages/client/src/contexts/AnimationDispatcherContext.tsx` - 保留(与任何渲染器一起工作)
- `packages/client/src/styles/index.css` - 删除十六格动画，保留UI动画

<a id="9-technical-details"></a>

## 9. 技术细节

<a id="current-svg-implementation"></a>

### 目前SVG 执行
- ** ViewBox **:以六角形位置为基础的动态计算.
- **坐标系统**:轴六角坐标 → 像素坐标通过 `hexToPixel()`
- **层层**: 5层(瓦片，效果，路径，覆盖，英雄)
- **事件处理**:React 关于SVG要素的合成事件

<a id="sprite-system"></a>

### Sprite 系统
- **Atlas**: JSON 文件(`/assets/atlas.json` ),有图示表元数据
- **加载**: `loadAtlas()` 在 `cardAtlas.ts` 预计算 CSS 样式
- **用法**:`getCardSpriteStyle()`,`getUnitSpriteStyle()`,`getTacticSpriteStyle()`
- **格式**: CSS `background-image` + `background-position` + `background-size`

<a id="animation-timing"></a>

### 动画时间
- **轮胎启示录**: 600ms
- **敌军启示录**:500ms(错位).
- **英雄运动**: per-hex计时(流线插值).
- **卡牌交易**:500ms(错开的0.08s间隔)
- **战斗效果**:400-450毫米

<a id="10-migration-complexity-estimate"></a>

## 10. 移徙复杂程度估计

<a id="high-complexity"></a>

### 高度复杂度
- HexGrid.tsx(1688行) - 完成重写
- 坐标系统转换(SVG → PixiJS).
- 动画移植(CSS_PixiJS tweens).
- 事件处理(React事件_PixiJS互动)

<a id="medium-complexity"></a>

### 中等复杂度
- 相机控制器( 新功能)
- 资产装载(PixiJS 装载器)
- 玻璃图集转换(CSS_PixiJS 纹理)

<a id="low-complexity"></a>

### 低复杂度
- 保留React 元件，用于UI 重叠
- 动画调度器( 工作状态)
- 国家管理(不需要改动)

---

**分析模型**:这一分析是通过语义编码库搜索、文件读取和模式匹配进行的，跨越TypeScript/React编码库。
- 构成部分结构和渲染方法
- 事件处理模式
- 动画的执行
- 国家管理结构
- 布局和定位战略
