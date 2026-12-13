> [查看英文原文](https://github.com/Zakizel/MageKnight/blob/592957bbc93ff729384809eceba402f726dcbb87/terraform/bootstrap/cloudflare-token/README.md)

<a id="cloudflare-token-bootstrap"></a>

# Cloudflare 令牌初始化

这堆薄荷薄荷是普通人使用的缩放镜 Cloudflare API 令牌
Terraform 环境。

它需要一个短命的靴子标志与`Account API Tokens Write`。
在此堆栈应用后， 普通环境会读取从此堆栈的 Terraform 状态生成的令牌 。 撤销靴子陷阱令牌 。

生成的令牌可以 :

- 在Cloudflare 账户中管理 R2 桶
- 改为`mageknightdigital.app`区
- 管理DNS区记录`mageknightdigital.app`

应用 :

```bash
export TF_VAR_cloudflare_bootstrap_api_token=...
terraform init
terraform apply
```

Terraform 此堆栈的状态包含生成的符值，必须作为秘密材料处理.
