import { getActiveSession } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { getClientIp } from "@/lib/network/client-ip";
import { consumeRateLimit } from "@/lib/security/rateLimit";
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

  const rateCheck = await consumeRateLimit({
    key: `session-meta:${session.user.id}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  });
  if (!rateCheck.allowed) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = SessionMetadataSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid session metadata" },
      { status: 400 },
    );
  }

  const targetToken = session.session?.token;
  if (!targetToken) {
    return NextResponse.json({ error: "No session found" }, { status: 404 });
  }

  const resolvedIp = await getClientIp();

  const updated = await prisma.session.updateMany({
    where: {
      token: targetToken,
      userId: session.user.id,
    },
    data: {
      ...(parsed.data.browserName !== undefined ?
        { browserName: parsed.data.browserName }
      : {}),
      ...(parsed.data.browserVersion !== undefined ?
        { browserVersion: parsed.data.browserVersion }
      : {}),
      ...(parsed.data.osName !== undefined ?
        { osName: parsed.data.osName }
      : {}),
      ...(parsed.data.osVersion !== undefined ?
        { osVersion: parsed.data.osVersion }
      : {}),
      ...(parsed.data.deviceArch !== undefined ?
        { deviceArch: parsed.data.deviceArch }
      : {}),
      ...(parsed.data.deviceType !== undefined ?
        { deviceType: parsed.data.deviceType }
      : {}),
      ...(resolvedIp ? { ipAddress: resolvedIp } : {}),
    },
  });

  if (updated.count === 0) {
    return NextResponse.json({ error: "No session found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}