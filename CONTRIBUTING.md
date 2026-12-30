# Contributing to Acetal Plugins

感谢参与 **Acetal-Plugins** 可选插件生态的维护与开发。

## 提交 Issue

- **插件缺陷**：使用 [插件 Bug 报告模板](.github/ISSUE_TEMPLATE/bug_report.yml)，注明插件 ID、版本号及宿主 Acetal 版本。
- **新插件 / 功能建议**：使用 [新插件 / 功能建议模板](.github/ISSUE_TEMPLATE/plugin_request.yml)。
- **使用或开发提问**：使用 [提问模板](.github/ISSUE_TEMPLATE/question.yml)。
- **安全漏洞**：请勿公开披露，参见 [SECURITY.md](SECURITY.md)。

## 插件目录结构约定

每个插件位于 `plugins/<plugin-id>/` 下，通常包含：

- `plugin.json`：插件清单（ID、版本、权限组、路由、API 规则、依赖声明等）
- `backend/`：Java 25 插件后端实现与测试（包名统一为 `com.acetal.*`）
- `frontend/`：可选前端动态模块入口
- `migrations/`：可选独立前向 SQL 初始化脚本（与宿主数据库迁移历史表隔离）

## 提交 Pull Request 流程

1. 从 `main` 分支创建工作分支，改动聚焦于单个插件或明确主题。
2. 确认所有包名、类引用均遵循 `com.acetal.*` 规范，不包含未脱敏密钥、Token 或本地缓存文件。
3. 确认已通过 `.github/workflows/plugin-marketplace.yml` 校验（`plugin.json` 合法性及签名 Release 完整性）。
4. 发布市场资产（`catalog.json` / `catalog.json.sig` / `*.acetal-plugin.zip`）需由维护者使用离线 Ed25519 私钥签名，切勿将私钥提交至仓库。
