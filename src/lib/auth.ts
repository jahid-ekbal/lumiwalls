import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { hashPasswordFunction, verifyPasswordFunction } from "./argon2";
import prisma from "./database/dbClient";
import { serverEnv } from "./env/serverEnv";

export const auth = betterAuth({
  appName: "Lumiwalls",
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  baseURL: serverEnv.BETTER_AUTH_URL,
  secret: serverEnv.BETTER_AUTH_SECRET,
  trustedOrigins: Array.from(
    new Set(
      [
        serverEnv.BETTER_AUTH_URL,
        ...(serverEnv.BETTER_AUTH_ALLOWED_ORIGINS?.split(",")
          .map((origin) => origin.trim())
          .filter((origin) => origin.length > 0) ?? []),
      ].map((origin) => origin.replace(/\/$/, "")),
    ),
  ),
  advanced: {
    cookiePrefix: "cit",
    defaultCookieAttributes: {
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
    ipAddress: {
      // Only the configured trusted header is ever read. Arbitrary client
      // injected headers are ignored, preventing IP spoofing.
      ipAddressHeaders:
        serverEnv.TRUSTED_PROXY_HEADER ?
          [serverEnv.TRUSTED_PROXY_HEADER]
        : ["x-forwarded-for"],
      trustedProxies:
        serverEnv.TRUSTED_PROXIES ?
          serverEnv.TRUSTED_PROXIES.split(",")
            .map((p) => p.trim())
            .filter(Boolean)
        : undefined,
    },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    password: {
      hash: hashPasswordFunction,
      verify: verifyPasswordFunction,
    },
  },
  session: {
    additionalFields: {
      browserName: { type: "string", required: false },
      browserVersion: { type: "string", required: false },
      osName: { type: "string", required: false },
      osVersion: { type: "string", required: false },
      deviceArch: { type: "string", required: false },
      deviceType: { type: "string", required: false },
      isVpnOrProxy: { type: "boolean", required: false },
    },
  },
  // All user mutations go through our server actions so the admin safety
  // guards cannot be bypassed by calling Better Auth directly.
  disabledPaths: [
    "/admin/set-role",
    "/admin/create-user",
    "/admin/update-user",
    "/admin/ban-user",
    "/admin/unban-user",
    "/admin/impersonate-user",
    "/admin/stop-impersonating",
    "/admin/revoke-user-session",
    "/admin/revoke-user-sessions",
    "/admin/remove-user",
    "/admin/set-user-password",
  ],
  plugins: [admin(), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
