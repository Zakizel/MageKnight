> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/terraform/environments/dev/README.md)

<a id="development-terraform-environment"></a>

# Terraform 开发环境

创建开发Cloudflare/R2资源，并可选择开发Hetzner应用服务器.

首先应用 `../../bootstrap/cloudflare-token`。此环境读取
Cloudflare 靴子堆栈本地Terraform 状态的提供方代币.
这种环境不需要`CLOUDFLARE_API_TOKEN`。

远程状态 :

- 国家桶： `mageknight-terraform-state`
- 后端配置模板： `backend.hcl.example`
- 在`terraform init -migrate-state`之前需要由仪表板生成的R2 S3 API证书.

默认 :

- 应用： `dev.mageknightdigital.app`
- API: `api-dev.mageknightdigital.app`
- 资产： `assets-dev.mageknightdigital.app`
- R2桶：`mageknight-assets-dev`
