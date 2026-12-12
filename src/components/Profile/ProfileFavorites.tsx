import BrowseGrid from "@/components/Browse/BrowseGrid";
import { GallerySyncProvider } from "@/components/Browse/GallerySyncContext";
import WallpaperPreview from "@/components/Browse/WallpaperPreview";
import type { BrowseWallpaper } from "@/components/Browse/browse-types";
import { ProfileNav } from "@/components/Profile/ProfileNav";
import EmptyState from "@/components/UI/EmptyState";
import { buttonVariants } from "@/components/shadcnui/button";
import { getActiveSession } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { publicWallpaperWhere } from "@/lib/database/visibility";
import { CompassIcon, HeartIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

type ProfileFavoritesProps = {
  previewSlug?: string;
};

const ProfileFavorites = async ({
  previewSlug = "",
}: ProfileFavoritesProps) => {
  const session = await getActiveSession();
  if (!session?.user) {
    return null;
  }

  const visibleWallpaperWhere = publicWallpaperWhere();

  const [favorites, userBoards] = await Promise.all([
    prisma.favorite.findMany({
      where: {
        userId: session.user.id,
        wallpaper: visibleWallpaperWhere,
      },
      orderBy: { createdAt: "desc" },
      take: 48,
      select: {
        wallpaper: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            uploader: { select: { name: true, handle: true, image: true } },
            tags: {
              take: 5,
              include: {
                tag: { select: { id: true, name: true, slug: true } },
              },
            },
            _count: { select: { favorites: true } },
          },
        },
      },
    }),
    prisma.collection.findMany({
      where: { ownerId: session.user.id, isCurated: false },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        isPublicToMembers: true,
        _count: { select: { items: true } },
        items: { select: { wallpaperId: true } },
      },
    }),
  ]);

  const wallpaperIds = favorites.map((item) => item.wallpaper.id);
  const reportedRows =
    wallpaperIds.length > 0 ?
      await prisma.report.findMany({
        where: {
          reporterId: session.user.id,
          wallpaperId: { in: wallpaperIds },
          status: "PENDING",
        },
        select: { wallpaperId: true },
      })
    : [];
  const reportedIds = reportedRows.map((row) => row.wallpaperId);

  const boardMembershipByWallpaper = new Map<string, string[]>();
  for (const board of userBoards) {
    for (const item of board.items) {
      const list = boardMembershipByWallpaper.get(item.wallpaperId) ?? [];
      list.push(board.id);
      boardMembershipByWallpaper.set(item.wallpaperId, list);
    }
  }

  const gridItems: BrowseWallpaper[] = favorites.map(({ wallpaper: row }) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    thumb400Url: row.thumb400Url,
    thumb800Url: row.thumb800Url,
    thumb1920Url: row.thumb1920Url,
    originalUrl: row.originalUrl,
    blurDataUrl: row.blurDataUrl,
    width: row.width,
    height: row.height,
    format: row.format,
    fileSize: row.fileSize,
    aspectRatio: row.aspectRatio,
    dominantColors: row.dominantColors,
    featured: row.featured,
    editorsPick: row.editorsPick,
    downloadCount: row.downloadCount,
    viewCount: row.viewCount,
    favoriteCount: row._count.favorites,
    favoritedByMe: true,
    boardIds: boardMembershipByWallpaper.get(row.id) ?? [],
    createdAt: row.createdAt,
    category: row.category,
    uploader: row.uploader,
    tags: row.tags,
  }));

  const previewItem =
    previewSlug ?
      (gridItems.find((item) => item.slug === previewSlug) ?? null)
    : null;

  return (
    <div className="grid w-full gap-6">
      <ProfileNav activeTab="favorites" />

      <div className="border-border/60 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid min-w-0 gap-1">
          <p className="text-eyebrow text-primary font-semibold tracking-wide uppercase">
            Saved
          </p>
          <h2 className="font-heading text-h2 font-semibold tracking-tight">
            Favorites
          </h2>
          <p className="text-body-sm text-muted-foreground text-pretty">
            Wallpapers you have hearted across Lumiwalls.
          </p>
        </div>
        <Link
          href={"/browse" as Route}
          className={buttonVariants({ variant: "outline", size: "sm" })}>
          <CompassIcon data-icon="inline-start" />
          Explore gallery
        </Link>
      </div>

      <GallerySyncProvider
        initialWallpapers={gridItems}
        initialBoards={userBoards.map((board) => ({
          id: board.id,
          title: board.title,
          slug: board.slug,
          isPublicToMembers: board.isPublicToMembers,
          itemCount: board._count.items,
        }))}>
        {gridItems.length === 0 ?
          <EmptyState
            icon={HeartIcon}
            title="No saved favorites yet"
            description="Browse the gallery and heart any wallpaper to save it here."
            action={
              <Link
                href={"/browse" as Route}
                className={buttonVariants({ variant: "outline", size: "sm" })}>
                <CompassIcon data-icon="inline-start" />
                Browse gallery
              </Link>
            }
          />
        : <BrowseGrid
            wallpapers={gridItems}
            reportedIds={reportedIds}
          />
        }

        <WallpaperPreview
          wallpapers={gridItems}
          previewWallpaper={previewItem}
          reportedIds={reportedIds}
        />
      </GallerySyncProvider>
    </div>
  );
};

export default ProfileFavorites;
