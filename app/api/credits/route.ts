import { getCreditStatus } from "@/app/lib/credits";
import { extensionPreflight, withExtensionCors } from "@/app/lib/cors";

export function OPTIONS(request: Request) {
  return extensionPreflight(request);
}

// Remaining credits for the signed-in user (via cookie or token) or the anonymous visitor.
export async function GET(request: Request) {
  const status = await getCreditStatus();
  return withExtensionCors(request, Response.json(status));
}
