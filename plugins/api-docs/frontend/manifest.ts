import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const apiDocsManifest = {
  id: "api-docs",
  version: "1.0.0",
  required: false,
  dependencies: ["platform", "identity"],
  routes: [
    { id: "api-docs", label: "apiDocs", permission: "platform:api-docs:access", accessScope: "global", global: true, group: "operations", order: 20 },
  ],
} as const satisfies FrontendModuleManifest;
