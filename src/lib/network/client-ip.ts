import { headers } from "next/headers";
import { serverEnv } from "@/lib/env/serverEnv";

/**
 * Normalize an IP address string for storage and display.
 *
 * - Strips IPv4-mapped IPv6 prefix (`::ffff:203.0.113.5` -> `203.0.113.5`)
 * - Collapses loopback (`::1` -> `127.0.0.1`) with a "(Localhost)" suffix
 * - Never returns the all-zeros IPv6 (`0000:0000:...`)
 */
export function normalizeIp(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  let ip = raw.trim();

  // Reject the all-zeros IPv6 address that Better Auth emits on localhost
  // when no real IP can be determined.
  if (ip === "0000:0000:0000:0000:0000:0000:0000:0000" || ip === "::") {
    return null;
  }

  // Normalize IPv4-mapped IPv6: ::ffff:203.0.113.5 -> 203.0.113.5
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice("::ffff:".length);
  }

  // Normalize IPv6 loopback to IPv4 loopback for consistent display/storage.
  if (ip === "::1") {
    return "127.0.0.1 (Localhost)";
  }

  return ip.slice(0, 64);
}

/**
 * Resolve the real client IP from incoming request headers.
 *
 * Anti-spoofing: only the header named by `TRUSTED_PROXY_HEADER` is ever
 * read. When that env var is unset, Better Auth's default
 * `x-forwarded-for` is used. Arbitrary client-injected headers are ignored.
 *
 * In local development (loopback IP), optionally resolves the machine's real
 * public IPv4/IPv6 from a public IP endpoint so developers can verify real
 * IP display during local testing.
 */
export async function getClientIp(): Promise<string | null> {
  const hdrs = await headers();
  const configuredHeader = serverEnv.TRUSTED_PROXY_HEADER;

  let raw: string | null = null;

  if (configuredHeader) {
    // Production behind a proxy/CDN: read ONLY the configured trusted header.
    raw = hdrs.get(configuredHeader) ?? null;
  } else {
    // No trusted proxy configured: fall back to x-forwarded-for (first hop),
    // then x-real-ip. These are only safe when the app is not directly
    // exposed to untrusted clients.
    const forwarded = hdrs.get("x-forwarded-for");
    if (forwarded) {
      raw = forwarded.split(",")[0]?.trim() ?? null;
    }
    if (!raw) {
      raw = hdrs.get("x-real-ip") ?? null;
    }
  }

  let ip = normalizeIp(raw);

  // Local development: loopback IPs are normal. Optionally resolve the real
  // public IP so the developer can verify non-localhost display locally.
  if (
    !ip &&
    process.env.NODE_ENV === "development" &&
    serverEnv.IP_LOOKUP_API_KEY
  ) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch("https://api64.ipify.org?format=json", {
        signal: controller.signal,
        headers: { Authorization: `Bearer ${serverEnv.IP_LOOKUP_API_KEY}` },
      });
      clearTimeout(timeout);
      if (res.ok) {
        const body = (await res.json()) as { ip?: string };
        if (body.ip) {
          ip = normalizeIp(body.ip);
        }
      }
    } catch {
      // Ignore lookup failures; fall back to localhost below.
    }
  }

  return ip ?? "127.0.0.1 (Localhost)";
}