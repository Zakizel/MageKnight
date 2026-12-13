> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/plans/offer-view-design.md)

<a id="offer-view-design-plan"></a>

# 提供视图设计计划

> **后端状态**:执行`BUY_SPELL`和`LEARN_ADVANCED_ACTION`命令.
> 详情见`docs/tickets/spell-aa-purchase-commands.md`。
> 本文件涵盖其余的**UI项工作**。

<a id="the-fantasy"></a>

## 幻觉

在Mage Knight中，你坐在一张与地图分布在你之前的桌子上。报价不是UI元素，而是摆在桌子上，就在地图之外。当你“抬头看”时(从板上看，按W),你将你的视线从六角板提升到游戏呈现的商品。

一个 **隐形的敦煌大师** 它们是您的主机。 它们会向您滑动单位的托盘、 拼写和高级动作， 供您考虑。 当你返回地图时， 它们会把战利品拉回来。 游戏会存在 。

---

<a id="navigation-model"></a>

## 导航模式

<a id="vertical-axis-ws---eye-level"></a>

### 垂直轴( W/S ) - "眼级"

```
         ↑ W
    [OFFER]  ← Looking up at the offer row
         ↓ S
    [BOARD]  ← Map focused, hand hidden
         ↓ S
    [READY]  ← Hand peeking
         ↓ S
    [FOCUS]  ← Hand large, studying cards
```

四站： `offer`_`board`_`ready`_`focus`

<a id="horizontal-axis-ad---context-dependent-carousel"></a>

### 水平轴( A/D ) - 上下文- 依赖的卡卢塞尔

**在“提供视图”中：**
- 单位 QQ 拼写 QQ 高级动作

**在手视图(board/ready/focus):**
- 战术 QQ卡 QQ 单位(现有行为)

---

<a id="animation-design"></a>

## 动画设计

<a id="entering-offer-view-w-from-board"></a>

### 输入提供视图( W from board)

**计时： ~400ms共计**

1. **预测(0-80ms)**
   - 动作开始前短暂暂停
   - 地图开始暗淡，稍稍向下移动
   - TODO 声音：吸气柔和/微弱张力上升

2. **托盘入口(80-350ms)**
   - 从上面提供托盘幻灯片
   - 放松：`cubic-bezier(0.34, 1.56, 0.64, 1)` - 快速进入，略微过度射击，温和安顿
   - 近乎不透明的黑暗覆盖在地图上逐渐消失(90%不透明)
   - TODO 音响：木质的触摸滑动，就像把牌推过酒馆的桌子

3. **挂牌机(200-400ms)**
   - 牌在每张牌之间出现50ms的交错
   - 每张卡牌都有微妙的随机旋转(8°到+8°) - 刻画风格
   - 结算时微弹( 3 - 5px, 然后休息)
   - TODO 声音：软卡布置声音，每张卡的投手略有差异

4. **解决(350-400米)**
   - 托盘下方的阴影逐渐淡出( 深度提示)
   - 托盘完全休息
   - TODO 声音： 轻巧的木制“ 推” 作为托盘安放

<a id="exiting-offer-view-s-from-offer"></a>

### 退出出价视图( S from off off off offer)

**时间：总计~300ms(比入口快-快速返回)**

1. **起降(0-50ms)**
   - 卡牌是微小的升降(2-3px) -- -- 即将出发
   - TODO 声音：快速摄入，卡牌提升

2. **托盘出口(50-250ms)**
   - 托盘幻灯片UP 和离(由隐形手推回)
   - 减速： `cubic-bezier(0.36, 0, 0.66, -0.56)` - 加速退出
   - 重叠逐渐淡出
   - TODO 声音：反向滑动声音，稍快

3. **地图返回(200-300ms)**
   - 映射亮度， 转回中心
   - 手前短暂的延迟可以重新互动(重定重点)

<a id="carousel-transitions-ad-in-offer-view"></a>

### 旋转木马过渡( 在提供视图中为 A/D)

**时间：有重叠的~350ms**

- 当前托盘幻灯片横向脱落( 输入方向对面)
- 从输入方向新建托盘幻灯片
- **重叠**:新托盘开始于100ms,在旧托盘完全退出前
- 创建被隐形人交换托盘的感觉 DM

**按类别划分的字符：**
- **单位**: 重度感受，稍慢的定居(150ms 轻松出局的尾巴) - 这些是creatures/people
- **拼写**:更轻，更流畅(更简便，微妙的闪烁？) - 神奇的.
- ** AAs **: 固体，准确的时间 - martial/skilled

TODO 音效：每类切换时的卡shuffling/fanning,纹理不同

---

<a id="visual-design"></a>

## 视觉设计

<a id="offer-tray"></a>

### 提供托盘

```
┌────────────────────────────────────────────────────┐
│                                                    │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐ │
│  │      │  │      │  │      │  │      │  │      │ │
│  │ Card │  │ Card │  │ Card │  │ Card │  │ Card │ │
│  │  -5° │  │  +7° │  │  -3° │  │  +6° │  │  -8° │ │  ← Random rotations
│  │      │  │      │  │      │  │      │  │      │ │
│  └──────┘  └──────┘  └──────┘  └──────┘  └──────┘ │
│                                                    │
│  [Recruit]           [Acquire]      [Learn]       │  ← Buttons only when valid
│                                                    │
└────────────────────────────────────────────────────┘
         ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░             ← Soft shadow beneath
```

<a id="card-rotations-inscryption-style"></a>

### 卡牌旋转( 印记样式)

每张卡牌在渲染时都会得到伪随机旋转：
- 范围： -8°至+8°
- 按牌指数或ID(每个位置一致)播种
- 创造有机的"用手包"的感觉
- 悬浮时：卡牌向0°方向直径( 向注意方向)

<a id="card-hover-states"></a>

### 卡牌吸附剂国

当盘旋着一个充值卡时：
- 卡牌升向查看器(translateY - 15px,略微缩放1.05)
- 旋转坐标为 0° (直线上升)
- 软发光出现( 以牌型为基础的颜色)
- TODO 声音：低音"hmm?"/考虑音 - 短气或软水龙头

当徘徊非可充值卡时：
- 同一升力但哑音(translateY - 8px,无比例)
- 淡淡的饱和度
- 没有光芒

<a id="map-overlay"></a>

### 地图重叠

- 近不透明：`rgba(15, 12, 10, 0.90)` - 深棕黑色
- 潜 texture/grain (可选，可能太重)
- 地图仍然几乎看不到 - 你知道它在那里， 但焦点完全在报价上
- 向边缘走去进一步集中注意力

<a id="pane-indicator"></a>

### 窗格指标

```
   [ Units ]  •  [ Spells ]  •  [ AAs ]
              ← A            D →
```

- 细点作为分隔符
- 活动窗格略亮，下划线
- 非活动窗格暗淡但可见
- 位于报价区底端

---

<a id="component-structure"></a>

## 构成部分结构

<a id="new-components"></a>

### 新组件

1. ** OfferView ** - 供货层集装箱
   - 管理覆盖不透明
   - 处理 enter/exit 动画
   - 包含要约框的旋转逻辑

2. ** OfferTray ** - 单个托盘组件
   - 处理托盘幻灯片动画
   - 在一行中包含牌
   - 阴影元素

3. ** OfferCard ** - 发价单张卡
   - 随机旋转逻辑
   - Hover 抬举行为
   - 获取按钮集成

<a id="modified-components"></a>

### 修改组件

1. ** PlayerHand.tsx** (中文(简体) ).
   - 扩展 `HandView` 类型： 加入 `"offer"` 到联盟中
   - 从`board`到`offer`的转换
   - S 从`offer` 过渡到`board`
   - 根据视图级别制作的木马上下文交换器

2. **App.tsx** (中文(简体) ).
   - 删除 `<OffersBar />` 组件
   - 添加 `<OfferView />` 组件(有条件提供或始终存在但隐藏)

<a id="files-to-create"></a>

### 要创建的文件

```
packages/client/src/components/OfferView/
├── OfferView.tsx        # Main container
├── OfferView.css        # Styles & animations
├── OfferTray.tsx        # Tray with slide animation
├── OfferCard.tsx        # Individual card with rotation
├── UnitOfferPane.tsx    # Unit-specific layout
├── SpellOfferPane.tsx   # Spell-specific layout
├── AAOfferPane.tsx      # Advanced Action layout
└── index.ts             # Exports
```

<a id="files-to-modify"></a>

### 要修改的文件

```
packages/client/src/components/Hand/PlayerHand.tsx  # Navigation logic
packages/client/src/App.tsx                          # Remove OffersBar, add OfferView
```

<a id="files-to-delete"></a>

### 要删除的文件

```
packages/client/src/components/OffersBar/           # Entire directory (after migration)
```

---

<a id="interaction-design"></a>

## 交互设计

<a id="acquiring-cards"></a>

### 购卡

已执行的行动类型：
- `RECRUIT_UNIT_ACTION` 单位：__________________________________________________________________________________________________________________________________________________________________________
- `BUY_SPELL_ACTION` 咒语在Mage Towers(7个影响) QQ
- `LEARN_ADVANCED_ACTION_ACTION` for AAs (宣传:6 影响，水平：免费) QQ

报价视图显示仅在`validActions`允许时才会获取按钮：
- 在升级奖励选择期间(抽奖或AA选择)
- 当在village/monastery 具有影响力的花费
- 当招募具有足够影响力的单位时

没有单独的“ 获取模式 ” - 按钮在有效时出现， 不可见时出现 。

<a id="keyboard-flow"></a>

### 键盘流

```
Player at map, hand in ready mode:

  W → board view (hand hidden)
  W → OFFER VIEW (tray slides in, units showing)

  D → spells tray slides in
  D → AAs tray slides in
  A → back to spells

  S → EXIT offer view, back to board
  S → ready view (hand peeks)
```

<a id="mousetouch"></a>

### Mouse/Touch

- 点击外部托盘 = 退出要约视图( 与 S 相同)
- 点击卡=选择细节(如果我们稍后添加细节视图)
- 单击获取按钮 = 执行动作

---

<a id="sound-design-roadmap"></a>

## 声音设计路线图

所有声音都应该来自流行病声音或类似的声音。 **酒馆、木头、布、牌、亲密**

| 动静 | 声音类型 | Mood/Feel |
|--------|-----------|-----------|
| 输入要约视图( 预览) | 呼吸柔软/张力上升 | 有东西要来了 |
| 托盘幻灯片进入 | 木头在感觉上，光滑的滑动 | 商贸展示商品 |
| 卡牌交错进入 | 软卡牌投放， 不同投手 | 被亲手放出来 |
| 托盘解决 | 轻轻的木头 ⁇ | 坚固， 扎实 |
| 旋转木马开关 | 卡牌shuffling/fanning | 库存 |
| 卡牌悬浮( 充值) | 轻轻的敲击或"嗯"的呼吸 | 审议情况 |
| 卡牌徘徊(不能充值) | 什么都没有，或者非常微妙 | 别引起注意 |
| 获取卡 | 满意snap/deal | 交易完成 |
| 退出要约视图 | 反向滑动， 更快 | 拉开的 |

---

<a id="implementation-order"></a>

## 执行令

1. **创建 OfferView  shell** - 带有覆盖的空组件，在 App 中挂载
2. **无线电导航** - W/S 至 enter/exit 从PlayerHand 提供视图
3. **Build OfferTray ** - 静态布局第一，无动画
4. **增加UnitOfferPane ** - 旧OffersBar 的港口单位内容
5. **增加卡旋转** - 吸血式随机倾斜
6. **添加输入动画** - 托盘幻灯片+卡牌交错
7. **添加退出动画** - 反向幻灯片
8. **添加旋转木马** - A/D 发价窗体之间的导航
9. **添加SpellOfferPane和AAOfferPane ** - 港口剩余内容
10. **添加悬浮状态** - 卡式升降、发光
11. **删除旧OffersBar ** - 在一切工作结束后删除
12. **波兰语** - 时间推移，音效集成点

---

<a id="open-questions-deferred"></a>

## 开放性问题( 已转让)

- **Fame/Reputation 轨道**:可能是第4个木乃伊，也可以是单独的UI。
- **事件日志**:找到新家或完全删除。不是要约视图的一部分。
- **升级流量**:当升级触发时，我们是否应该自动导航以提供视图？还是显示模式？
- **详细视图**:点击一张牌应该显示更大的细节吗？还是停留足够了？
