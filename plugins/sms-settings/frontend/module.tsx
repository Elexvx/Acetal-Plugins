import type { FrontendModule } from "@/platform/modules/types";
import { lazy } from "react";
import { smsSettingsManifest } from "./manifest";

const SmsPage = lazy(() => import("./sms-page").then(({ SmsPage }) => ({ default: SmsPage })));

export const smsSettingsFrontendModule = {
  ...smsSettingsManifest,
  pages: {
    sms: (context) => (
      <SmsPage
        canWrite={!context.readOnlyPreview && context.hasRouteOperation("sms", "update")}
        canTest={!context.readOnlyPreview && context.hasRouteOperation("sms", "test")}
        onSaved={context.embedded?.onSaved}
      />
    ),
  },
} satisfies FrontendModule;
