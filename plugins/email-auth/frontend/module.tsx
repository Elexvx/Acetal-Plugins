import type { FrontendModule } from "@/platform/modules/types";
import { emailAuthManifest } from "./manifest";

export const emailAuthFrontendModule = {
  ...emailAuthManifest,
  pages: {},
} satisfies FrontendModule;
