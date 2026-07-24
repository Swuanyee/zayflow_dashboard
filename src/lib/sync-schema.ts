import { z } from "zod";

const uuid = z.uuid();
const isoDate = z.iso.datetime({ offset: true });
const money = z.object({ currency: z.literal("MMK"), minorUnits: z.number().int() });
const quantity = z.object({ microUnits: z.number().int() });

const saleLinePayload = z.object({
  lineId: uuid.optional(),
  masterItemId: uuid.optional(),
  organizationItemId: uuid,
  productName: z.string().min(1),
  sku: z.string().min(1),
  quantity,
  unitPrice: money,
  unitCost: money.optional(),
  lineTotal: money
});

const saleCompletedPayload = z.object({
  saleId: uuid,
  receiptNumber: z.string().min(1),
  occurredAt: isoDate,
  paymentMethod: z.enum(["cash", "qr"]),
  grossTotal: money,
  discountTotal: money.default({ currency: "MMK", minorUnits: 0 }),
  amountTendered: money,
  change: money,
  lines: z.array(saleLinePayload).min(1)
});

const inventoryPayload = z.object({
  movementId: uuid,
  organizationItemId: uuid,
  quantityDelta: quantity,
  reason: z.string().min(1),
  occurredAt: isoDate
});

const syncEventBase = z.object({
  eventId: uuid,
  deviceId: uuid,
  organizationId: uuid,
  locationId: uuid,
  sequence: z.number().int().positive(),
  occurredAt: isoDate
});

export const saleCompletedEventSchema = syncEventBase.extend({
  type: z.literal("sale.completed"),
  payload: saleCompletedPayload
});

export const inventoryEventSchema = syncEventBase.extend({
  type: z.enum(["inventory.opening", "inventory.adjusted", "inventory.received", "inventory.transferred"]),
  payload: inventoryPayload.passthrough()
});

export const genericSyncEventSchema = syncEventBase.extend({
  type: z.string().min(1),
  payload: z.record(z.string(), z.unknown())
});

export const syncEventSchema = z.union([
  saleCompletedEventSchema,
  inventoryEventSchema,
  genericSyncEventSchema
]);

export const syncPushSchema = z.object({
  protocolVersion: z.literal(1),
  deviceId: uuid,
  organizationId: uuid,
  locationId: uuid,
  events: z.array(syncEventSchema).min(1).max(250)
});

export const syncPullQuerySchema = z.object({
  cursor: z.string().optional(),
  deviceId: uuid.optional()
});

export type SyncPushRequest = z.infer<typeof syncPushSchema>;

export function authorizeSyncRequest(request: Request): Response | null {
  const sharedSecret = process.env.SYNC_SHARED_SECRET;
  if (!sharedSecret || sharedSecret.startsWith("replace-with")) return null;

  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${sharedSecret}`) {
    return Response.json({ error: "Unauthorized sync request" }, { status: 401 });
  }
  return null;
}
