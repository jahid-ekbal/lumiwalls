import { PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { serverEnv } from "@/lib/env/serverEnv";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { s3Client } from "@/lib/storage/b2Client";
import {
  MIME_FOR_FORMAT,
  detectImageFormat,
  formatForKeyExtension,
} from "@/lib/storage/fileValidation";
import { MAX_UPLOAD_SIZE, finalizeUploadSchema } from "@/lib/zodSchema";

export const runtime = "nodejs";

const MAX_MULTIPART_OVERHEAD = 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_UPLOAD_SIZE + MAX_MULTIPART_OVERHEAD;

async function readFormDataWithCap(request: Request): Promise<
  | { ok: true; form: FormData }
  | { ok: false; status: number; error: "FILE_TOO_LARGE" | "VALIDATION_ERROR" }
> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_REQUEST_BYTES) {
      return { ok: false, status: 413, error: "FILE_TOO_LARGE" };
    }
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!request.body) {
    return { ok: false, status: 400, error: "VALIDATION_ERROR" };
  }

  let bytesRead = 0;
  let overflowed = false;
  const reader = request.body.getReader();
  const cappedStream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      bytesRead += value.byteLength;
      if (bytesRead > MAX_REQUEST_BYTES) {
        overflowed = true;
        await reader.cancel().catch(() => {});
        controller.error(new Error("FILE_TOO_LARGE"));
        return;
      }
      controller.enqueue(value);
    },
    cancel() {
      return reader.cancel();
    },
  });

  try {
    const form = await new Response(cappedStream, {
      headers: { "content-type": contentType },
    }).formData();
    return { ok: true, form };
  } catch {
    if (overflowed) {
      return { ok: false, status: 413, error: "FILE_TOO_LARGE" };
    }
    return { ok: false, status: 400, error: "VALIDATION_ERROR" };
  }
}

export async function POST(request: Request) {
  const session = await getActiveSession();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: "UNAUTHORIZED" },
      { status: 401 },
    );
  }
  if (session.user.mustChangePassword) {
    return NextResponse.json(
      { success: false, error: "PASSWORD_CHANGE_REQUIRED" },
      { status: 403 },
    );
  }

  const limitCheck = await consumeRateLimit({
    key: `upload-proxy:${session.user.id}`,
    limit: 12,
    windowMs: 60 * 60 * 1000,
  });
  if (!limitCheck.allowed) {
    return NextResponse.json(
      { success: false, error: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  const formResult = await readFormDataWithCap(request);
  if (!formResult.ok) {
    return NextResponse.json(
      { success: false, error: formResult.error },
      { status: formResult.status },
    );
  }
  const { form } = formResult;

  const parsed = finalizeUploadSchema.safeParse({
    wallpaperId: form.get("wallpaperId"),
    key: form.get("key"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "VALIDATION_ERROR" },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { success: false, error: "VALIDATION_ERROR" },
      { status: 400 },
    );
  }
  if (file.size < 1 || file.size > MAX_UPLOAD_SIZE) {
    return NextResponse.json(
      { success: false, error: "FILE_TOO_LARGE" },
      { status: 400 },
    );
  }

  const { wallpaperId, key } = parsed.data;
  const expectedFormat = formatForKeyExtension(key);
  if (!expectedFormat) {
    return NextResponse.json(
      { success: false, error: "KEY_MISMATCH" },
      { status: 400 },
    );
  }

  const wallpaper = await prisma.wallpaper.findUnique({
    where: { id: wallpaperId },
    select: {
      uploaderId: true,
      originalUrl: true,
      thumb400Url: true,
      processingStartedAt: true,
    },
  });
  if (!wallpaper) {
    return NextResponse.json(
      { success: false, error: "NOT_FOUND" },
      { status: 404 },
    );
  }
  if (wallpaper.uploaderId !== session.user.id) {
    return NextResponse.json(
      { success: false, error: "FORBIDDEN" },
      { status: 403 },
    );
  }
  if (
    wallpaper.originalUrl !== key ||
    wallpaper.thumb400Url !== null ||
    wallpaper.processingStartedAt !== null
  ) {
    return NextResponse.json(
      { success: false, error: "KEY_MISMATCH" },
      { status: 400 },
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detected = detectImageFormat(bytes);
  if (!detected || detected !== expectedFormat) {
    return NextResponse.json(
      { success: false, error: "UNSUPPORTED_FILE_TYPE" },
      { status: 400 },
    );
  }

  const canonicalMime = MIME_FOR_FORMAT[detected];

  try {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: serverEnv.S3_BUCKET_NAME,
        Key: key,
        Body: bytes,
        ContentType: canonicalMime,
        ContentLength: bytes.byteLength,
      }),
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "STORAGE_ERROR" },
      { status: 502 },
    );
  }
}
