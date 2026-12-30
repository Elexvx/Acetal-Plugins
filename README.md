<h1 align="center">Acetal Plugins</h1>

<p align="center">
  Acetal 官方独立可选插件仓库与签名应用市场（共 29 个扩展插件）<br />
  <code>Ed25519 + SHA-256</code> · <code>29 Extensions</code> · <code>Hot-Pluggable</code>
</p>

<p align="center">
  <a href="https://github.com/Elexvx/Acetal">Acetal 主仓库</a> ·
  <a href="#插件目录共-29-个">插件目录</a> ·
  <a href="#安全与防篡改机制">安全机制</a> ·
  <a href="#宿主系统对接配置">对接配置</a> ·
  <a href="CONTRIBUTING.md">参与贡献</a> ·
  <a href="SECURITY.md">安全策略</a>
</p>

Acetal 主系统保持微内核架构（仅内置核心控制台），其余 29 个可选扩展插件全部托管在本仓库，支持在 Acetal 后台按需下载、热插拔安装与依赖自动解析。

## 插件目录（共 29 个）

### 安全与认证（6）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`mfa`](plugins/mfa) | 多因素认证（TOTP 动态口令、恢复码与二次验证策略） | 无 |
| [`passkey-auth`](plugins/passkey-auth) | Passkey / WebAuthn 无密码生物识别登录 | 无 |
| [`email-auth`](plugins/email-auth) | 邮箱验证码登录与账号邮箱验证通道 | 无 |
| [`phone-auth`](plugins/phone-auth) | 手机短信验证码登录与账号手机号验证通道 | 无 |
| [`wechat-auth`](plugins/wechat-auth) | 微信 OAuth / 扫码登录接入 | 无 |
| [`sensitive-words`](plugins/sensitive-words) | 敏感词库管理与文本内容合规过滤 | 无 |

### AI 与智能能力（2）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`ai`](plugins/ai) | 多模型 AI 对话、模型自动发现、会话历史与分享工作台 | 无 |
| [`diffuse-avatar`](plugins/diffuse-avatar) | 基于 AI 的用户头像生成扩展 | 无 |

### 支付与交易（3）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`payment-core`](plugins/payment-core) | 统一支付核心引擎（订单、流水、异步回调与渠道抽象） | 无 |
| [`alipay-pay`](plugins/alipay-pay) | 支付宝支付与退款渠道插件 | `payment-core` |
| [`wechat-pay`](plugins/wechat-pay) | 微信支付与退款渠道插件 | `payment-core` |

### 对象存储（4）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`aliyun-oss`](plugins/aliyun-oss) | 阿里云 OSS 对象存储驱动 | 无 |
| [`tencent-cos`](plugins/tencent-cos) | 腾讯云 COS 对象存储驱动 | 无 |
| [`aws-s3`](plugins/aws-s3) | AWS S3 及 S3 兼容协议对象存储驱动 | 无 |
| [`minio-storage`](plugins/minio-storage) | MinIO 私有化对象存储驱动 | 无 |

### 文件与网盘（3）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`file-console`](plugins/file-console) | 全局文件管理、存储配额与审计控制台 | 无 |
| [`file-retention`](plugins/file-retention) | 文件生命周期、归档与自动过期清理策略 | 无 |
| [`personal-files`](plugins/personal-files) | 个人网盘与私有文件空间 | 无 |

### 消息与通知（4）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`smtp-settings`](plugins/smtp-settings) | SMTP 邮件服务器配置与发信测试 | 无 |
| [`sms-settings`](plugins/sms-settings) | 短信服务商配置与通道管理 | 无 |
| [`delivery-console`](plugins/delivery-console) | 邮件与短信投递队列、失败重试与发送日志控制台 | 无 |
| [`notifications`](plugins/notifications) | 站内消息通知中心与管理员广播 | 无 |

### 运维与可观测性（4）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`monitoring`](plugins/monitoring) | 系统运行指标、健康状态与监控大盘 | 无 |
| [`api-docs`](plugins/api-docs) | OpenAPI / Swagger 在线接口文档中心 | 无 |
| [`event-console`](plugins/event-console) | 平台领域事件追踪与异步事件排查台 | 无 |
| [`cluster-runtime`](plugins/cluster-runtime) | 多节点集群运行时状态与分布式协同视图 | 无 |

### 组织与协作（3）

| 插件 ID | 功能说明 | 前置依赖 |
| --- | --- | --- |
| [`organizations`](plugins/organizations) | 多组织 / 部门层级架构与成员归属管理 | 无 |
| [`localization`](plugins/localization) | 多语言词条维护、动态翻译与国际化管理 | 无 |
| [`feedback`](plugins/feedback) | 用户问题反馈收集、工单跟踪与回复 | 无 |

## 安全与防篡改机制

- **目录签名校验（Ed25519）**：Release 中的 `catalog.json` 附带离线签名文件 `catalog.json.sig`，Acetal 服务端拉取目录前强制使用固定公钥验签，防止中间人或仓库异常篡改目录。
- **插件包完整性校验（SHA-256）**：下载每个 `*.acetal-plugin.zip` 后，强制比对实际字节哈希与已签名 `catalog.json` 中记录的 `sha256`，不一致立即拒绝导入。
- **网络与 SSRF 防护**：宿主端仅允许 HTTPS 远程市场地址，并拦截内网、回环及云元数据 IP 与跨源恶意重定向。
- **CI 持续验签**：每次提交自动校验全部 `plugin.json` 清单，并对线上 `plugin-marketplace` Release 执行 Ed25519 验签与资产完整性检查。

## 宿主系统对接配置

在 Acetal 主系统的 `application.yml` 中配置本仓库作为远程应用市场：

```yaml
acetal:
  plugins:
    marketplace:
      github-repo: Elexvx/Acetal-Plugins
      github-release-tag: plugin-marketplace
      github-catalog-asset: catalog.json
      require-signature: true
      public-key: MCowBQYDK2VwAyEAwVj7u9WZYHGjZkfLO2bkqhx+XHeJHQgK7cacCUicpnc=
```

## 仓库结构

- `plugins/` — 29 个可选扩展插件源码与清单（`plugin.json`）
- `scripts/build-plugin-marketplace.mjs` — 生成 `catalog.json`、`catalog.json.sig` 与 Release 资产包的构建脚本
- `.github/workflows/plugin-marketplace.yml` — 插件清单校验与线上签名 Release 完整性验证流水线

## 参与贡献与社区

- 贡献规范见 [CONTRIBUTING.md](CONTRIBUTING.md)，安全漏洞请遵循 [SECURITY.md](SECURITY.md) 私密上报，社区准则见 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。
- 宿主平台问题请前往 [`Elexvx/Acetal`](https://github.com/Elexvx/Acetal)。
