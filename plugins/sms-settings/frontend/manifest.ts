import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const smsSettingsManifest = {
  id: "sms-settings",
  version: "1.0.0",
  required: false,
  dependencies: ["settings", "communication"],
  routes: [
    {
      id: "sms",
      label: "smsSettings",
      permission: "platform:sms:access",
      accessScope: "global",
      operations: {
        update: "platform:sms:update",
        test: "platform:sms:test",
      },
      global: true,
      group: "communication",
      order: 30,
    },
  ],
} as const satisfies FrontendModuleManifest;
