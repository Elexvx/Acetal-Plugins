import type { FrontendModuleManifest } from "@/platform/modules/types";

export const wechatPayManifest = {
  id: "wechat-pay",
  version: "1.1.0",
  required: false,
  dependencies: ["platform", "payment-core"],
  routes: [
    {
      id: "wechat-pay-settings",
      label: "wechatPay",
      permission: "platform:wechat-pay:settings-access",
      accessScope: "global",
      operations: {
        update: "platform:wechat-pay:settings-update",
      },
      global: true,
      group: "payments",
      order: 40,
    },
  ],
} as const satisfies FrontendModuleManifest;
