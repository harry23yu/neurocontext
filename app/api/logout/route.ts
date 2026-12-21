import { deleteSession } from "@/app/lib/session";
import { extensionPreflight, isExtensionRequest, withExtensionCors } from "@/app/lib/cors";

export function OPTIONS(request: Request) {
  return extensionPreflight(request);
}

// Signs the user out of the website, and so out of the extension too. Only the extension may call
// this, so other sites can't log people out.
export async function POST(request: Request) {
  if (!isExtensionRequest(request)) {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  await deleteSession();
  return withExtensionCors(request, Response.json({ ok: true }));
}
