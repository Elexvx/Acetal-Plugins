import type { FrontendModuleManifest } from "@/platform/modules/types";

export const alipayPayManifest = {
  id: "alipay-pay",
  version: "1.1.0",
  required: false,
  dependencies: ["platform", "payment-core"],
  routes: [
    {
      id: "alipay-pay-settings",
      label: "alipayPay",
      permission: "platform:alipay-pay:settings-access",
      accessScope: "global",
      operations: {
        update: "platform:alipay-pay:settings-update",
      },
      global: true,
      group: "payments",
      order: 50,
    },
  ],
} as const satisfies FrontendModuleManifest;
