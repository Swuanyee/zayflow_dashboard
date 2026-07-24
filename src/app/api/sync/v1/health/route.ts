export async function GET() {
  return Response.json({ ok: true, protocolVersion: 1, service: "zayflow-dashboard-sync" });
}
