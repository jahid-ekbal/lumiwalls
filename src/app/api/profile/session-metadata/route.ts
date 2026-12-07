import { getClientIp } from "@/lib/network/client-ip";
import { getActiveSession } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

const SessionMetadataSchema = z.object({
  browserName: z.string().min(1).max(64).optional(),
  browserVersion: z.string().min(1).max(64).optional(),
  osName: z.string().min(1).max(64).optional(),
  osVersion: z.string().min(1).max(64).optional(),
  deviceArch: z.string().min(1).max(32).optional(),
  deviceType: z.string().min(1).max(16).optional(),
});

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const session = await getActiveSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = SessionMetadataSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid session metadata" },
      { status: 400 },
    );
  }

  // Resolve the real IP for this request. If the session row currently has
  // no IP (or the placeholder localhost), refresh it from the request.
  const resolvedIp = await getClientIp();

  const hdrs = await headers();
  const currentToken = hdrs.get("authorization")?.replace(/^Bearer\s/i, "");

  // Find the current session row by token if available, otherwise by the
  // session's user + most recent non-expired session.
  let targetToken: string | undefined;
  if (currentToken) {
    targetToken = currentToken;
  } else {
    const latest = await prisma.session.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      select: { token: true },
    });
    targetToken = latest?.token;
  }

  if (!targetToken) {
    return NextResponse.json({ error: "No session found" }, { status: 404 });
  }

  await prisma.session.update({
    where: { token: targetToken },
    data: {
      ...(parsed.data.browserName !== undefined
        ? { browserName: parsed.data.browserName }
        : {}),
      ...(parsed.data.browserVersion !== undefined
        ? { browserVersion: parsed.data.browserVersion }
        : {}),
      ...(parsed.data.osName !== undefined
        ? { osName: parsed.data.osName }
        : {}),
      ...(parsed.data.osVersion !== undefined
        ? { osVersion: parsed.data.osVersion }
        : {}),
      ...(parsed.data.deviceArch !== undefined
        ? { deviceArch: parsed.data.deviceArch }
        : {}),
      ...(parsed.data.deviceType !== undefined
        ? { deviceType: parsed.data.deviceType }
        : {}),
      ...(resolvedIp ? { ipAddress: resolvedIp } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}