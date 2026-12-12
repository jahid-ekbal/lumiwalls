"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction, requireUnlockedAction } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { publicWallpaperWhere } from "@/lib/database/visibility";
import { deleteManyFromS3, extractS3Key } from "@/lib/fileStorage";
import { recordAdminAuditLog } from "@/lib/security/auditLog";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import {
  banUserSchema,
  bulkReviewSchema,
  createReportSchema,
  hardDeleteWallpaperSchema,
  moderationReviewSchema,
  reportResolveSchema,
} from "@/lib/zodSchema";
import { isPrimaryAdminEmail } from "@/server/admin";

function combineNotes(existing: string | null, next: string): string | null {
  const trimmed = next.trim();
  if (!trimmed) {
    return existing;
  }
  if (!existing?.trim()) {
    return trimmed;
  }
  if (existing.includes(trimmed)) {
    return existing;
  }
  return `${existing}\n---\n${trimmed}`;
}

export async function reviewWallpaper(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = moderationReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const { wallpaperId, decision, reviewNotes } = parsed.data;
  if (decision === "REJECTED" && !reviewNotes.trim()) {
    return { success: false as const, error: "NOTES_REQUIRED" as const };
  }

  const reviewerId = authCheck.session.user.id;
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.wallpaper.findUnique({
      where: { id: wallpaperId },
      select: {
        id: true,
        title: true,
        moderationQueue: { select: { reviewNotes: true } },
      },
    });
    if (!existing) {
      return null;
    }

    await tx.wallpaper.update({
      where: { id: wallpaperId },
      data: {
        isApproved: decision === "APPROVED",
        hiddenByAdmin: false,
        ...(decision === "REJECTED" ?
          { featured: false, editorsPick: false }
        : {}),
      },
    });

    if (decision === "REJECTED") {
      await tx.featuredPlacement.updateMany({
        where: { wallpaperId, active: true },
        data: { active: false },
      });
    }

    await tx.moderationQueue.upsert({
      where: { wallpaperId },
      create: {
        wallpaperId,
        status: decision,
        reviewerId,
        reviewNotes: reviewNotes.trim() || null,
        reviewedAt: now,
      },
      update: {
        status: decision,
        reviewerId,
        reviewNotes: combineNotes(
          existing.moderationQueue?.reviewNotes ?? null,
          reviewNotes,
        ),
        reviewedAt: now,
      },
    });

    return existing;
  });

  if (!updated) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  await recordAdminAuditLog({
    actorId: reviewerId,
    action: `MODERATION_${decision}`,
    targetType: "wallpaper",
    targetId: wallpaperId,
    summary: `${decision === "APPROVED" ? "Approved" : "Rejected"} "${updated.title}"`,
    ...(reviewNotes.trim() ? { metadata: { notes: reviewNotes.trim() } } : {}),
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/admin/audit");
  revalidatePath("/admin");
  revalidatePath("/browse");
  revalidatePath("/upload");
  return { success: true as const };
}

export async function bulkReviewWallpapers(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = bulkReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const { wallpaperIds: rawWallpaperIds, decision, reviewNotes } = parsed.data;
  const wallpaperIds = [...new Set(rawWallpaperIds)];
  if (decision === "REJECTED" && !reviewNotes.trim()) {
    return { success: false as const, error: "NOTES_REQUIRED" as const };
  }

  const reviewerId = authCheck.session.user.id;
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    let count = 0;
    for (const wallpaperId of wallpaperIds) {
      const wallpaper = await tx.wallpaper.findUnique({
        where: { id: wallpaperId },
        select: {
          id: true,
          moderationQueue: { select: { reviewNotes: true } },
        },
      });
      if (!wallpaper) {
        continue;
      }

      await tx.wallpaper.update({
        where: { id: wallpaperId },
        data: {
          isApproved: decision === "APPROVED",
          hiddenByAdmin: false,
          ...(decision === "REJECTED" ?
            { featured: false, editorsPick: false }
          : {}),
        },
      });

      if (decision === "REJECTED") {
        await tx.featuredPlacement.updateMany({
          where: { wallpaperId, active: true },
          data: { active: false },
        });
      }

      await tx.moderationQueue.upsert({
        where: { wallpaperId },
        create: {
          wallpaperId,
          status: decision,
          reviewerId,
          reviewNotes: reviewNotes.trim() || null,
          reviewedAt: now,
        },
        update: {
          status: decision,
          reviewerId,
          reviewNotes: combineNotes(
            wallpaper.moderationQueue?.reviewNotes ?? null,
            reviewNotes,
          ),
          reviewedAt: now,
        },
      });
      count += 1;
    }
    return count;
  });

  await recordAdminAuditLog({
    actorId: reviewerId,
    action: `MODERATION_BULK_${decision}`,
    targetType: "wallpaper",
    targetId: `${updated} items`,
    summary: `Bulk ${decision.toLowerCase()} ${updated} wallpaper submissions`,
    metadata: { count: updated, decision },
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/admin/audit");
  revalidatePath("/admin");
  revalidatePath("/browse");
  revalidatePath("/upload");
  return { success: true as const, data: { updated } };
}

export async function setBan(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = banUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const { userId, banned, banReason, banExpires } = parsed.data;
  if (userId === authCheck.session.user.id) {
    return { success: false as const, error: "CANNOT_BAN_SELF" as const };
  }
  if (banned && !banReason.trim()) {
    return { success: false as const, error: "REASON_REQUIRED" as const };
  }
  if (banned && banExpires && banExpires.getTime() <= Date.now()) {
    return { success: false as const, error: "INVALID_EXPIRY" as const };
  }

  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, email: true },
    });
    if (!target) {
      return { error: "NOT_FOUND" as const };
    }
    if (banned && isPrimaryAdminEmail(target.email)) {
      return { error: "PROTECTED_ADMIN" as const };
    }
    if (banned && target.role === "admin") {
      return { error: "CANNOT_BAN_ADMIN" as const };
    }

    await tx.user.update({
      where: { id: userId },
      data: {
        banned,
        banReason: banned ? banReason.trim() : null,
        banExpires: banned ? (banExpires ?? null) : null,
      },
    });
    if (banned) {
      await tx.session.deleteMany({ where: { userId } });
    }
    return { error: null, email: target.email };
  });

  if (outcome.error) {
    return { success: false as const, error: outcome.error };
  }

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: banned ? "USER_BAN" : "USER_UNBAN",
    targetType: "user",
    targetId: userId,
    summary: `${banned ? "Banned" : "Unbanned"} ${outcome.email}`,
    ...(banned ? { metadata: { reason: banReason.trim() } } : {}),
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function resolveReport(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = reportResolveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const { reportId, decision, hideWallpaper } = parsed.data;
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { wallpaper: { select: { title: true } } },
  });
  if (!report) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const reviewerId = authCheck.session.user.id;
  const now = new Date();

  await prisma.$transaction([
    prisma.report.update({
      where: { id: reportId },
      data: {
        status: decision,
        reviewerId,
        reviewedAt: now,
      },
    }),
    ...(hideWallpaper ?
      [
        prisma.wallpaper.update({
          where: { id: report.wallpaperId },
          data: {
            isPublic: false,
            hiddenByAdmin: true,
            featured: false,
            editorsPick: false,
          },
        }),
        prisma.featuredPlacement.updateMany({
          where: { wallpaperId: report.wallpaperId, active: true },
          data: { active: false },
        }),
      ]
    : []),
  ]);

  await recordAdminAuditLog({
    actorId: reviewerId,
    action: `REPORT_${decision}`,
    targetType: "report",
    targetId: reportId,
    summary: `${decision === "RESOLVED" ? "Resolved" : "Dismissed"} report on "${report.wallpaper.title}"${hideWallpaper ? " (wallpaper hidden)" : ""}`,
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/audit");
  revalidatePath("/browse");
  return { success: true as const };
}

export async function hardDeleteWallpaper(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = hardDeleteWallpaperSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const wallpaper = await prisma.wallpaper.findUnique({
    where: { id: parsed.data.wallpaperId },
    select: {
      id: true,
      title: true,
      originalUrl: true,
      thumb400Url: true,
      thumb800Url: true,
      thumb1920Url: true,
    },
  });
  if (!wallpaper) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const coverUrls = [
    wallpaper.originalUrl,
    wallpaper.thumb400Url,
    wallpaper.thumb800Url,
    wallpaper.thumb1920Url,
  ].filter((value): value is string => Boolean(value));

  await prisma.$transaction([
    ...(coverUrls.length > 0 ?
      [
        prisma.collection.updateMany({
          where: { coverUrl: { in: coverUrls } },
          data: { coverUrl: null },
        }),
      ]
    : []),
    prisma.wallpaper.delete({ where: { id: wallpaper.id } }),
  ]);

  const keys = coverUrls
    .map((url) => extractS3Key(url))
    .filter((key): key is string => Boolean(key));

  if (keys.length > 0) {
    await deleteManyFromS3(keys);
  }

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "WALLPAPER_HARD_DELETE",
    targetType: "wallpaper",
    targetId: wallpaper.id,
    summary: `Permanently deleted "${wallpaper.title}"`,
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/admin/audit");
  revalidatePath("/admin");
  revalidatePath("/browse");
  return { success: true as const };
}

export async function createReport(input: unknown) {
  const authCheck = await requireUnlockedAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }
  const { session } = authCheck;

  const rateCheck = await consumeRateLimit({
    key: `report:${session.user.id}`,
    limit: 15,
    windowMs: 60 * 60 * 1000,
  });
  if (!rateCheck.allowed) {
    return { success: false as const, error: "RATE_LIMITED" as const };
  }

  const parsed = createReportSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const { wallpaperId, reason, details } = parsed.data;
  if (reason === "OTHER" && !details.trim()) {
    return { success: false as const, error: "DETAILS_REQUIRED" as const };
  }

  const wallpaper = await prisma.wallpaper.findFirst({
    where: {
      id: wallpaperId,
      ...publicWallpaperWhere(),
    },
    select: { id: true, uploaderId: true },
  });
  if (!wallpaper) {
    return { success: false as const, error: "NOT_AVAILABLE" as const };
  }
  if (wallpaper.uploaderId === session.user.id) {
    return { success: false as const, error: "CANNOT_REPORT_OWN" as const };
  }

  const reportOutcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "wallpaper" WHERE id = ${wallpaperId} FOR UPDATE`;
    const existing = await tx.report.findFirst({
      where: {
        wallpaperId,
        reporterId: session.user.id,
        status: "PENDING",
      },
      select: { id: true },
    });
    if (existing) {
      return { duplicate: true as const, id: null };
    }

    const created = await tx.report.create({
      data: {
        wallpaperId,
        reporterId: session.user.id,
        reason,
        details: details.trim() || null,
        status: "PENDING",
      },
      select: { id: true },
    });
    return { duplicate: false as const, id: created.id };
  });

  if (reportOutcome.duplicate || !reportOutcome.id) {
    return { success: false as const, error: "ALREADY_REPORTED" as const };
  }

  revalidatePath("/admin/moderation");
  revalidatePath("/admin/reports");
  revalidatePath("/dashboard");
  return { success: true as const, data: { id: reportOutcome.id } };
}
