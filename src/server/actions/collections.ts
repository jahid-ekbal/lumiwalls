"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@generated/prisma/client";
import { requireAdminAction } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { publicWallpaperWhere } from "@/lib/database/visibility";
import { recordAdminAuditLog } from "@/lib/security/auditLog";
import { slugify } from "@/lib/slugify";
import {
  collectionCreateSchema,
  collectionItemSchema,
  collectionReorderSchema,
  collectionUpdateSchema,
  searchQuerySchema,
  wallpaperFlagsSchema,
} from "@/lib/zodSchema";

function revalidateCollections(id?: string, slug?: string) {
  revalidatePath("/admin/collections");
  if (id) {
    revalidatePath(`/admin/collections/${id}`);
  }
  revalidatePath("/collections");
  if (slug) {
    revalidatePath(`/collections/${slug}`);
  }
  revalidatePath("/browse");
}

export async function createCollection(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const slug =
    parsed.data.slug?.trim() ?
      parsed.data.slug.trim()
    : slugify(parsed.data.title);
  if (!slug) {
    return { success: false as const, error: "VALIDATION_ERROR" as const };
  }
  const existing = await prisma.collection.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    return { success: false as const, error: "SLUG_EXISTS" as const };
  }

  let collection: { id: string; slug: string };
  try {
    collection = await prisma.collection.create({
      data: {
        title: parsed.data.title.trim(),
        slug,
        description: parsed.data.description?.trim() || null,
        active: parsed.data.active ?? true,
        isCurated: true,
        isPublicToMembers: parsed.data.active ?? true,
        sortOrder: parsed.data.sortOrder ?? 0,
        curatorId: authCheck.session.user.id,
      },
      select: { id: true, slug: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { success: false as const, error: "SLUG_EXISTS" as const };
    }
    throw error;
  }

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_CREATE",
    targetType: "collection",
    targetId: collection.id,
    summary: `Created curated collection "${parsed.data.title.trim()}"`,
  });

  revalidateCollections(collection.id, collection.slug);
  revalidatePath("/admin/audit");
  return { success: true as const, data: { id: collection.id } };
}

export async function updateCollection(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const slug =
    parsed.data.slug?.trim() ?
      parsed.data.slug.trim()
    : slugify(parsed.data.title);
  if (!slug) {
    return { success: false as const, error: "VALIDATION_ERROR" as const };
  }
  const conflict = await prisma.collection.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (conflict && conflict.id !== parsed.data.id) {
    return { success: false as const, error: "SLUG_EXISTS" as const };
  }

  const existing = await prisma.collection.findFirst({
    where: { id: parsed.data.id, isCurated: true },
    select: { id: true, slug: true },
  });
  if (!existing) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  try {
    await prisma.collection.update({
      where: { id: parsed.data.id },
      data: {
        title: parsed.data.title.trim(),
        slug,
        description: parsed.data.description?.trim() || null,
        active: parsed.data.active ?? true,
        isPublicToMembers: parsed.data.active ?? true,
        sortOrder: parsed.data.sortOrder ?? 0,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { success: false as const, error: "SLUG_EXISTS" as const };
    }
    throw error;
  }

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_UPDATE",
    targetType: "collection",
    targetId: parsed.data.id,
    summary: `Updated collection "${parsed.data.title.trim()}"`,
  });

  revalidateCollections(parsed.data.id, slug);
  if (existing.slug !== slug) {
    revalidatePath(`/collections/${existing.slug}`);
  }
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function deleteCollection(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionUpdateSchema.pick({ id: true }).safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const existing = await prisma.collection.findFirst({
    where: { id: parsed.data.id, isCurated: true },
    select: { id: true, title: true, slug: true },
  });
  if (!existing) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  await prisma.collection.delete({ where: { id: parsed.data.id } });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_DELETE",
    targetType: "collection",
    targetId: existing.id,
    summary: `Deleted collection "${existing.title}"`,
  });

  revalidateCollections(undefined, existing.slug);
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function addCollectionItem(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const collection = await prisma.collection.findFirst({
    where: { id: parsed.data.collectionId, isCurated: true },
    select: { id: true, title: true, slug: true },
  });
  if (!collection) {
    return { success: false as const, error: "COLLECTION_NOT_FOUND" as const };
  }

  const activeVisibility = publicWallpaperWhere();
  const wallpaper =
    (await prisma.wallpaper.findFirst({
      where: { id: parsed.data.wallpaperId, ...activeVisibility },
      select: { id: true, title: true },
    })) ??
    (await prisma.wallpaper.findFirst({
      where: { slug: parsed.data.wallpaperId, ...activeVisibility },
      select: { id: true, title: true },
    }));
  if (!wallpaper) {
    return { success: false as const, error: "NOT_AVAILABLE" as const };
  }

  const duplicate = await prisma.collectionItem.findUnique({
    where: {
      collectionId_wallpaperId: {
        collectionId: parsed.data.collectionId,
        wallpaperId: wallpaper.id,
      },
    },
    select: { id: true },
  });
  if (duplicate) {
    return { success: false as const, error: "ALREADY_ADDED" as const };
  }

  const maxPosition = await prisma.collectionItem.findFirst({
    where: { collectionId: parsed.data.collectionId },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  await prisma.collectionItem.create({
    data: {
      collectionId: parsed.data.collectionId,
      wallpaperId: wallpaper.id,
      position: (maxPosition?.position ?? -1) + 1,
      note: parsed.data.note.trim() || null,
    },
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_ITEM_ADD",
    targetType: "collection",
    targetId: collection.id,
    summary: `Added "${wallpaper.title}" to "${collection.title}"`,
  });

  revalidateCollections(parsed.data.collectionId, collection.slug);
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function removeCollectionItem(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionItemSchema
    .pick({ collectionId: true, wallpaperId: true })
    .safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const existing = await prisma.collectionItem.findUnique({
    where: {
      collectionId_wallpaperId: {
        collectionId: parsed.data.collectionId,
        wallpaperId: parsed.data.wallpaperId,
      },
    },
    select: {
      id: true,
      collection: {
        select: { id: true, title: true, slug: true, isCurated: true },
      },
      wallpaper: { select: { title: true } },
    },
  });
  if (!existing || !existing.collection.isCurated) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  await prisma.collectionItem.delete({ where: { id: existing.id } });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_ITEM_REMOVE",
    targetType: "collection",
    targetId: existing.collection.id,
    summary: `Removed "${existing.wallpaper.title}" from "${existing.collection.title}"`,
  });

  revalidateCollections(parsed.data.collectionId, existing.collection.slug);
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function reorderCollectionItems(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionReorderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const collection = await prisma.collection.findFirst({
    where: { id: parsed.data.collectionId, isCurated: true },
    select: { id: true, title: true, slug: true },
  });
  if (!collection) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const uniqueIds = [...new Set(parsed.data.wallpaperIds)];
  const rows = await prisma.collectionItem.findMany({
    where: {
      collectionId: parsed.data.collectionId,
      wallpaperId: { in: uniqueIds },
    },
    select: { wallpaperId: true },
  });
  if (rows.length !== uniqueIds.length) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  await prisma.$transaction(
    uniqueIds.map((wallpaperId, position) =>
      prisma.collectionItem.update({
        where: {
          collectionId_wallpaperId: {
            collectionId: parsed.data.collectionId,
            wallpaperId,
          },
        },
        data: { position },
      }),
    ),
  );

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_REORDER",
    targetType: "collection",
    targetId: collection.id,
    summary: `Reordered items in "${collection.title}"`,
    metadata: { wallpaperIds: parsed.data.wallpaperIds },
  });

  revalidateCollections(parsed.data.collectionId, collection.slug);
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function setCollectionCover(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = collectionItemSchema
    .pick({ collectionId: true, wallpaperId: true })
    .safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const collection = await prisma.collection.findFirst({
    where: { id: parsed.data.collectionId, isCurated: true },
    select: { id: true, title: true, slug: true },
  });
  if (!collection) {
    return { success: false as const, error: "NOT_FOUND" as const };
  }

  const item = await prisma.collectionItem.findUnique({
    where: {
      collectionId_wallpaperId: {
        collectionId: parsed.data.collectionId,
        wallpaperId: parsed.data.wallpaperId,
      },
    },
    select: {
      wallpaper: {
        select: {
          id: true,
          title: true,
          isApproved: true,
          isPublic: true,
          hiddenByAdmin: true,
          thumb800Url: true,
          thumb400Url: true,
          originalUrl: true,
        },
      },
    },
  });
  if (!item) {
    return {
      success: false as const,
      error: "ITEM_NOT_IN_COLLECTION" as const,
    };
  }
  const wallpaper = item.wallpaper;
  if (!wallpaper.isApproved || !wallpaper.isPublic || wallpaper.hiddenByAdmin) {
    return { success: false as const, error: "NOT_AVAILABLE" as const };
  }

  const cover =
    wallpaper.thumb800Url ?? wallpaper.thumb400Url ?? wallpaper.originalUrl;
  await prisma.collection.update({
    where: { id: parsed.data.collectionId },
    data: { coverUrl: cover },
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "COLLECTION_COVER_UPDATE",
    targetType: "collection",
    targetId: collection.id,
    summary: `Set cover of "${collection.title}" to "${wallpaper.title}"`,
  });

  revalidateCollections(parsed.data.collectionId, collection.slug);
  revalidatePath("/admin/audit");
  return { success: true as const };
}

export async function setWallpaperFlags(input: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error };
  }

  const parsed = wallpaperFlagsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      issues: parsed.error.issues,
    };
  }

  const wallpaper = await prisma.wallpaper.findFirst({
    where: {
      id: parsed.data.wallpaperId,
      ...publicWallpaperWhere(),
    },
    select: { id: true, title: true },
  });
  if (!wallpaper) {
    return { success: false as const, error: "NOT_AVAILABLE" as const };
  }

  await prisma.wallpaper.update({
    where: { id: wallpaper.id },
    data: {
      featured: parsed.data.featured,
      editorsPick: parsed.data.editorsPick,
    },
  });

  await recordAdminAuditLog({
    actorId: authCheck.session.user.id,
    action: "WALLPAPER_FLAGS_UPDATE",
    targetType: "wallpaper",
    targetId: wallpaper.id,
    summary: `Updated flags on "${wallpaper.title}" (featured=${parsed.data.featured}, editorsPick=${parsed.data.editorsPick})`,
  });

  revalidatePath("/admin/collections");
  revalidatePath("/admin/flags");
  revalidatePath("/admin/placements");
  revalidatePath("/admin/audit");
  revalidatePath("/browse");
  return { success: true as const };
}

export async function searchApprovedWallpapers(queryInput: unknown) {
  const authCheck = await requireAdminAction();
  if (!authCheck.authorized) {
    return { success: false as const, error: authCheck.error, items: [] };
  }

  const parsedQuery = searchQuerySchema.safeParse(queryInput);
  if (!parsedQuery.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      items: [],
    };
  }

  const trimmed = parsedQuery.data;
  const items = await prisma.wallpaper.findMany({
    where: {
      ...publicWallpaperWhere(),
      ...(trimmed ?
        {
          OR: [
            { title: { contains: trimmed, mode: "insensitive" } },
            { slug: { contains: trimmed, mode: "insensitive" } },
          ],
        }
      : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 12,
    select: {
      id: true,
      title: true,
      slug: true,
      thumb400Url: true,
    },
  });

  return { success: true as const, items };
}
