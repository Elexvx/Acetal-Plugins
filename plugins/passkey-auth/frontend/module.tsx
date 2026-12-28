import type { FrontendModule } from "@/platform/modules/types";
import { lazy } from "react";
import { passkeyAuthManifest } from "./manifest";

const PasskeyPage = lazy(() => import("./passkey-page").then(({ PasskeyPage }) => ({ default: PasskeyPage })));

export const passkeyAuthFrontendModule = {
  ...passkeyAuthManifest,
  pages: {
    passkey: (context) => (
      <PasskeyPage
        canWrite={!context.readOnlyPreview && context.hasRouteOperation("passkey", "update")}
        onSaved={context.embedded?.onSaved}
      />
    ),
  },
} satisfies FrontendModule;
