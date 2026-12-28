import type { FrontendModule } from "@/platform/modules/types";
import { organizationsManifest } from "./manifest";
import { lazy } from "react";

const OrganizationsPage = lazy(() => import("./organizations-page").then(({ OrganizationsPage }) => ({ default: OrganizationsPage })));

export const organizationsFrontendModule = {
  ...organizationsManifest,
  pages: {
    organizations: ({ hasRouteOperation, readOnlyPreview }) => (
      <OrganizationsPage
        canCreate={hasRouteOperation("organizations", "create")}
        canUpdate={hasRouteOperation("organizations", "update")}
        canDelete={hasRouteOperation("organizations", "delete")}
        readOnlyPreview={readOnlyPreview}
      />
    ),
  },
} satisfies FrontendModule;
