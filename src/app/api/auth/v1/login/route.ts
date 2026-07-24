import { loginSchema, type LoginEntitlements, type LoginRole } from "@/lib/auth-schema";
import { dashboardData } from "@/lib/mock-data";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type FixtureUser = {
  id: string;
  organizationId: string;
  userCode: string;
  displayName: string;
  role: LoginRole;
  canSell: boolean;
  canIntake: boolean;
  shopIds: string[];
};

const fixtureUsers: FixtureUser[] = [
  { id: "80000000-0000-4000-8000-000000000001", organizationId: "20000000-0000-4000-8000-000000000001", userCode: "OWNER", displayName: "Demo Owner", role: "owner", canSell: true, canIntake: true, shopIds: [] },
  { id: "80000000-0000-4000-8000-000000000002", organizationId: "20000000-0000-4000-8000-000000000001", userCode: "ADMIN", displayName: "Demo Admin", role: "admin", canSell: true, canIntake: true, shopIds: [] },
  { id: "80000000-0000-4000-8000-000000000003", organizationId: "20000000-0000-4000-8000-000000000001", userCode: "MANAGER", displayName: "Demo Manager", role: "manager", canSell: true, canIntake: true, shopIds: ["21000000-0000-4000-8000-000000000001"] },
  { id: "80000000-0000-4000-8000-000000000004", organizationId: "20000000-0000-4000-8000-000000000001", userCode: "CASHIER", displayName: "Demo Cashier", role: "cashier", canSell: true, canIntake: false, shopIds: ["21000000-0000-4000-8000-000000000001"] }
];

function genericUnauthorized() {
  return Response.json({ error: "Invalid organization, shop, user, or password" }, { status: 401 });
}

function buildEntitlements(user: FixtureUser, mode: "organisation_dashboard" | "pos", shopId: string | undefined, deviceInstallationId: string): LoginEntitlements | Response {
  const organization = dashboardData.organizations.find((candidate) => candidate.id === user.organizationId);
  if (!organization) return genericUnauthorized();

  const orgShops = dashboardData.locations.filter((location) => location.organizationId === organization.id);
  const permittedShops = user.role === "owner" || user.role === "admin"
    ? orgShops
    : orgShops.filter((shop) => user.shopIds.includes(shop.id));

  if (mode === "organisation_dashboard" && user.role === "cashier") {
    return Response.json({ error: "User is not allowed to open Organisation Dashboard" }, { status: 403 });
  }

  const selectedShop = shopId ? orgShops.find((shop) => shop.code === shopId || shop.id === shopId) : undefined;
  if (mode === "pos") {
    if (!shopId || !selectedShop) return genericUnauthorized();
    if (!permittedShops.some((shop) => shop.id === selectedShop.id)) {
      return Response.json({ error: "User is not assigned to this shop" }, { status: 403 });
    }
    if (!user.canSell && !user.canIntake) {
      return Response.json({ error: "User has no POS capabilities" }, { status: 403 });
    }
  }

  const now = new Date();
  const requiresFullSyncBy = new Date(now.getTime() + 7 * 86_400_000).toISOString();
  return {
    mode,
    organization: { id: organization.id, code: organization.code, name: organization.name },
    shop: selectedShop ? { id: selectedShop.id, code: selectedShop.code ?? selectedShop.name, name: selectedShop.name } : undefined,
    user: { id: user.id, userCode: user.userCode, displayName: user.displayName, role: user.role, canSell: user.canSell, canIntake: user.canIntake },
    permittedShops: permittedShops.map((shop) => ({ id: shop.id, code: shop.code ?? shop.name, name: shop.name })),
    device: { installationId: deviceInstallationId, requiresFullSyncBy },
    issuedAt: now.toISOString()
  };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid login request", issues: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.mode === "pos" && !parsed.data.shopId) {
    return Response.json({ error: "Shop ID is required for POS mode" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data: org, error: orgError } = await supabase.from("organizations").select("id,name,code").eq("code", parsed.data.orgId).maybeSingle();
    if (orgError) return Response.json({ error: orgError.message }, { status: 500 });
    if (!org) return genericUnauthorized();

    const { data: user, error: userError } = await supabase
      .from("organization_users")
      .select("id,organization_id,user_code,display_name,role,status,can_sell,can_intake")
      .eq("organization_id", org.id)
      .eq("user_code", parsed.data.userId)
      .eq("status", "active")
      .maybeSingle();
    if (userError) return Response.json({ error: userError.message }, { status: 500 });
    if (!user) return genericUnauthorized();

    // Supabase Auth password verification is wired after synthetic auth users are provisioned.
    // Until then, deployments should keep this endpoint behind staging credentials.
    if (parsed.data.password !== process.env.DEV_ORG_PASSWORD) return genericUnauthorized();

    const { data: shops, error: shopsError } = await supabase.from("locations").select("id,name,code,organization_id").eq("organization_id", org.id);
    if (shopsError) return Response.json({ error: shopsError.message }, { status: 500 });
    let allowedShopIds = new Set<string>();
    if (user.role !== "owner" && user.role !== "admin") {
      const { data: memberships, error: membershipError } = await supabase
        .from("user_shop_memberships")
        .select("location_id")
        .eq("organization_user_id", user.id);
      if (membershipError) return Response.json({ error: membershipError.message }, { status: 500 });
      allowedShopIds = new Set((memberships ?? []).map((row: { location_id: string }) => row.location_id));
    }
    const fixtureUser: FixtureUser = {
      id: user.id,
      organizationId: org.id,
      userCode: user.user_code,
      displayName: user.display_name,
      role: user.role,
      canSell: user.can_sell,
      canIntake: user.can_intake,
      shopIds: user.role === "owner" || user.role === "admin" ? [] : Array.from(allowedShopIds)
    };
    const data = buildEntitlements(fixtureUser, parsed.data.mode, parsed.data.shopId, parsed.data.deviceInstallationId);
    return data instanceof Response ? data : Response.json({ entitlements: data, auth: { accessToken: null, refreshToken: null } });
  }

  const organization = dashboardData.organizations.find((candidate) => candidate.code === parsed.data.orgId || candidate.id === parsed.data.orgId);
  if (!organization) return genericUnauthorized();
  const user = fixtureUsers.find((candidate) => candidate.organizationId === organization.id && candidate.userCode === parsed.data.userId);
  if (!user || parsed.data.password !== "demo") return genericUnauthorized();
  const data = buildEntitlements(user, parsed.data.mode, parsed.data.shopId, parsed.data.deviceInstallationId);
  return data instanceof Response ? data : Response.json({ entitlements: data, auth: { accessToken: "fixture-token", refreshToken: "fixture-refresh" } });
}
