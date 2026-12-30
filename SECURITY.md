# Security Policy

## 支持范围

| 仓库 / 资产 | 支持状态 |
| --- | --- |
| `main` 分支源码 | 支持安全更新 |
| `plugin-marketplace` 最新签名 Release | 支持完整性校验与安全修复 |

## 报告安全漏洞

如果你发现了任一插件、签名脚本或市场分发流程中的安全漏洞，**请勿通过公开 Issue 或 PR 披露细节**。

请通过以下渠道私密联系维护团队：

1. **GitHub 私密漏洞报告**：前往本仓库 **Security → Advisories → Report a vulnerability** 提交。
2. **邮件联系**：发送至 `elexvx@elexvx.com`，标题注明 `[Security] Acetal-Plugins - <插件ID/说明>`。

## 供应链安全说明

- `catalog.json` 采用离线 **Ed25519** 签名校验（`catalog.json.sig`）。
- 每个插件包 `*.acetal-plugin.zip` 采用 **SHA-256** 完整性校验。
- 严禁在插件源码、测试或 Issue/PR 中提交任何真实密钥、商户证书、私钥或生产凭据。
