import type { Prisma } from "@generated/prisma/client";

export const activeUserWhere = (now = new Date()): Prisma.UserWhereInput => ({
  OR: [{ banned: false }, { banned: null }, { banExpires: { lte: now } }],
});

export const publicWallpaperWhere = (
  now = new Date(),
): Prisma.WallpaperWhereInput => ({
  isApproved: true,
  isPublic: true,
  hiddenByAdmin: false,
  uploader: activeUserWhere(now),
});
