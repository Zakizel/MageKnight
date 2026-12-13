> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/packages/engine-rs/tools/mk-combat-search/README.md)

<a id="combat-search-benchmark"></a>

# 战斗搜索基准工具

运行 `cargo run --release -p mk-combat-search -- 10000 --dfs-only` 从
Rust 工作空间比较种子DFS 案例. Omit `--dfs-only` 包含其他搜索方法. DFS 使用与 `mk-engine` 相同的解析器； 报告的种子和DFS 时间分别测量.

<a id="solver-consolidation-measurement"></a>

## 溶剂合并计量

在arm64 macOS 主机上，有Rust1.95.0,原工具DFS和共享引擎DFS三次交替运行，每次有10000个节点的限制和1000个种子展开，原工具是作为临时二进制来对抗同一引擎和锁定的依赖性而建造的，在所有十个内置的案例中，包括路径在内的非定时输出，每次运行时匹配，种子分数也是匹配的.

总结 DFS 中间值从1,511米变为1,505米(在测量噪声范围内，速度大约为0.4%)。
前3个案件已结案；其余7个案件击中了节点限制。
