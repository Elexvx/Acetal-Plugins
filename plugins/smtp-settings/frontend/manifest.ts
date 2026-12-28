import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const smtpSettingsManifest = {
  id: "smtp-settings",
  version: "1.0.0",
  required: false,
  dependencies: ["settings", "communication"],
  routes: [
    {
      id: "smtp",
      label: "smtpSettings",
      permission: "platform:smtp:access",
      accessScope: "global",
      operations: {
        update: "platform:smtp:update",
        test: "platform:smtp:test",
      },
      global: true,
      group: "communication",
      order: 25,
    },
  ],
} as const satisfies FrontendModuleManifest;
