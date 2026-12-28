import type { FrontendModule } from "@/platform/modules/types";
import { lazy } from "react";
import { wechatAuthManifest } from "./manifest";

const WechatPage = lazy(() => import("./wechat-page").then(({ WechatPage }) => ({ default: WechatPage })));

export const wechatAuthFrontendModule = {
  ...wechatAuthManifest,
  pages: {
    wechat: (context) => (
      <WechatPage
        canWrite={!context.readOnlyPreview && context.hasRouteOperation("wechat", "update")}
        onSaved={context.embedded?.onSaved}
      />
    ),
  },
} satisfies FrontendModule;
