import type { FrontendModule } from "@/platform/modules/types";
import { apiDocsManifest } from "./manifest";
import { lazy } from "react";

const ApiDocsPage = lazy(() => import("./api-docs-page").then(({ ApiDocsPage }) => ({ default: ApiDocsPage })));

export const apiDocsFrontendModule = {
  ...apiDocsManifest,
  pages: {
    "api-docs": () => <ApiDocsPage />,
  },
} satisfies FrontendModule;
