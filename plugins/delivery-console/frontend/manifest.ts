import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

/** Optional management pages; identity sender ports remain in communication. */
export const communicationManifest = {
  id: "delivery-console",
  version: "1.0.0",
  required: false,
  dependencies: ["platform", "communication"],
  routes: [
    {
      id: "mail-deliveries",
      label: "deliveryRecords",
      tabLabel: "mailDeliveries",
      permission: "platform:mail-deliveries:access",
      accessScope: "global",
      operations: {
        smsAccess: "platform:mail-deliveries:sms-access",
      },
      group: "communication",
      order: 40,
    },
  ],
} as const satisfies FrontendModuleManifest;
