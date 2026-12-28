import type { FrontendModuleManifest } from "../../../apps/web/src/platform/modules/types.ts";

export const phoneAuthManifest = {
  id: "phone-auth",
  version: "1.0.0",
  required: false,
  dependencies: ["identity", "settings", "sms-settings"],
  routes: [],
} as const satisfies FrontendModuleManifest;
