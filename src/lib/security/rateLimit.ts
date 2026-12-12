import { createHash } from "node:crypto";
import prisma from "@/lib/database/dbClient";
import { getClientIp } from "@/lib/network/client-ip";

function normalizeRateLimitKey(raw: string): string {
  if (raw.length <= 160) {
    return raw;
  }
  const digest = createHash("sha256").update(raw).digest("hex");
  return `h:${digest}`;
}

export async function getRequestIp(): Promise<string | null> {
  try {
    return await getClientIp();
  } catch {
    return null;
  }
}

export async function consumeRateLimit({
  key,
  limit,
  windowMs,
}: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const safeKey = normalizeRateLimitKey(key);
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeWindowMs = Math.max(1000, Math.floor(windowMs));
  const now = new Date();
  const nextReset = new Date(now.getTime() + safeWindowMs);

  const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
    INSERT INTO "rate_limit" ("key", "count", "resetAt")
    VALUES (${safeKey}, 1, ${nextReset})
    ON CONFLICT ("key") DO UPDATE
    SET
      "count" = CASE
        WHEN "rate_limit"."resetAt" <= ${now} THEN 1
        ELSE LEAST("rate_limit"."count" + 1, ${safeLimit + 1})
      END,
      "resetAt" = CASE
        WHEN "rate_limit"."resetAt" <= ${now} THEN ${nextReset}
        ELSE "rate_limit"."resetAt"
      END
    RETURNING "count", "resetAt"
  `;

  const row = rows[0];
  const count = row?.count ?? 1;
  const resetAt = row?.resetAt ?? nextReset;

  // Opportunistic expired-row cleanup so the rate_limit table stays compact.
  if (Math.random() < 0.03) {
    prisma.rateLimit
      .deleteMany({ where: { resetAt: { lt: now } } })
      .catch(() => {});
  }

  return {
    allowed: count <= safeLimit,
    remaining: Math.max(0, safeLimit - count),
    resetAt,
  };
}
