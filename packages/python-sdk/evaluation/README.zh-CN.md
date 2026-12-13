> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/packages/python-sdk/evaluation/README.md)

<a id="mage-knight-skill-evaluation"></a>

# 技能评估与自适应课程

`mk-solo-skill-v1` 是一个冷冻的、CPU-比较政策时的友好基准
在培训奖励流之外。其JSON定义是包数据，其内容SHA - 256记录在每个结果中。 改变任何种子、情景、度量或回归阈值都会产生不同的套件散列，从而产生不同的基准版本。

<a id="suite-contract"></a>

## 套房合同

- 352个搁置案例使用高位种子命名空间(`seed >= 2^31`),单独
  从相继训练种子。
- 128 Arythea 完整游戏是锁定的核心技能集.
- 96场比赛的测试完全转会横跨托瓦克，戈迪克斯，诺洛瓦斯，狼鹰，克朗
  和布拉瓦拉尔。
- 96次作战演习，隔离基本、有动力、强化、单位协助和
  多敌作战.
- 32个勘探钻将小的和标准的地图截流隔离.
- 检查点在`torch.inference_mode()`之下贪婪(`argmax`),不使用战斗或精确交易求解。 随机基线统一地用个案政策种子来样本合法行动。

每起案件记录完成情况、官方引擎得分、名声、台阶、伤痕和愈合情况、休养、探索和战斗计数、成就类别和终点hand/deck/discard、结晶、名声、级别、单位、技能和圆形。
跑者可节省一个单子，每箱1行NDJSON,并用差异和百分位数汇总汇总。

<a id="commands"></a>

## 图标

```bash
# Verify the immutable suite and print its fingerprint.
mage-knight-evaluate verify-suite

# Run a checkpoint or the fixed random baseline.
mage-knight-evaluate run --random --name random
mage-knight-evaluate run --checkpoint training/runs/example/checkpoints/policy_final.pt --name example

# Rebuild the offline leaderboard. All inputs must be complete runs with one hash.
mage-knight-evaluate leaderboard evaluation/results/mk-solo-skill-v1/* \
  --output evaluation/leaderboard/mk-solo-skill-v1

# Turn the champion's mechanics weaknesses into a 50k-episode training plan.
mage-knight-evaluate adaptive-plan evaluation/results/mk-solo-skill-v1/CHAMPION \
  --episodes 50000 --block-episodes 4096 \
  --output evaluation/adaptive/next-50k.json

# The normal PPO curriculum loop consumes that plan without a separate trainer.
mage-knight-train-rl --ppo --curriculum-plan evaluation/adaptive/next-50k.json \
  --batch-episodes 64
```

适应性计划要求两个精确求解器都关闭，训练员自动应用这些计划要求。 这对战斗桶至关重要：让默认精确战斗搜索启用会跳过正在补救的政策决定。

评估是一项离线工作，不是推出收集的一部分。在升级前和里程碑时，为候选人检查点运行，而不是封锁每个检查点的储蓄。 在Apple CPU 初始运行时，每个神经检查点需要25-30秒的全套套房。

<a id="leaderboard-and-regression-policy"></a>

## 领导牌和回归政策

排名是词汇法： 锁定 Arythea 完成， Arythea 引擎得分， 机械成功， 然后是伤害效率。 这让主场景结果保持初级， 并暴露专业回归。 如果其中任何一个是真实的， 候选人会与当前冠军相比， 关闭锁定的大门 :

- 核心完成率下降5个百分点以上；
- 核心平均引擎得分下降2分以上；或
- 它损失了55%以上的成对的冰冻病例。

升级是明确的：更新`baselines.json` 只有在完全相同hash的运行通过审查后才能进行. Random和v13即使在冠军改变时仍为固定锚.

<a id="adaptive-curriculum"></a>

## 适应性课程

只有机械桶才有资格参赛；被搁置的全场比赛种子从未被插入训练中. Buckets在40-70%的成功波段获得最大重量.
十分坚硬和熟练的桶保留了10%的优先级，防止无法完成的任务消耗整个运行，防止被遗忘的技能消失。
由此产生的分配在有界限的、可复制的块中互开，每个相位都使早期的零假截断功能失效。
