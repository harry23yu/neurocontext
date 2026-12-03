import { verifyCookieSession } from "@/app/lib/dal";
import { createApiToken } from "@/app/lib/api-tokens";

// Creates a token for the Chrome extension. The raw token is returned only in this response.
export async function POST() {
  const session = await verifyCookieSession();
  if (!session) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  const { id, token } = await createApiToken(session.userId);
  return Response.json({ id, token });
}
