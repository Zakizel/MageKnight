> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/experiments/rl-attention-prototype/README.md)

<a id="attention--ppo-feasibility-experiment"></a>

# 强化学习注意力原型

这个孤立的非生产实验将一个缩小的烛光模型与同样的操作比对 PyTorch 。 它不加载 Mage Knight 策略。 输入和初始重量是决定性的， 批量大小为 3 , 宽度 4 , 最多为 3 个实体和 3 个动作。 固定包括一个空实体池、 不同的加载长度和动作掩码 。 Rust 断言扰动的加载实体值不影响输出， 其梯度是有限和非零 。
比较检查对数、数值、鳞片损失和所有重量梯度。

要求： Rust, Python 与 PyTorch , 并在 Apple GPU 上设置一个工作金属工具链。 从此目录中运行 :

```sh
cargo build --release --locked
RAYON_NUM_THREADS=1 python compare.py --device cpu --iterations 1000
cargo build --release --locked --features metal
RAYON_NUM_THREADS=1 python compare.py --device mps --iterations 200
python -m unittest test_compare
```

脚本使用本地释放二进制。 它默认地将执行命令替换到四个样本中， 并打印出每个顺序和原始时间( `--samples` 改变样本计数 ) 。 它将每个执行和重复的次数加热 forward/backward 图表， 并设定为固定重量， 不优化步骤或全环境相互作用 。 PyTorch 设置为 CPU 线程； Rayon 环境变量限制 Candle 的 Rayon 线程池 。 GPU 时间是同步的。 每次操作还创建定时计数器， 所以将这些数字作为可复制的微分标记， 而不是模型吞吐量或生产框架的比较 。 脚本要求绝对 `2e-6` 和相对 `1e-4` 范围内的协议， 并在出现分歧时退出非零 。
