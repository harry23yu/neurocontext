import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/app/lib/db";
import { users } from "@/app/lib/db/schema";
import { getUserIdForApiToken } from "@/app/lib/api-tokens";
import { decrypt, getSessionCookie } from "@/app/lib/session";

// Chrome extension requests send "Authorization: Bearer <token>". Website requests use the session cookie.
export const verifySession = cache(async (): Promise<{ userId: string } | null> => {
  const requestHeaders = await headers();
  const authorization = requestHeaders.get("authorization");

  if (authorization?.startsWith("Bearer ")) {
    // A bearer header that doesn't match a valid token is rejected, not replaced by the cookie.
    const userId = await getUserIdForApiToken(authorization.slice("Bearer ".length).trim());
    return userId ? { userId } : null;
  }

  const cookie = await getSessionCookie();
  const payload = await decrypt(cookie);
  if (!payload?.userId) return null;
  return { userId: payload.userId };
});

// Website login only. Bearer tokens are rejected, so a token can't create or revoke tokens.
export async function verifyCookieSession(): Promise<{ userId: string } | null> {
  const payload = await decrypt(await getSessionCookie());
  if (!payload?.userId) return null;
  return { userId: payload.userId };
}

export const getUser = cache(async () => {
  const session = await verifySession();
  if (!session) return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
    columns: { id: true, email: true, plan: true },
  });

  return user ?? null;
});
