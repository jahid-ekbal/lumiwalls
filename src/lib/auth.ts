import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { hashPasswordFunction, verifyPasswordFunction } from "./argon2";
import prisma from "./database/dbClient";
import { serverEnv } from "./env/serverEnv";
import { consumeRateLimit } from "./security/rateLimit";

const RESERVED_SEED_EMAIL = serverEnv.SEED_ADMIN_EMAIL.trim().toLowerCase();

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
        : ["true-client-ip", "cf-connecting-ip", "x-forwarded-for"],
      trustedProxies:
        serverEnv.TRUSTED_PROXIES ?
          serverEnv.TRUSTED_PROXIES.split(",")
            .map((p) => p.trim())
            .filter(Boolean)
        : undefined,
    },
  },
  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    customStorage: {
      async consume(key, rule) {
        const windowMs = Math.max(1, rule.window) * 1000;
        const result = await consumeRateLimit({
          key: `ba:${key}`,
          limit: Math.max(1, rule.max),
          windowMs,
        });
        if (result.allowed) {
          return { allowed: true, retryAfter: null };
        }
        const retryAfter = Math.max(
          1,
          Math.ceil((result.resetAt.getTime() - Date.now()) / 1000),
        );
        return { allowed: false, retryAfter };
      },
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
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const body = (ctx.body ?? {}) as {
          name?: unknown;
          email?: unknown;
        };
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (name.length < 6 || name.length > 64) {
          throw new APIError("BAD_REQUEST", {
            message: "Name must be between 6 and 64 characters",
          });
        }
        const email =
          typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (email.length === 0 || email.length > 64) {
          throw new APIError("BAD_REQUEST", {
            message: "Email must not exceed 64 characters",
          });
        }
        if (email === RESERVED_SEED_EMAIL) {
          throw new APIError("FORBIDDEN", {
            message: "This email address is reserved for instance setup",
          });
        }
        return {
          context: {
            ...ctx,
            body: {
              ...(ctx.body as Record<string, unknown>),
              name,
              email,
            },
          },
        };
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/change-password" && !isAPIError(ctx.context.returned)) {
        const userId = ctx.context.session?.user?.id;
        if (userId) {
          await prisma.user.update({
            where: { id: userId },
            data: { mustChangePassword: false },
          });
        }
      }
    }),
  },
  // All user and admin mutations go through our server actions so validation,
  // image safety checks, and admin safety guards cannot be bypassed.
  disabledPaths: [
    "/update-user",
    "/delete-user",
    "/change-email",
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
