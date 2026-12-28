import type { FrontendModule } from "@/platform/modules/types";
import { communicationManifest } from "./manifest";
import { lazy } from "react";
import { RouteTabs, type RouteTab } from "@/platform/components/route-tabs";

const InAppDeliveryPage = lazy(() => import("./in-app-delivery-page").then(({ InAppDeliveryPage }) => ({ default: InAppDeliveryPage })));
const MailDeliveryPage = lazy(() => import("./mail-delivery-page").then(({ MailDeliveryPage }) => ({ default: MailDeliveryPage })));
const SmsDeliveryPage = lazy(() => import("./sms-delivery-page").then(({ SmsDeliveryPage }) => ({ default: SmsDeliveryPage })));

function DeliveryTabs({ hasRouteAccess, hasRouteOperation }: { hasRouteAccess: (routeId: string) => boolean; hasRouteOperation: (routeId: string, actionId: string) => boolean }) {
  const tabs: RouteTab[] = [];
  if (hasRouteAccess("notifications")) {
    tabs.push({ key: "in-app-deliveries", path: "/dashboard/mail-deliveries", label: "inAppDeliveries", children: <InAppDeliveryPage /> });
  }
  if (hasRouteAccess("mail-deliveries")) {
    tabs.push({ key: "mail-deliveries", path: "/dashboard/mail-deliveries", label: "mailDeliveries", children: <MailDeliveryPage /> });
  }
  if (hasRouteOperation("mail-deliveries", "smsAccess")) {
    tabs.push({ key: "sms-deliveries", path: "/dashboard/mail-deliveries", label: "smsDeliveries", children: <SmsDeliveryPage /> });
  }
  return <RouteTabs tabs={tabs} />;
}

export const communicationFrontendModule = {
  ...communicationManifest,
  pages: {
    "mail-deliveries": ({ hasRouteAccess, hasRouteOperation }) => <DeliveryTabs hasRouteAccess={hasRouteAccess} hasRouteOperation={hasRouteOperation} />,
  },
} satisfies FrontendModule;
