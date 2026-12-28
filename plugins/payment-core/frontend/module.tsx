import { lazy } from "react";
import type { FrontendModule } from "@/platform/modules/types";
import { PaymentChannelWorkbench } from "../../sdk/frontend/payment-channel-workbench";
import { paymentCoreManifest } from "./manifest";
import { paymentCoreMessages } from "./messages";

const AccountPaymentsPage = lazy(() =>
  import("./account-payments-page").then(module => ({ default: module.AccountPaymentsPage })),
);

function permissions(hasOperation: (actionId: string) => boolean) {
  return {
    canRead: true,
    canUpdateSettings: false,
    canCreateOrders: hasOperation("create"),
    canManageOrders: hasOperation("manage"),
    canRefund: hasOperation("refund"),
  };
}

export const paymentCoreFrontendModule = {
  ...paymentCoreManifest,
  pages: {
    "payment-core-orders": ({ hasOperation, readOnlyPreview }) => (
      <PaymentChannelWorkbench
        section="orders"
        translations={paymentCoreMessages}
        subjectMaxLength={127}
        {...permissions(hasOperation)}
        readOnlyPreview={readOnlyPreview}
      />
    ),
    "my-payments": ({ readOnlyPreview }) => (
      <AccountPaymentsPage readOnlyPreview={readOnlyPreview} />
    ),
  },
} satisfies FrontendModule;
