import { z } from "zod";

export const loginSchema = z.object({
  mode: z.enum(["organisation_dashboard", "pos"]),
  orgId: z.string().trim().min(1).transform((value) => value.toUpperCase()),
  shopId: z.string().trim().optional().transform((value) => value ? value.toUpperCase() : value),
  userId: z.string().trim().min(1).transform((value) => value.toUpperCase()),
  password: z.string().min(1),
  deviceInstallationId: z.string().trim().min(1)
});

export type LoginRequest = z.infer<typeof loginSchema>;

export type LoginRole = "owner" | "admin" | "manager" | "cashier";

export type LoginEntitlements = {
  mode: "organisation_dashboard" | "pos";
  organization: { id: string; code: string; name: string };
  shop?: { id: string; code: string; name: string };
  user: { id: string; userCode: string; displayName: string; role: LoginRole; canSell: boolean; canIntake: boolean };
  permittedShops: Array<{ id: string; code: string; name: string }>;
  device: { installationId: string; requiresFullSyncBy: string };
  issuedAt: string;
};
