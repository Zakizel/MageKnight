> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/DESIGN.md)

```yaml
name: Mage Knight Client
description: Warm map-room shell via `:root` OKLCH tokens (`--surface-*`, `--text-*`, `--border-*`, `--accent*`) plus restrained parchment overlays; tactical clarity first.
colors:
  surface-ground: "oklch(0.21 0.012 78)"
  surface-canvas: "oklch(0.17 0.011 80)"
  surface-raised: "oklch(0.265 0.013 77)"
  surface-chrome: "oklch(0.195 0.012 79)"
  surface-hover-lift: "oklch(0.22 0.013 76)"
  text-primary-soft: "oklch(0.93 0.008 82)"
  text-muted-mid: "oklch(0.72 0.012 78)"
  text-muted-low: "oklch(0.58 0.014 76)"
  parchment-border-earth: "#5c4a3a"
  parchment-heading-gold: "#e8c476"
  parchment-body-cream: "#f0e6d2"
  combat-antique-gold: "#d4a574"
  combat-night-shell: "#1a1d2e"
  stat-level-amethyst: "#9b59b6"
  stat-fame-gold: "#f1c40f"
  stat-armor-slate: "#95a5a6"
  stat-influence-sky: "#3498db"
  accent-selection-ember: "oklch(0.74 0.085 72)"
  telemetry-teal-debug: "#4ecdc4"
  hero-token-ruby-glow: "#ff4444"
  setup-deep-oklch: "oklch(0.14 0.022 58)"
  setup-gold-oklch: "oklch(0.78 0.11 82)"
typography:
  display:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(1.85rem, 4.5vw, 2.65rem)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "0.14em"
  headline-section:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "normal"
  title-card:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "normal"
  body-reading:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label-dense-cap:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "normal"
  caption-stat-micro:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.65rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "normal"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  panel-chrome-base:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary-soft}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  overlay-sheet-base:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary-soft}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  reward-option-card-rest:
    backgroundColor: "{colors.surface-canvas}"
    textColor: "{colors.text-primary-soft}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  reward-option-card-active:
    backgroundColor: "{colors.surface-hover-lift}"
    textColor: "{colors.text-primary-soft}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  chrome-top-strip:
    backgroundColor: "{colors.surface-chrome}"
    textColor: "{colors.text-primary-soft}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "{spacing.sm} {spacing.md}"
```

<a id="design-system-mage-knight-client"></a>

# 界面设计规范

<a id="overview"></a>

## 概览

**创意北极星："静静地图室"**

客户端读作 **两个协调家庭** 而不是一个平面的标志捆绑。 **播放铬** (贝壳，六轴摇篮，面板，模式表，顶条，玩家泡泡)被写成： **温性低色中性** 输入 OKLCH 打开 `:root` (`--surface-ground` → `--surface-raised`, `--surface-chrome`所以周边感觉就像一个 **软光下映射表**不是寒冷的紫罗兰午夜 UI专门流动(设置、羊皮纸式奖励和级别提升、战斗) CSS (注和Pixi大气) **哑巴青铜土界古老的羊皮纸霜文字** 所以菜单片刻保持禁足没有闪闪发光的幻想铬。

PRODUCT.md要求在出现前要明确，并拒绝占主导地位的神秘陈词滥调和英雄般的炸弹。 结构堆积是故意的**, “ 成熟”和“可识别性-第一”**;羊皮和战道仍然是零散的温暖。 前进的目标是**狭长漂移**:在引入屏幕-局部六进制之前，在新的HUD 重新使用共享的`:root` 标记。

系统拒绝**外观超扫描性** 铬：密集的Stat列，多板块战斗，独号认知负载需求一致的命中目标以及可读标题在flair之上.

**关键特征：**
- ** `--surface-canvas` / `--surface-ground` / `--surface-raised` ** 具有温暖中性脊椎的Pixi六角板和卡牌状板.
- **纸质-土质** 覆盖提供了温暖的偶发性封装，但不暗示神秘的 ⁇ .
- **系统 UI sans** 现今各地：快速，可预见，略为通用，除非重量和字母间距提示标记标题.
- **Stat重音颜色** 故意平整和直截了当(纯电位图标遗留，只有调试重播工具时才有teal).
- **运动** 汇合 **`--ease-out-expo`** 顶棒内线(取代历史超射的放松) 向PRODUCT 调和.

<a id="colors"></a>

## 颜色

调色板将暖结构铬****(共享`:root`表面，边框，文本斜坡)与**暖叙贝壳** 战斗和羊皮质流已经使用.

<a id="primary-css-custom-properties"></a>

### 初级( CSS 自定义属性)

- **`--surface-ground`**:主应用背景洗涤(`body`);帆布周围低噪声围护.
- ** `--surface-canvas` **:六格格容器背景；用于战术焦点的最暗功能表面.
- ** `--surface-raised` **:默认`.panel`和`.overlay__content` 内部填充.

这三种锚对于任何新的HUD元素来说都是权威的，它包扎活游戏状态，除非流明确采用下面的纸质或战斗调色板.

<a id="secondary"></a>

### 中学

- **古董战斗金** (#d4a574)和**Night Shell Indigo** (#1a1d2e): 固定在`CombatOverlay.css` 评注和mana 铬梯度中； 与 Pixi-reseted 战场气氛相配 CSS UI. 使用战斗相邻的支付方式，必须清晰地根据说明的背景阅读，而不是重写艺术品。

<a id="tertiary"></a>

### 高等教育

- ** `--accent` ** (选择道， OKLCH):奖励网格和肯定的交互强调(hover/active边界);在大填料上保持低剂量.

<a id="neutral"></a>

### 中立

- **`--text-primary` **,**`--text-secondary` **,** `--text-muted` **,** `--text-faint` **:对暗面逐渐去强调(审计对子随着表面的演化；目标WCAGAA对核心弦).
- **`--surface-chrome`**:缩合顶部HUD条(`TopBar`);不透明垫条(无紫色半透明堆).
- ** `--surface-hover-lift` **:在暗色画布上悬浮高卡，不跳向羊皮纸.

<a id="parchment-overlay-family"></a>

### 纸质叠加家族

- **纸质边框地球** (#5c4a3a), **头金** (#e8c476), **身体奶油** (#f0e6d2): `LevelUpRewardSelection.css` - 风格覆盖； 受约束的温暖，触觉框架，微弱的内亮而非宝石光.

<a id="named-rules"></a>

### 命名规则

**"双家庭"规则** 在增加一个面板时，声明它是否属于**地图室铬**(`--surface-*` 阶梯)或**羊皮板会话** 叠叠加，避免每个特性发明第三个装饰堆叠.

**Stat Color Semantics Rule.** 重复使用绝对的statshues(`stat-level-amethyst`,`stat-fame-gold`,`stat-armor-slate`,`stat-influence-sky`),只要匹配英雄身份标签以强化识别；不要任意每个屏幕重新涂色.

**该 OKLCH 设置莱恩规则。** `.setup-screen` 使用嵌入式 OKLCH 自定义属性记录在组件中； 将这些令牌移到 `:root` 首选长期，同时保留作者 OKLCH (前题暴露了代表性弦) `setup-deep-oklch`, `setup-gold-oklch` 与六角邻居一起使用工具，

<a id="typography"></a>

## 类型

**显示字体：** 系统 UI 堆栈(与BODY相同；尚未显示铃声显示面孔).

**体型：** 系统-ui / -apple-system / BlinkMacSystemFont / Segoe UI / sans-serif.

**标签 / 单子：** 没有定义单子空间系统； 标题以微大小重用 sans.

**字符：** 实用性，台式工具平板语言. 等级刻有**重量，字母间距**,以及本地化**大写提示** 而不是原生显示的打字法.

<a id="hierarchy"></a>

### 等级

- **显示** (700, 夹(1.85rem... 2.65rem)),~1.12行高，在设置标题上跟踪宽大写上下文： 只有在已经建立流线的地方才有仪式性入口横幅.
- **标题科**(600,`1.5rem`,紧凑):重叠标题(`reward-selection`,类似)。
- **标题卡/行**(`1rem`,600):列表领导者和嵌入于叠加中的平权行动.
- **体读**(400,`1rem`,放松行高):针对出现传言的 ⁇ 75ch宽度的解释性副本.
- **Label Dense Cap** (~`0.85rem`), 600, 利用英雄身份线上的变换： 缩合 HUD 标签 (上条).
- **Caption Stat Micro** (~`0.65rem`,500):多人名册芯片中的内置数字伴奏.

<a id="named-rules"></a>

### 命名规则

**System Spine Rule.** 在引入有目的的显示面之前，将单堆保留在各地；区分是间隔和重量，而不是配对.

**立法性斯宾普规则** 永远不要设置比体读符号小的长的指令性副本；PRODUCT 独奏清晰度取决于刻意的阅读舒适度.

<a id="elevation"></a>

## 升迁

深度主要通过**不透明的表面分级**,**薄的中性边界**,以及**选择性的托内升力**(`--surface-hover-lift`,羊皮内亮)来传递. 真实的影子堆叠出现在羊皮容器和丰富的互动卡上(`box-shadow` 加上金色前置的薄膜上。

全球 `.overlay` 堆叠上下文使用 ** `--scrim-overlay` ** (暖-丁化的scrim,而非纯 `#000`) 将焦点拉向内； 叠叠不会不必要地模糊活板(blur基的玻璃堆叠被抑制在每 PRODUCT 节制下).

影子词汇是**拆分**:战斗文献为皮希凝聚列举了说明性幻想-土金属；HUD 铬大多保持mate.

<a id="shadow-vocabulary"></a>

### 阴影词汇

- **纸质托盘阴影**(~`0 8px 32px rgba(0,0,0,0.6)` + 套发线温暖):触觉框式奖励板(`LevelUpRewardSelection.css`).
- **活跃的玩家布鲁姆** (~`0 0 10px rgba(241,196,15,0.35)` atop金边`#f1c40f`):在玩家气泡中不可模糊的独转信号.

<a id="components"></a>

## 构成部分

HUD 和覆盖原始物占优势；游戏特定部件(手，旋转木马音轨)可视化地扩展这些符号.

<a id="buttons--selectable-tiles"></a>

### 按钮/ 可选择的平面

- **奖励选项卡**: `rounded.md`, `--surface-canvas` 填充休息， `--border-on-raised` 边界. Hover将背景提升至`--surface-hover-lift`, 边界转换至** `--accent` **, 略负向上音译为触觉承认(预算动议自觉向WCAG) , 倾向于随时间推移而减少运动。

<a id="panels--containers"></a>

### 面板/集装箱

- **标准 `.panel` ** (全球): `rounded.md`, `--surface-raised` 填充， 制服 `spacing.md`.
- ** `.overlay__content` **:扩大角半径(`rounded.lg`),可读性扩展垫(`spacing.xl`).

<a id="top-bar-hud"></a>

### 顶边栏 HUD

- **高度**~36px, **不透明 `--surface-chrome` ** 巴桥板和OS 铬； 昏暗的底发线 (`--border-subtle`) 上下文分化.
- **Stat 图标**:平整的绝对胡同(纯级/装甲板/名利金/蓝) 反响玩家芯片用于跨表面加固.

<a id="player-roster-chips"></a>

### 玩家名册芯片

- **被动**:使用`--surface-chrome`上的`color-mix`的软性半透明药，受压`border-subtle`中风.
- **Active**:加厚的金戒指+限制的外加强调在别处不进行胜利的管弦乐装饰的情况下转身所有权.

<a id="signature-overlays--flows"></a>

### 签名叠加/ 流量

- **设置 Surface**:执行OKLCH梯度堆栈，`--ease-out-expo` 放松交互脉冲； 与DOCUMENTED 意图趋同，实现可地图的凝聚力。
- **战斗场景**:透明第一布局与Pixi绘画氛围；局部梯度芯片回响夜间调色板`#1a1d2e`区域.

<a id="dos-and-donts"></a>

## 做和不做做和不做

将每项决定都列入PRODUCT.md条款，其中涉及清晰度、低沉气氛、mystical/bombastic 拒绝、可扫描性授权、WCAG AA 前进态势、减少对运动的同情。

<a id="do"></a>

### ưμ㼯A

- **Do** 重用 ** `--surface-ground` → `--surface-canvas` → `--surface-raised` ** 级阶梯换新的HUD 除非有流水有意参与羊皮纸或战斗调色板.
- **Do** 引用** OKLCH 设置符号**,或者在重塑而不是复制大约六分之一时向上推广.
- **Do** 主播战斗相邻的黄金口音大约**古董战斗金** (#d4a574家族) 与 Pixi 的插图层一起记录.
- **do** 在密集流(solo认知负载任务)内保存**可读的平面分级**.
- **Do** 将radi(`6px`,`8px`,`12px`)合并为发明孤儿radi之前的默认比例尺.
- **Do** 计划音频方向 **环境基于地图能量** 补充下UI 对比 (INTERFACENOTTHEHERO).
- **Do** 执行未来运动 **指数宽松曲线** 类似设置的`--ease-out-expo`.

<a id="dont"></a>

### 别...

- **不要**让**支配性神秘幻想的陈词滥调**(重的rune shimmer,香雾装饰性噪音) 吞噬权威的引擎驱动状态可读性.
- **不要** 音轨或视觉舞台**Epic 英雄炸弹**:过度的胜利式框架与受约束的紧缩前方情绪相矛盾。
- **不要**将可辨别性埋在引起玩家不信任动作或LOS清晰的装饰堆下(在外观上反模式PRODUCT).
- **不要**任意喷洒**霓虹糖口音彩虹**; 将绝对颜色限制在语义上 stat 角色(+ 故意调试遥测色壳，如teal在重玩工具时与默认的玩法重叠隔离).
- **不要** 扩大**玻璃形态 + 重模糊层** 随意地； 今天的直线线已经足够了。
- **不要** 拓宽**薄的侧纹品牌 ⁇ (`border-left > 1px colored`)** 纯粹用于闪光；无懈可击的共享禁止.
