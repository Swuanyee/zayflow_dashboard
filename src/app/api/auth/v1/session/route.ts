export async function GET() {
  return Response.json({ ok: true, service: "zayflow-auth", version: 1 });
}
