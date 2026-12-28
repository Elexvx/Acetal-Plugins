import type { FrontendModule } from "@/platform/modules/types";
import { phoneAuthManifest } from "./manifest";

export const phoneAuthFrontendModule = {
  ...phoneAuthManifest,
  pages: {},
} satisfies FrontendModule;
