> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/docs/plans/rust-websocket-contract-rfc.md)

<a id="rfc-rust-websocket-contract-and-legacy-cutover"></a>

# RFC:Rust WebSocket 合同和遗产割让

状态： **已接受**. 问题： [#1220](https://github.com/mage-knight-digital/MageKnight/issues/1220). 执行后续行动在维护者审查后提交； 见[执行情况](#implementation-status). 现今没有生产部署或用户群. 第一次公开发布前需要部署兼容性，而不是作为类型生成的一部分.

<a id="decisions"></a>

## 决定

| 问题 | 决定 |
| --- | --- |
| 电线授权 | Rust serde定义了`mk-server`信封和公用`mk-types`载荷. 保温今天的外壳，enum表达，以及忽略行为. |
| 类型生成 | 使用 `ts-rs` 12. 0.1 改为 `with_large_int("number")`, 但须遵守下面的收养门。 用生成的电线类型替换手写动作和遗留共享状态声明 。 |
| 运行时间验证 | 使解码器保持浅薄，验证边界和安全关键字段，并在未知的强制行动上失败关闭. |
| 重播 | 保持其单独的信封和共享state/event有效载荷；保存浏览器和Python消费者，并支持历史文物. |
| CI 和退休 | 需要确定生成、生成输出漂移检查和Rust固定覆盖；在退出遗留的图案和版本保护之前，先清点消费者。 |
| 首次公开部署 | 船舶精确版兼容性与匹配client/server在第一个客户端真实用户加载时的部署；见下文推迟政策. |

在 #1341之前，手写`packages/client/src/rust/types.ts`漂移了Rust:`PayHeroesAssaultInfluence`是一个Rust个单位变体，但被打成物体，`BeginPeacefulMomentHealing`和`ApplyBlockBoost`丢失. 电线类型现在生成`packages/client/src/rust/generated/`,`types.ts`再出口. #1326随后取代了遗留`@mage-knight/shared``ClientGameState`,并在所有客户消费者中取代了它的巢巢型，去掉了`packages/client/src/context/GameProvider.tsx`年铸 `unknown`,退休`packages/shared/src/types/clientState.ts`.

`ClientMessage`和`ServerMessage`中的`packages/engine-rs/tools/mk-server/src/protocol.rs`和可达到`ClientGameState`,`GameEvent`,`LegalAction`,以及`mk-types`中的巢型定义了现场合同. 内部`GameState`不是自动公开的. 继续生成每个查看器的预测并保存隐藏信息边界.

<a id="current-contract"></a>

## 目前合同

WebSocket 信封使用snake_case `type` 值； 大厅和会话字段使用camelCase , 而状态更新包含`legal_actions` 和`epoch`. `LegalAction` 则使用Serde的外部标记： 单位变体是字符串，数据变体是单键对象. 事件变体名称是camelCase 但诸如`player_id` 等字段仍为snake_case. 保留这些表示，包括无效字段和省略字段. Replay和Python 消费者是另一个不随意重命名有效载荷的理由.

这个是 **实际种子42的预测 Rust 套接字固定器**,而不是一个完整的有效框架：它选择了三个州域和一个提议的行动，省略了其余的行动。它来自 `packages/engine-rs/tools/mk-server/src/tests/ws_contract_fixture.rs` 但没有生成证书。

```json
{
  "type": "state_update",
  "epoch": 0,
  "events": [
    {"type": "gameStarted", "hero": "arythea", "seed": 42},
    {"type": "turnStarted", "player_id": "player_0", "round": 1, "time_of_day": "day"}
  ],
  "legal_actions": [{"SelectTactic": {"tactic_id": "rethink"}}],
  "state": {"round": 1, "roundPhase": "tactics_selection", "currentPlayerId": "player_0"}
}
```

固定符还发送了选定的动作和单位变体`"SubsetConfirm"`,记录了后来的`pending: null`,错误，`pong`,以及大厅框架，并实现了生成的房间和会话证书的正常化. `decodeServerMessage.ts` 检查歧视者，选定的快照容器，不透明的动作标志形状，事件类型字符串，大厅字段，以及安全的整数条时段，但不能发送整个快照. 无效的帧被报告和丢弃. 未知的强制动作不能允许猜到动作. Server serde, oc, act- player, 和合法行动检查仍然具有权威性. TypeScript 已退休的遗产协议页(`docs/reference/websocket-protocol.md`) 描述了不同的协议.

已退休的遗产状况`packages/shared/src/types/clientState.ts`) 已申报的字段 Rust 不发送： 顶级 `validActions`; 播放器 `pendingChoice`, `pendingRewards`, `pendingGladeWoundChoice`, `pendingDiscard`, `pendingDeepMineChoice`, `pendingUnitMaintenance`, `pendingLevelUpRewards`,以及 `pendingLevelUps`; 十六进制 `ruinsToken`;和 mana-token 语句 `source`比较 `packages/engine-rs/crates/mk-types/src/client_state.rs`其他缺勤领域包括单位 `attachedBannerId`, `isBondsUnit`,以及 `manaToken`; 保持敌对状态 `attacks` 财务报告和已审计财务报表 `resistances`; 提议 `commonSkills` 财务报告和已审计财务报表 `monasteryAdvancedActions`; 甲板计数 `regularUnits` 财务报告和已审计财务报表 `eliteUnits`; 战斗-敌人 `damageAssigned`; 假人游戏 `turnsRemainingMin` 财务报告和已审计财务报表 `turnsRemainingMax`消费者被清除或改造，而不是创造价值； Rust 在信封内单独提供合法行动。

<a id="generator-evidence-and-adoption-gate"></a>

## 发电机证据和收养门

将本地实验比作`ts-rs` 12.0.1 和 `Config::with_large_int("number")` 对比 Schemars 1.2.2 序列化计划和 Ajv 8.17.1. 在镜像子集上，配置 ts-rs 接受7个有效实例，拒绝4个畸形实例和2个显式实例. Schemars/Ajv 接受7个有效实例，拒绝相同的畸形实例，并接受两个显式字段 serde 省略输出， 计划到 TypeScript 管道，浏览器捆绑大小， 和 CSP 成本没有测量. Preferts-rs 用于直接TypeScript 生成，但需经过全图验证； 生成类型本身不能在运行时验证 JSON.

第二次探测将选定的实际Rust 序列化和去序列化与匹配的 ts- rs 生成的镜像进行比较。 默认、 跳过矢量、 地图和布尔生成为可选的； `#[ts(optional)]` 没有在非 `Option` 矢量上编译。 默认输入选项需要单独的输入处理来接受省略和无效。 作为字符串生成的透明 ID , 但 ts- rs 警告它忽略了 serde `transparent`; 地图、 外部标记的变体和 tuple 矢量匹配所选实例 。 TypeScript 数字不会执行安全整齐的界限， 生成的输出类型可以超近似为明显无效 。

如第1341号所述， `mk-ts-gen` 二进制中 `mk-server` 生成类型。它是在非默认值后门的 `ts-export` 特性，它允许可选 ts-rs 生成到 `mk-types` 与 `serde-compat`. CI 检查一下 `mk-python`, `mk-env`默认值 `mk-server` 建构不依赖于ts-rs。生成器输出明确的根(`ServerMessage`, `ClientMessage`,则 HTTP 请求和答复类型) `Config::with_large_int("number")`。它没有使用 `#[ts(export)]` 将文件写成副作用的测试； [ts-rs 支持两种方法](https://docs.rs/ts-rs/12.0.1/ts_rs/)中输入的输出，因为客户端图像构建时没有 Rust。通过 `bun run generate:rust-types`; CI 运行 `mk-ts-gen --check` 和失败的漂移。

收养门覆盖了跳过场的空隙。 `skip_serializing_if` 字段内 `packages/engine-rs/crates/mk-types/src/events.rs` 缺少 `serde(default)`也一样。 `dieId` 输入 `mk-types/src/legal_action.rs` 财务报告和已审计财务报表 `errorCode` 输入 `mk-server/src/protocol.rs`. ts-rs 生成这些根据需要 `T | null` 虽然 Rust 省略它们，这样有效的框架可能无法进行排入检查(如 `cardPlayed` #1341 添加了 。 # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # # ########################################################################################################################################################################################################################################### `#[serde(default)]` 财务报告和已审计财务报表 `#[ts(optional)]` 给这些 `Option` 字段； 任何新跳过时使用相同的对齐 `Option` 字段。跳过非`Option` 字段( 显示器、 地图、 布林) `#[serde(default)]`, ts-rs 已经生成为可选的； `#[ts(optional)]` 不编译到它们。

#1341从这些根部产生完整的公共图. CI 类型对照生成的报表检查客户端并解码实际 Rust 固定帧。 `define_id!` 决定： `serde(transparent)` 警告而不抑制诊断：手写 `TS` 执行 ID 作为名称 `string` 临时比较箱被移走；上面选定的探测器本身并不能确立完全合同的等价。

<a id="replay-ci-and-legacy-retirement"></a>

## 重播，CI,和遗存退休

重播文物有... **单独的信封和生命周期**,但再利用为直播 `ClientGameState` 财务报告和已审计财务报表 `GameEvent` 有效载荷形状。 Python 本地跑道构造 `state_update` 条目从 `engine.client_state_json()` 财务报告和已审计财务报表 `events_json()` (`packages/python-sdk/src/mage_knight_sdk/sim/native_runner.py`); Python 查看器索引在 `viewer/states_index.py` 财务报告和已审计财务报表 `viewer/ndjson_index.py` 消耗文物，浏览器也是如此 `packages/client/src/context/ReplayProvider.tsx`共享有效载荷的改变，a DTO 或外壳可以影响所有三个。通过浏览器测试新旧文物，以及 Python 在改变共享有效载荷之前，消费者。如果引入了文物版本，则将其与套接字分开，提供 adapters/fixtures 用于支持的旧格式。保留当前对遗留内容的明确拒绝 TypeScript- 引擎和轻量级评估文物以及现有的未知事件行为

`mk-cli --replay ... --to-artifact` 是另一个被Python`viewer/replay_converter.py`引用的制作人. 其`legal_actions`和`chosen_action`是Rust调试字符串，而`ReplayProvider`目前把它们打成`LegalAction`. 模拟这些历史字符串作为只播放的显示数据，而不是电线动作：保留它们以显示，但不要把它们作为可操作的符号或猜想如何解析它们. 未来转换的文物应该将实际的`LegalAction`值序列化，并识别它们的表示； 使浏览器既适合表格，又通过浏览器和Python查看器测试新旧文物(#1345).

RustCI 任务集 `MK_WS_CONTRACT_FIXTURE` , 生产固定图， 运行 `RustGameConnection.test.ts` ; 如果缺少指定文件， 测试失败 。 当变量未设置时， 普通客户端测试会跳过它 。 # 1341 扩展了任务路径过滤器以覆盖 `packages/shared/**` , `ReplayProvider.tsx` , 客户端包和 TypeScript 配置， `bun.lock` , 除了引擎， Python SDK, 客户端电线码和工作流程之外， 它还增加了客户端的排版检查和生成输出的漂移检查 。

`packages/shared` 以前在正常建筑期间产生深层和网络计划，而`check:network-version` 则守护着遗留的TypeScript 协议而不是Rust 信息。 在#1216和#1325切换后，#1327 盘点了消费者，并退休了共享的deep/network 计划，`networkProtocol.ts`,`schemaTypes.ts`,`check:network-version`,以及遗留的`docs/reference/websocket-protocol.md`页，仅通过`bunup`离开`@mage-knight/shared` 大楼。 决定性的生成输出漂流检查和所需的固定是剩余的电线合同检查；它们不是协议转换的守护者。

<a id="before-first-public-deployment"></a>

## 在首次公开部署之前

跟踪于 # 1329. A **匹配 client/server 的部署是强制的， 然后再让真实用户装入第一个客户端**; 已经打开的标签不能被改装 。 使用一个精确的整数 `PROTOCOL_VERSION` ; 服务器拒绝丢失或不匹配的版本， 在 WebSocket 1008 的近缘原因中更新文本 。 今天的客户端已经将 1008 作为终端处理， 不自动重联， 因此服务器拒绝无版本客户端不需要客户端更改 ; 验证每个模式的更新消息 。 客户端匹配- 承认检查是深入的 。 `index.html` 与 `Cache-Control: no-cache` 一起服务 。 单独的构建任务目前公布 `:latest` 的图像， 独立投票 VM ; Hetzner 模块忽略 `user_data` 的更改和靴纹 Compose 生成固定的 `:latest` 图像， 因此匹配的部署必须同时在现有的 VMs 上进行。

版本化后，当电线改变使旧客户端无法安全与新服务器通信，或者新客户端无法安全与旧服务器通信时，加号`PROTOCOL_VERSION`,这包括更改消息或动作歧视者，字段名称，类型，要求，省略或无效行为，编码，或当另一个对等者无法处理时的含义. 添加一个变体或字段也要求加号，如果一个现有接收者无法安全处理的话； 兼容的加号不需要加号， 当两个对等方向都能处理它们时。 在同一变化中更新客户端和服务器使用的版本. 共享重播有效载荷保留上面单独的兼容性要求.

通过PR审查执行：作者根据基准合同确定可见线的变化并评估两个方向的兼容性，审查者在批准不兼容的改变前核实评估并需要加薪。审查序列器、解序器和行为变化以及生成的类型；生成输出漂移检查不强制实施版本加薪。在首次公开部署前，需要用版本握手来审查政策。

<a id="independently-deliverable-action-flows"></a>

## 独立可交付的行动流量

现有的精确的法律令牌可以在不等待类型生成的情况下发出. #1242 运出于 #1263,它也通过添加所有者可见的选择数据来改变电线和`viewerPlayerId`;#1254 可以在公共令牌已经携带数据的地方继续进行. Do not make all #1230 depend of this RFC.

Circle of Confession和Tome of All Spells(#1328)的所有人-可见选择数据跟随#1224的工作，在#1337中发运，独立于类型生成.

<a id="implementation-status"></a>

## 执行情况

| 切片块 | 问题 | 状态 |
| --- | --- | --- |
| 生成并输入 ts-rs 线型； 修正跳过字段可选性； 添加漂移检查和固定覆盖 | #1325 | 合并于 #1341 |
| 将客户消费者从遗产中移走`ClientGameState` 并删除铸币 | #1326 | 已执行 |
| 库存消费者；退出共享的遗产deep/network 计划和`check:network-version` | #1327 | 开放( 执行于 # 1354) |
| Circlet 和 Tome 的每个查看器选择数据 | #1328 | 合并于第1337号 |
| 检查和匹配协议版本client/server 部署 | #1329 | 开放； 应在首次公开部署之前完成 |
| 将 `mk-cli` 调试字符串重放动作作为只显示的数据 | #1345 | 打开 |
| RFC 用于保存会话和保存格式兼容性 | #1330 | 打开 |

<a id="non-goals-and-future-work"></a>

## 非目标和未来的工作

幸存部署的游戏在此 RFC 之外： 会话在内存中， 所以每个服务器部署结束在进行中的游戏。 `GameState` 已经生成 `Serialize` 和 `Deserialize` , 使得保存的会话可行， 但保存的游戏需要跨引擎版本加载。 兼容性问题需要自身的 RFC (# 1330) 才能有玩家 。
