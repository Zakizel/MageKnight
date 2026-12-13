# Terraform 部署流程

> [英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/terraform/README.md)

目录按模块和环境组织。

- `bootstrap/cloudflare-token/` 用权限较高的短期初始化令牌创建各环境使用的限权 Cloudflare 令牌。
- `modules/cloudflare_site/` 管理 Cloudflare DNS、R2 资源桶和自定义域名。
- `modules/hetzner_app/` 管理 Hetzner 应用虚拟机，通过 Caddy 为客户端和 `mk-server` 提供服务。
- `environments/dev/` 和 `environments/prod/` 用这些模块创建开发和生产实例。

带真实参数的 `terraform.tfvars`、`backend.hcl`、状态文件和执行计划均在 Git 忽略列表内，应留在本地。普通环境从初始化模块的本地状态文件读取 Cloudflare Provider 令牌。这个文件包含生成的令牌值，应按密钥备份。

<a id="apply-order-for-a-fresh-account"></a>

## 新账号初始化顺序

<a id="step-0--create-the-terraform-state-bucket-one-time-manual"></a>

### 第 0 步　手动创建状态桶

Terraform 在初始化后端之前需要现成的状态存储，所以用 Wrangler 一次性建立 R2 桶。

```bash
bunx wrangler r2 bucket create mageknight-terraform-state
```

R2 默认以 AES-256 加密静态数据。然后为 Terraform 创建一个只针对这个桶的读写令牌。

1. 在 Cloudflare 控制台进入 R2，打开 **Manage R2 API Tokens** 并选 **Create API Token**。
2. 选择 **Object Read & Write**，作用范围设为 `mageknight-terraform-state`。
3. 保存只显示一次的 **Access Key ID** 和 **Secret Access Key**。

每个环境都要复制示例生成 `backend.hcl`，再填入相应凭据。

```bash
cp terraform/environments/prod/backend.hcl.example terraform/environments/prod/backend.hcl
# edit backend.hcl — fill in access_key and secret_key
```

<a id="step-1--bootstrap-the-cloudflare-token"></a>

### 第 1 步　初始化 Cloudflare 令牌

```bash
TF_VAR_cloudflare_bootstrap_api_token=<short-lived-token-with-account-api-tokens-write> \
  terraform -chdir=terraform/bootstrap/cloudflare-token apply
```

命令会写入本地 `bootstrap/cloudflare-token/terraform.tfstate`。把这个文件安全备份，然后在 Cloudflare 控制台撤销此次使用的短期初始化令牌。

<a id="step-2--initialize-an-environment-with-remote-state"></a>

### 第 2 步　使用远程状态初始化环境

```bash
terraform -chdir=terraform/environments/prod init \
  -backend-config=backend.hcl
```

已有本地状态时，选择迁移模式。

```bash
terraform -chdir=terraform/environments/prod init \
  -backend-config=backend.hcl \
  -migrate-state
```

确认远程迁移成功后，按原文清理已迁移的本地状态、备份和旧计划。

```bash
rm terraform/environments/prod/terraform.tfstate \
   terraform/environments/prod/terraform.tfstate.backup \
   terraform/environments/prod/tfplan*
```

<a id="step-3--apply"></a>

### 第 3 步　应用配置

```bash
terraform -chdir=terraform/environments/prod apply \
  -var-file=terraform.tfvars
```

<a id="step-4--upload-the-first-asset-pack"></a>

### 第 4 步　上传首个资源包

```bash
source ~/.zshrc
scripts/publish-assets-r2.sh
```

<a id="assets"></a>

## 资源

上游生产资源地址如下。若要发布到其他环境或版本，可设置 `R2_BUCKET`、`R2_PREFIX` 或 `ASSETS_DIR`。

```text
https://assets.mageknightdigital.app/mageknight/v1/assets
```

<a id="day-to-day-applies"></a>

## 日常变更

先生成并检查计划，再应用该计划。

```bash
terraform -chdir=terraform/environments/prod plan \
  -backend-config=backend.hcl \
  -var-file=terraform.tfvars \
  -out=tfplan

terraform -chdir=terraform/environments/prod apply tfplan
```

<a id="chicken-and-egg-qa"></a>

## 初始化常见问题

**为什么状态桶要先手动创建？** Terraform 本身需要存储状态。用 Terraform 先管理自己的唯一状态桶会形成循环依赖，手动创建一次即可解决。

**状态桶是否加密？** R2 默认用 AES-256 加密存放的对象。这个桶是私有的，由限权 API 令牌读写。

**如何处理初始化状态文件？** `bootstrap/cloudflare-token/terraform.tfstate` 位于本地磁盘，含长期使用的 Cloudflare API 令牌。应放在仓库之外并加密备份，通常只有轮换令牌时需要更新。
