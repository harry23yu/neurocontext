import { verifyCookieSession } from "@/app/lib/dal";
import { revokeApiToken } from "@/app/lib/api-tokens";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await verifyCookieSession();
  if (!session) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  const { id } = await params;
  const revoked = await revokeApiToken(session.userId, id);
  if (!revoked) {
    return Response.json({ error: "Token not found" }, { status: 404 });
  }

  return Response.json({ ok: true });
}
