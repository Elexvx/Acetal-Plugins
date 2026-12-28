import type { FrontendModuleManifest } from "@/platform/modules/types";

export const tencentCosManifest = {
  id: "tencent-cos",
  version: "1.0.0",
  required: false,
  dependencies: ["platform", "files"],
  routes: [
    {
      id: "tencent-cos-settings",
      label: "腾讯云 COS",
      permission: "platform:tencent-cos:access",
      accessScope: "global",
      operations: {
        update: "platform:tencent-cos:update",
        test: "platform:tencent-cos:test",
      },
      global: true,
      group: "content-management",
      order: 32,
    },
  ],
} as const satisfies FrontendModuleManifest;
