> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/terraform/environments/prod/README.md)

<a id="production-terraform-environment"></a>

# Terraform 生产环境

创建生产Cloudflare/R2资源，并可选择生产Hetzner应用服务器.

应用流程 :

1. 先应用`../../bootstrap/cloudflare-token`.
2. 填 `terraform.tfvars` (中文(简体) ).
3. 与`app_origin_ipv4 = null`和`api_origin_ipv4 = null`一起应用.
4. 将资产上传至 `mageknight/v1/assets/...` 与 `scripts/publish-assets-r2.sh` 。

Cloudflare 供应商从靴子堆栈的本地读取其代币
Terraform state. `CLOUDFLARE_API_TOKEN` 环境不需要.

当前生产产出：

- 应用：`https://play.mageknightdigital.app`
- API 健康：`https://api.mageknightdigital.app/health`
- 资产基础：`https://assets.mageknightdigital.app/mageknight/v1/assets`

远程状态 :

- 国家桶： `mageknight-terraform-state`
- 后端配置模板： `backend.hcl.example`
- 在`terraform init -migrate-state`之前需要由仪表板生成的R2 S3 API证书.
