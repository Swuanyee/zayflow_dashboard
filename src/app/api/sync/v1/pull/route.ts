import { dashboardData } from "@/lib/mock-data";
import { syncPullQuerySchema } from "@/lib/sync-schema";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = syncPullQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
  if (!parsed.success) {
    return Response.json({ error: "Invalid pull query", issues: parsed.error.flatten() }, { status: 400 });
  }

  return Response.json({
    protocolVersion: 1,
    cursor: new Date().toISOString(),
    categories: dashboardData.categories,
    masterItems: dashboardData.masterItems,
    organizationItems: dashboardData.organizationItems,
    deletedIds: []
  });
}
