import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { authorizeSyncRequest, syncPushSchema } from "@/lib/sync-schema";

export async function POST(request: Request) {
  const unauthorized = authorizeSyncRequest(request);
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  const parsed = syncPushSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid sync payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const rows = parsed.data.events.map((event) => ({
      event_id: event.eventId,
      device_id: event.deviceId,
      organization_id: event.organizationId,
      location_id: event.locationId,
      sequence: event.sequence,
      event_type: event.type,
      occurred_at: event.occurredAt,
      payload: event.payload,
      status: "accepted"
    }));
    const { error } = await supabase.from("sync_events").upsert(rows, { onConflict: "event_id", ignoreDuplicates: true });
    if (error) return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({
    ok: true,
    accepted: parsed.data.events.map((event) => ({ eventId: event.eventId, sequence: event.sequence, status: "accepted" })),
    cursor: new Date().toISOString()
  });
}
