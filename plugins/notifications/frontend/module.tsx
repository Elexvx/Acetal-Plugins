import type { FrontendModule, FrontendPageContext } from "@/platform/modules/types";
import { lazy } from "react";
import { RouteTabs, type RouteTab } from "@/platform/components/route-tabs";
import { EmbeddedFrontendPage, useFrontendRouteAvailable } from "@/platform/modules/embedded-page";
import { notificationsManifest } from "./manifest";
import { NotificationsButton } from "./notifications-button";

const AdminNotificationsPage = lazy(() =>
  import("./admin-notifications-page").then(({ AdminNotificationsPage }) => ({ default: AdminNotificationsPage })),
);

function MessageChannelsTabs({ context }: { context: FrontendPageContext }) {
  const smtpAvailable = useFrontendRouteAvailable("smtp", context);
  const smsAvailable = useFrontendRouteAvailable("sms", context);
  const canCreate = context.hasOperation("create");
  const canTraceEvents = context.hasGlobal("platform:event-outbox:access");
  const canTraceOperations = context.hasGlobal("platform:audit:access");

  const tabs: RouteTab[] = [
    {
      key: "notifications",
      path: "/dashboard/notifications",
      label: "notificationChannelInApp",
      children: (
        <AdminNotificationsPage
          canCreate={canCreate}
          canTraceEvents={canTraceEvents}
          canTraceOperations={canTraceOperations}
        />
      ),
    },
  ];
  if (smtpAvailable) {
    tabs.push({
      key: "smtp",
      path: "/dashboard/notifications",
      label: "smtpSettings",
      children: <EmbeddedFrontendPage routeId="smtp" context={context} />,
    });
  }
  if (smsAvailable) {
    tabs.push({
      key: "sms",
      path: "/dashboard/notifications",
      label: "smsSettings",
      children: <EmbeddedFrontendPage routeId="sms" context={context} />,
    });
  }
  return <RouteTabs preserveContent tabs={tabs} />;
}

export const notificationsFrontendModule = {
  ...notificationsManifest,
  workspaceActions: [{ id: "inbox", component: NotificationsButton }],
  pages: {
    notifications: (context) => <MessageChannelsTabs context={context} />,
  },
} satisfies FrontendModule;
