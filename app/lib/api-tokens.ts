import "server-only";
import { createHash, randomBytes } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/app/lib/db";
import { apiTokens } from "@/app/lib/db/schema";

const TOKEN_PREFIX = "ncx_";

// Only the hash goes into the database, so the raw token is shown once and never stored.
export function hashApiToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createApiToken(
  userId: string,
  label = "Chrome extension",
): Promise<{ id: string; token: string }> {
  const token = TOKEN_PREFIX + randomBytes(32).toString("base64url");

  const [row] = await db
    .insert(apiTokens)
    .values({ userId, tokenHash: hashApiToken(token), label })
    .returning({ id: apiTokens.id });

  return { id: row.id, token };
}

// Returns the owning user's ID for a valid, unrevoked token, or null.
export async function getUserIdForApiToken(token: string): Promise<string | null> {
  if (!token.startsWith(TOKEN_PREFIX)) return null;

  const [row] = await db
    .select({ id: apiTokens.id, userId: apiTokens.userId })
    .from(apiTokens)
    .where(
      and(eq(apiTokens.tokenHash, hashApiToken(token)), isNull(apiTokens.revokedAt)),
    )
    .limit(1);

  if (!row) return null;

  await db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, row.id));

  return row.userId;
}

// Only revokes a token that belongs to this user.
export async function revokeApiToken(userId: string, tokenId: string): Promise<boolean> {
  const rows = await db
    .update(apiTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(apiTokens.id, tokenId),
        eq(apiTokens.userId, userId),
        isNull(apiTokens.revokedAt),
      ),
    )
    .returning({ id: apiTokens.id });

  return rows.length > 0;
}
