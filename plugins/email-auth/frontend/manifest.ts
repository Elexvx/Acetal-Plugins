import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const emailAuthManifest = {
  id: "email-auth",
  version: "1.0.0",
  required: false,
  dependencies: ["identity", "settings", "smtp-settings"],
  routes: [],
} as const satisfies FrontendModuleManifest;
