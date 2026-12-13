> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/.claude/skills/vm-status/SKILL.md)

```yaml
name: vm-status
description: "Check Hetzner VM sweep status: games completed, errors/bugs with seeds, max fame leaderboard. Use when user asks about VM status, sweep progress, bugs, or fame."
user-invocable: true
```

<a id="check-vm-sweep-status"></a>

# 检查 VM 扫描状态

SSH进入Hetzner VM,并报告当前扫荡的进展，错误，和名人领导板.

<a id="what-is-the-vm"></a>

## 什么是VM吗？

A 类 Hetzner 云头 VPS (CPX11, 2 vCPU, 2GB 单曲 RAM, 40GB 磁盘)运行 Mage Knight 游戏服务器和连续的 1M 游戏随机扫描。它自动从 `main` 每5分钟一次通过Cron(`/root/auto-deploy.sh`) 扫荡扮演着模糊的角色——用随机动作击打游戏引擎寻找 validator/validActions 不匹配和其他边缘大小写错误 。

基础设施的定义在`terraform/hetzner-mage-knight/`(Terraform+云-init)中.

<a id="vm-details"></a>

## VM 细节

- ** IP **: `178.156.209.72`(也可通过`terraform output`在`terraform/hetzner-mage-knight/`中查阅).
- **SSH**: `ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no root@178.156.209.72`
- **清扫日志**: `/tmp/sweep-1M.log`
- **摘要文件**: `/root/MageKnight/packages/python-sdk/sim-artifacts/run_summary.ndjson`
- **部署日志**: `/var/log/mage-knight-deploy.log`

<a id="workflow"></a>

## 工作流程

<a id="1-check-sweep-is-running-and-get-basic-stats"></a>

### 1. 检查扫描正在进行，并获得基本数据

```bash
ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no root@178.156.209.72 '
echo "=== Deploy ==="
tail -2 /var/log/mage-knight-deploy.log 2>/dev/null

echo ""
echo "=== tmux ==="
tmux ls 2>/dev/null || echo "no tmux session (sweep not running!)"

echo ""
echo "=== Games completed ==="
wc -l /root/MageKnight/packages/python-sdk/sim-artifacts/run_summary.ndjson 2>/dev/null || echo "no summary file"
'
```

<a id="2-get-all-unique-errors-with-counts"></a>

### 2. 获得所有独特的错误和计数

```bash
ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no root@178.156.209.72 '
grep "FAIL" /tmp/sweep-1M.log | sed "s/.*reason=//" | sort | uniq -c | sort -rn
'
```

对于每个独特的错误，也获得一个示例种子：

```bash
ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no root@178.156.209.72 '
grep "FAIL" /tmp/sweep-1M.log
'
```

<a id="3-get-fame-leaderboard"></a>

### 3. 获得名人榜

```bash
ssh -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no root@178.156.209.72 'cd /root/MageKnight/packages/python-sdk && python3 -c "
import json
top = []
with open(\"sim-artifacts/run_summary.ndjson\") as f:
    for line in f:
        r = json.loads(line)
        top.append((r[\"max_fame\"], r[\"seed\"], r[\"steps\"], r[\"fame_by_player\"]))
top.sort(key=lambda x: -x[0])
total = len(top)
nz = sum(1 for f, _, _, _ in top if f > 0)
print(f\"Total games: {total}\")
print(f\"Games with fame>0: {nz} ({100*nz/total:.1f}%)\")
print()
print(f\"Top 10:\")
for fame, seed, steps, by_player in top[:10]:
    print(f\"  fame={fame}  seed={seed}  steps={steps}  {by_player}\")
"'
```

<a id="report-format"></a>

## 报表格式

成果如下：

```
## VM Sweep Status

**Commit**: <sha from deploy log>
**Deployed**: <timestamp from deploy log>
**Sweep**: running/not running
**Games completed**: N

### Errors (X total failures)

| Bug | Count | Example Seed |
|-----|-------|-------------|
| <error message> | N | <seed> |

(or "No errors!" if clean)

### Fame Leaderboard (top 5)

| Rank | Fame | Seed | Steps | Players |
|------|------|------|-------|---------|
| 1 | N | <seed> | N | <fame_by_player> |

**Games with fame > 0**: N/total (X.X%)
```

<a id="notes"></a>

## 页:1

- 如果扫描未运行( 没有 tmux 会话), 提醒用户
- 如果摘要文件不存在， 部署可能只是清理了它—— 注意这个
- 断开连接错误通常来自服务器在部署时重新启动，而非真正的错误
- 有趣的错误是`invariant_failure` 结果， 其中validActions 与验证器有分歧
