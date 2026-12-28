# Organizations Plugin (`organizations`)

Independent optional extension plugin for organization tree management and user-organization memberships.

## Owned Routes & Endpoints
- Frontend route: `/dashboard/organizations`
- Backend endpoints:
  - `/api/platform/organizations`
  - `/api/platform/organizations/{id}`
  - `/api/platform/organizations/{id}/ancestors`
  - `/api/platform/users/{id}/organizations`

## Cross-Plugin Contract
- Publishes `OrganizationMembershipPort` (`ownerPluginId = "organizations"`, `serviceType = "organization-membership"`) so `directory` and other modules can query or assign memberships under runtime leases when this plugin is enabled, and degrade cleanly when disabled or uninstalled.
