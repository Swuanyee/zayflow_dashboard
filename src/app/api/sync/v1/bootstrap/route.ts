import { dashboardData } from "@/lib/mock-data";
import { authorizeSyncRequest } from "@/lib/sync-schema";

export async function POST(request: Request) {
  const unauthorized = authorizeSyncRequest(request);
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null) as { deviceId?: string } | null;
  const device = dashboardData.devices.find((candidate) => candidate.id === body?.deviceId) ?? dashboardData.devices[0];
  const organizationItems = dashboardData.organizationItems.filter((item) => item.organizationId === device.organizationId);
  const organizationItemIds = new Set(organizationItems.map((item) => item.id));

  return Response.json({
    protocolVersion: 1,
    cursor: new Date().toISOString(),
    device,
    organization: dashboardData.organizations.find((organization) => organization.id === device.organizationId),
    location: dashboardData.locations.find((location) => location.id === device.locationId),
    categories: dashboardData.categories,
    masterItems: dashboardData.masterItems,
    organizationItems,
    balances: dashboardData.balances.filter((balance) => organizationItemIds.has(balance.organizationItemId))
  });
}
