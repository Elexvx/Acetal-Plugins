import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const passkeyAuthManifest = {
  id: "passkey-auth",
  version: "1.0.0",
  required: false,
  dependencies: ["identity", "settings"],
  routes: [
    {
      id: "passkey",
      label: "passkeySettings",
      permission: "platform:security:passkey-access",
      accessScope: "global",
      operations: {
        update: "platform:security:passkey-update",
      },
      group: "user-management",
      order: 62,
    },
  ],
} as const satisfies FrontendModuleManifest;
