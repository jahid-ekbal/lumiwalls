"use client";

import { adminClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "./auth";
import { toast } from "react-toastify";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), adminClient()],
});

/**
 * Sign out the current device end-to-end.
 *
 * 1. Revokes the current session in Prisma via Better Auth.
 * 2. Clears every Better Auth session cookie (Set-Cookie from /api/auth/sign-out).
 * 3. Performs a full replace-style navigation to the sign-in page so no stale
 *    Next.js router cache or React state (e.g. a leftover "U" avatar) survives.
 */
export async function signOutCurrentDevice(): Promise<void> {
  const { error } = await authClient.signOut();
  if (error) {
    toast.error(error.message ?? "Unable to sign out. Try again.");
    return;
  }
  window.location.replace("/");
}
