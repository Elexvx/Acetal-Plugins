import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const organizationsManifest = {
  id: "organizations",
  version: "1.0.0",
  required: false,
  dependencies: ["identity", "platform"],
  routes: [
    {
      id: "organizations",
      label: "organizations",
      permission: "platform:organizations:access",
      accessScope: "scoped",
      operations: {
        create: "platform:organizations:create",
        update: "platform:organizations:update",
        delete: "platform:organizations:delete",
      },
      group: "user-management",
      order: 40,
    },
  ],
} as const satisfies FrontendModuleManifest;
