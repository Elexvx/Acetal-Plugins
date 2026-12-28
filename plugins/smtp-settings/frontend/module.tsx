import type { FrontendModule } from "@/platform/modules/types";
import { lazy } from "react";
import { smtpSettingsManifest } from "./manifest";

const SmtpPage = lazy(() => import("./smtp-page").then(({ SmtpPage }) => ({ default: SmtpPage })));

export const smtpSettingsFrontendModule = {
  ...smtpSettingsManifest,
  pages: {
    smtp: (context) => (
      <SmtpPage
        canWrite={!context.readOnlyPreview && context.hasRouteOperation("smtp", "update")}
        canTest={!context.readOnlyPreview && context.hasRouteOperation("smtp", "test")}
        onSaved={context.embedded?.onSaved}
      />
    ),
  },
} satisfies FrontendModule;
