import type { FrontendModuleManifest } from "@/platform/modules/types";

export const aliyunOssManifest = {
  id: "aliyun-oss",
  version: "1.0.0",
  required: false,
  dependencies: ["platform", "files"],
  routes: [
    {
      id: "aliyun-oss-settings",
      label: "阿里云 OSS",
      permission: "platform:aliyun-oss:access",
      accessScope: "global",
      operations: {
        update: "platform:aliyun-oss:update",
        test: "platform:aliyun-oss:test",
      },
      global: true,
      group: "content-management",
      order: 31,
    },
  ],
} as const satisfies FrontendModuleManifest;
