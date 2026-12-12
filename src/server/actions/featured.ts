"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@generated/prisma/client";
import { requireAdminAction } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { publicWallpaperWhere } from "@/lib/database/visibility";
import { recordAdminAuditLog } from "@/lib/security/auditLog";
import { placementSchema, placementUpdateSchema } from "@/lib/zodSchema";

const flagForPlacement = (placement: string): "featured" | "editorsPick" =>
  placement === "TRENDING" ? "editorsPick" : "featured";

const placementsOfKind = (kind: "featured" | "editorsPick"): ("HERO" | "TRENDING" | "SEASONAL")[] =>
  kind === "featured" ? ["HERO", "SEASONAL"] : ["TRENDING"];

function revalidateFeatured() {
  revalidatePath("/admin/flags");
  revalidatePath("/admin/placements");
  revalidatePath("/admin/collections");
  revalidatePath("/admin/audit");
  revalidatePath("/browse");
}

async function reconcilePlacementFlag(
  tx: Prisma.TransactionClient,
  wallpaperId: string,
  kind: "featured" | "editorsPick",
  now: Date,
) {
  const remaining = await tx.featuredPlacement.count({
    where: {
      wallpaperId,
      active: true,
      startAt: { lte: now },
      placement: { in: placementsOfKind(kind) },
      OR: [{ endAt: null }, { endAt: { gte: now } }],
    },
  });
  await tx.wallpaper.update({
    where: { id: wallpaperId },
    data: { [kind]: remaining > 0 },
  });
}

export async function createPlacement(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = placementSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  if (parsed.data.endAt && parsed.data.endAt <= parsed.data.startAt) {
    return { success: false as const, error: "INVALID_RANGE" as const };
  }
  const activeVisibility = publicWallpaperWhere();
  const eligible =
    (await prisma.wallpaper.findFirst({
      where: { id: parsed.data.wallpaperId, ...activeVisibility },
      select: { id: true, title: true },
    })) ??
    (await prisma.wallpaper.findFirst({
      where: { slug: parsed.data.wallpaperId, ...activeVisibility },
      select: { id: true, title: true },
    }));
  if (!eligible) {
    return { success: false as const, error: "NOT_AVAILABLE" as const };
  }

  const now = new Date();
  const placement = await prisma.$transaction(async (tx) => {
    const created = await tx.featuredPlacement.create({
      data: {
        wallpaperId: eligible.id,
        placement: parsed.data.placement,
        startAt: parsed.data.startAt,
        endAt: parsed.data.endAt ?? null,
        priority: parsed.data.priority ?? 0,
        active: parsed.data.active ?? true,
        curatorId: authCheck.session.user.id,
      },
      select: { id: true },
    });
    await reconcilePlacementFlag(
      tx,
      eligible.id,
      flagForPlacement(parsed.data.placement),
      now,
    );
    return created;
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "PLACEMENT_CREATE",
    targetType: "placement",
    targetId: placement.id,
    summary: `Scheduled ${parsed.data.placement} placement for "${eligible.title}"`,
  });

  revalidateFeatured();
  return { success: true as const, data: { id: placement.id } };
}

export async function updatePlacement(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = placementUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  if (parsed.data.endAt && parsed.data.endAt <= parsed.data.startAt) {
    return { success: false as const, error: "INVALID_RANGE" as const };
  }
  const activeVisibility = publicWallpaperWhere();
  const eligible =
    (await prisma.wallpaper.findFirst({
      where: { id: parsed.data.wallpaperId, ...activeVisibility },
      select: { id: true, title: true },
    })) ??
    (await prisma.wallpaper.findFirst({
      where: { slug: parsed.data.wallpaperId, ...activeVisibility },
      select: { id: true, title: true },
    }));
  if (!eligible) {
    return { success: false as const, error: "NOT_AVAILABLE" as const };
  }

  const existing = await prisma.featuredPlacement.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, wallpaperId: true, placement: true },
  });
  if (!existing) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const now = new Date();
  const oldKind = flagForPlacement(existing.placement);
  const newKind = flagForPlacement(parsed.data.placement);

  await prisma.$transaction(async (tx) => {
    await tx.featuredPlacement.update({
      where: { id: parsed.data.id },
      data: {
        wallpaperId: eligible.id,
        placement: parsed.data.placement,
        startAt: parsed.data.startAt,
        endAt: parsed.data.endAt ?? null,
        priority: parsed.data.priority ?? 0,
        active: parsed.data.active ?? true,
      },
    });
    await reconcilePlacementFlag(tx, existing.wallpaperId, oldKind, now);
    if (existing.wallpaperId !== eligible.id || oldKind !== newKind) {
      await reconcilePlacementFlag(tx, eligible.id, newKind, now);
    }
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "PLACEMENT_UPDATE",
    targetType: "placement",
    targetId: parsed.data.id,
    summary: `Updated ${parsed.data.placement} placement for "${eligible.title}"`,
  });

  revalidateFeatured();
  return { success: true as const };
}

export async function expirePlacement(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = placementUpdateSchema.pick({ id: true }).safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const existing = await prisma.featuredPlacement.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, wallpaperId: true, placement: true },
  });
  if (!existing) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.featuredPlacement.update({
      where: { id: existing.id },
      data: { endAt: now, active: false },
    });
    await reconcilePlacementFlag(
      tx,
      existing.wallpaperId,
      flagForPlacement(existing.placement),
      now,
    );
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "PLACEMENT_EXPIRE",
    targetType: "placement",
    targetId: existing.id,
    summary: `Expired ${existing.placement} placement ${existing.id}`,
  });

  revalidateFeatured();
  return { success: true as const };
}

export async function deletePlacement(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = placementUpdateSchema.pick({ id: true }).safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const existing = await prisma.featuredPlacement.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, wallpaperId: true, placement: true },
  });
  if (!existing) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.featuredPlacement.delete({ where: { id: existing.id } });
    await reconcilePlacementFlag(
      tx,
      existing.wallpaperId,
      flagForPlacement(existing.placement),
      now,
    );
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "PLACEMENT_DELETE",
    targetType: "placement",
    targetId: existing.id,
    summary: `Deleted ${existing.placement} placement ${existing.id}`,
  });

  revalidateFeatured();
  return { success: true as const };
}
