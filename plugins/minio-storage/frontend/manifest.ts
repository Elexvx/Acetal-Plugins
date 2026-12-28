import type { FrontendModuleManifest } from "@/platform/modules/types";

export const minioStorageManifest = {
  id: "minio-storage",
  version: "1.0.0",
  required: false,
  dependencies: ["platform", "files"],
  routes: [
    {
      id: "minio-storage-settings",
      label: "MinIO 存储",
      permission: "platform:minio-storage:access",
      accessScope: "global",
      operations: {
        update: "platform:minio-storage:update",
        test: "platform:minio-storage:test",
      },
      global: true,
      group: "content-management",
      order: 34,
    },
  ],
} as const satisfies FrontendModuleManifest;
