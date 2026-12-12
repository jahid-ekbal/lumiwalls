import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getActiveSession, isBanActive } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { serverEnv } from "@/lib/env/serverEnv";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { s3Client } from "@/lib/storage/b2Client";
import { SAFE_SERVE_MIME_ALLOWLIST } from "@/lib/storage/fileValidation";

export const runtime = "nodejs";

const SAFE_KEY_PATTERN =
  /^(wallpapers|avatars|banners)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/;

const isServeKey = (key: string): boolean => {
  if (!key || key.length >= 500 || key.includes("..")) {
    return false;
  }
  return SAFE_KEY_PATTERN.test(key);
};

const mimeFromExtension = (key: string): string | null => {
  const lower = key.toLowerCase();
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".avif")) return "image/avif";
  return null;
};

const sanitizeDownloadName = (name: string): string =>
  name
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120) || "lumiwalls-wallpaper";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const session = await getActiveSession();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const rateCheck = await consumeRateLimit({
    key: `img:${session.user.id}`,
    limit: 600,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateCheck.allowed) {
    return new Response("Too many requests", { status: 429 });
  }

  const { key: segments } = await params;
  const key = segments.join("/");
  if (!isServeKey(key)) {
    return new Response("Not found", { status: 404 });
  }

  if (
    session.user.mustChangePassword &&
    !key.startsWith(`avatars/${session.user.id}/`)
  ) {
    return new Response("Forbidden", { status: 403 });
  }

  let isPrivateOrUnapproved = false;
  const isAdmin = session.user.role === "admin";

  if (key.startsWith("wallpapers/")) {
    const suffix = `/${key}`;
    const wallpaper = await prisma.wallpaper.findFirst({
      where: {
        OR: [
          { originalUrl: key },
          { originalUrl: { endsWith: suffix } },
          { thumb400Url: { endsWith: suffix } },
          { thumb800Url: { endsWith: suffix } },
          { thumb1920Url: { endsWith: suffix } },
        ],
      },
      select: {
        isApproved: true,
        isPublic: true,
        hiddenByAdmin: true,
        thumb400Url: true,
        uploaderId: true,
        uploader: { select: { banned: true, banExpires: true } },
      },
    });
    if (!wallpaper) {
      return new Response("Not found", { status: 404 });
    }
    if (!wallpaper.thumb400Url && !isAdmin) {
      return new Response("Not found", { status: 404 });
    }

    const uploaderBanned = isBanActive(wallpaper.uploader);
    const isOwner = session.user.id === wallpaper.uploaderId;

    if (uploaderBanned && !isAdmin) {
      return new Response("Forbidden", { status: 403 });
    }

    if (
      !(wallpaper.isApproved && wallpaper.isPublic && !wallpaper.hiddenByAdmin)
    ) {
      isPrivateOrUnapproved = true;
      if (!isOwner && !isAdmin) {
        return new Response("Forbidden", { status: 403 });
      }
    }
  } else {
    const ownerId = segments[1];
    if (!ownerId) {
      return new Response("Not found", { status: 404 });
    }
    const owner = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { banned: true, banExpires: true },
    });
    if (!owner) {
      return new Response("Not found", { status: 404 });
    }
    if (isBanActive(owner) && !isAdmin) {
      return new Response("Forbidden", { status: 403 });
    }
  }

  try {
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: serverEnv.S3_BUCKET_NAME,
        Key: key,
      }),
    );
    if (!response.Body) {
      return new Response("Not found", { status: 404 });
    }

    const upstreamType = response.ContentType?.split(";")[0]?.trim().toLowerCase();
    const contentType =
      upstreamType && SAFE_SERVE_MIME_ALLOWLIST.has(upstreamType) ?
        upstreamType
      : (mimeFromExtension(key) ?? "application/octet-stream");

    const url = new URL(request.url);
    const wantsDownload = url.searchParams.get("download") === "1";
    const requestedName = url.searchParams.get("filename");
    const ext = key.includes(".") ? key.slice(key.lastIndexOf(".")) : "";
    const safeFilename =
      requestedName ?
        sanitizeDownloadName(requestedName).endsWith(ext) ?
          sanitizeDownloadName(requestedName)
        : `${sanitizeDownloadName(requestedName)}${ext}`
      : sanitizeDownloadName(key.split("/").pop() ?? "lumiwalls-wallpaper");

    const responseHeaders = new Headers({
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control":
        isPrivateOrUnapproved ?
          "private, no-store"
        : "private, max-age=3600",
    });

    if (typeof response.ContentLength === "number") {
      responseHeaders.set("Content-Length", String(response.ContentLength));
    }
    if (wantsDownload) {
      responseHeaders.set(
        "Content-Disposition",
        `attachment; filename="${safeFilename}"`,
      );
    }

    const stream = response.Body.transformToWebStream();
    return new Response(stream, {
      status: 200,
      headers: responseHeaders,
    });
  } catch (error) {
    const statusCode = (
      error as { $metadata?: { httpStatusCode?: number }; name?: string }
    )?.$metadata?.httpStatusCode;
    const errorName = (error as { name?: string })?.name;
    if (statusCode === 404 || errorName === "NoSuchKey") {
      return new Response("Not found", { status: 404 });
    }
    console.error("Image storage fetch failed", {
      key,
      statusCode,
      errorName,
    });
    return new Response("Storage error", { status: 502 });
  }
}
