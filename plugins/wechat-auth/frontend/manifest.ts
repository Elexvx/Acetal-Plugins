import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const wechatAuthManifest = {
  id: "wechat-auth",
  version: "1.0.0",
  required: false,
  dependencies: ["identity", "settings"],
  routes: [
    {
      id: "wechat",
      label: "wechatSettings",
      permission: "platform:security:wechat-access",
      accessScope: "global",
      operations: {
        update: "platform:security:wechat-update",
      },
      group: "user-management",
      order: 64,
    },
  ],
} as const satisfies FrontendModuleManifest;
