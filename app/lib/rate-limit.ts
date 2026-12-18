import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { getIpOwnerId } from "./credits";

// Allows `limit` requests per hour per IP for the named action. Returns false once the
// IP is over the limit. Requests with no readable IP are not limited.
export async function checkRateLimit(action: string, limit: number): Promise<boolean> {
  const ipId = await getIpOwnerId();
  if (!ipId) return true;

  const windowStart = new Date();
  windowStart.setMinutes(0, 0, 0);

  const rows = await db.execute<{ count: number }>(sql`
    INSERT INTO rate_limits (key, window_start, count)
    VALUES (${`${action}:${ipId}`}, ${windowStart.toISOString()}, 1)
    ON CONFLICT (key, window_start)
    DO UPDATE SET count = rate_limits.count + 1
    WHERE rate_limits.count < ${limit}
    RETURNING count
  `);

  return rows.length > 0;
}
