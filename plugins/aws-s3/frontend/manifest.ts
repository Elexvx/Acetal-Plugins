import type { FrontendModuleManifest } from "@/platform/modules/types";

export const awsS3Manifest = {
  id: "aws-s3",
  version: "1.0.0",
  required: false,
  dependencies: ["platform", "files"],
  routes: [
    {
      id: "aws-s3-settings",
      label: "AWS S3",
      permission: "platform:aws-s3:access",
      accessScope: "global",
      operations: {
        update: "platform:aws-s3:update",
        test: "platform:aws-s3:test",
      },
      global: true,
      group: "content-management",
      order: 33,
    },
  ],
} as const satisfies FrontendModuleManifest;
