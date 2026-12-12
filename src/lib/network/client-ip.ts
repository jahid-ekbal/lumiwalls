import { isIP } from "node:net";
import { headers } from "next/headers";
import { serverEnv } from "@/lib/env/serverEnv";

/**
 * Normalize a single IP token for storage and display.
 */
export function normalizeIp(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  let ip = raw.trim();

  if (ip === "0000:0000:0000:0000:0000:0000:0000:0000" || ip === "::") {
    return null;
  }

  // Strip IPv4-mapped IPv6 prefix: ::ffff:203.0.113.5 -> 203.0.113.5
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice("::ffff:".length);
  }

  // Strip optional port suffix on IPv4: 203.0.113.5:54321 -> 203.0.113.5
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.slice(0, ip.lastIndexOf(":"));
  }

  if (ip === "::1") {
    return "127.0.0.1 (Localhost)";
  }

  if (isIP(ip) === 0) {
    return null;
  }

  return ip.slice(0, 64);
}

function stripLocalhostLabel(ip: string): string {
  return ip === "127.0.0.1 (Localhost)" ? "127.0.0.1" : ip;
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    value = ((value << 8) | n) >>> 0;
  }
  return value;
}

function matchesCidrOrIp(candidateIp: string, rule: string): boolean {
  const ip = stripLocalhostLabel(candidateIp);
  const trimmedRule = rule.trim();
  if (!trimmedRule) return false;

  const slashIdx = trimmedRule.indexOf("/");
  if (slashIdx === -1) {
    return ip === trimmedRule;
  }

  const network = trimmedRule.slice(0, slashIdx).trim();
  const prefix = Number(trimmedRule.slice(slashIdx + 1).trim());
  const ipV4 = ipv4ToInt(ip);
  const netV4 = ipv4ToInt(network);
  if (
    ipV4 !== null &&
    netV4 !== null &&
    Number.isInteger(prefix) &&
    prefix >= 0 &&
    prefix <= 32
  ) {
    if (prefix === 0) return true;
    const mask = (~0 << (32 - prefix)) >>> 0;
    return (ipV4 & mask) === (netV4 & mask);
  }

  return false;
}

function getTrustedProxies(): string[] {
  return (serverEnv.TRUSTED_PROXIES ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function extractIpFromForwardedFor(
  forwarded: string,
  trustedProxies: string[],
): string | null {
  const hops = forwarded
    .split(",")
    .map((part) => normalizeIp(part))
    .filter((part): part is string => Boolean(part));
  if (hops.length === 0) {
    return null;
  }

  // Walk right-to-left stripping configured trusted reverse proxies.
  if (trustedProxies.length > 0) {
    for (let i = hops.length - 1; i >= 0; i -= 1) {
      const hop = hops[i]!;
      const isTrustedProxy = trustedProxies.some((rule) =>
        matchesCidrOrIp(hop, rule),
      );
      if (!isTrustedProxy) {
        return hop;
      }
    }
    return null;
  }

  // Without explicit TRUSTED_PROXIES, the rightmost hop is the peer closest
  // to the proxy edge (not forged client-supplied left entries).
  return hops[hops.length - 1] ?? null;
}

/**
 * Resolve the real client IP from incoming request headers.
 *
 * Uses `TRUSTED_PROXY_HEADER` when configured (for example `"true-client-ip"`
 * on Render or `"cf-connecting-ip"` behind Cloudflare), or walks
 * `x-forwarded-for` right-to-left skipping `TRUSTED_PROXIES`. Returns `null`
 * in production when no verifiable IP header is present.
 */
export async function getClientIp(): Promise<string | null> {
  const hdrs = await headers();
  const configuredHeader = serverEnv.TRUSTED_PROXY_HEADER?.trim().toLowerCase();
  const trustedProxies = getTrustedProxies();

  let ip: string | null = null;

  if (configuredHeader) {
    const raw = hdrs.get(configuredHeader);
    if (raw) {
      ip =
        configuredHeader === "x-forwarded-for" ?
          extractIpFromForwardedFor(raw, trustedProxies)
        : normalizeIp(raw);
    }
  } else {
    const edgeIp = hdrs.get("true-client-ip") ?? hdrs.get("cf-connecting-ip");
    if (edgeIp) {
      ip = normalizeIp(edgeIp);
    } else if (trustedProxies.length > 0) {
      const forwarded = hdrs.get("x-forwarded-for");
      if (forwarded) {
        ip = extractIpFromForwardedFor(forwarded, trustedProxies);
      }
    } else if (process.env.NODE_ENV !== "production") {
      const forwarded = hdrs.get("x-forwarded-for");
      if (forwarded) {
        ip = extractIpFromForwardedFor(forwarded, []);
      }
      if (!ip) {
        ip = normalizeIp(hdrs.get("x-real-ip"));
      }
    }
  }

  if (ip) {
    return ip;
  }

  return process.env.NODE_ENV === "development" ? "127.0.0.1 (Localhost)" : null;
}