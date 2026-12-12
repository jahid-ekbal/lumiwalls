import PlacementsClient from "@/components/Admin/PlacementsClient";
import { requireAdminUser } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import type { PlacementsSearchParamsType } from "@/lib/zodSchema";
import type { Prisma } from "@generated/prisma/client";

const PAGE_SIZE = 12;

type Props = {
  params: PlacementsSearchParamsType;
};

const PlacementsContent = async ({ params }: Props) => {
  await requireAdminUser();
  const query = params.q.trim();
  const now = new Date();

  const placementClauses: Prisma.FeaturedPlacementWhereInput[] = [];
  if (params.placement !== "ALL") {
    placementClauses.push({ placement: params.placement });
  }
  if (params.window === "active") {
    placementClauses.push({
      active: true,
      startAt: { lte: now },
      OR: [{ endAt: null }, { endAt: { gte: now } }],
    });
  } else if (params.window === "upcoming") {
    placementClauses.push({ active: true, startAt: { gt: now } });
  } else if (params.window === "expired") {
    placementClauses.push({
      OR: [{ active: false }, { endAt: { lt: now } }],
    });
  }
  if (query !== "") {
    placementClauses.push({
      wallpaper: { title: { contains: query, mode: "insensitive" } },
    });
  }
  const placementWhere: Prisma.FeaturedPlacementWhereInput =
    placementClauses.length === 0 ? {}
    : placementClauses.length === 1 ? placementClauses[0]
    : { AND: placementClauses };

  const placementOrderBy: Prisma.FeaturedPlacementOrderByWithRelationInput[] =
    params.sort === "newest" ?
      [{ createdAt: "desc" }]
    : [{ priority: "desc" }, { startAt: "desc" }];

  const [placementTotal, placementRows] = await Promise.all([
    prisma.featuredPlacement.count({ where: placementWhere }),
    prisma.featuredPlacement.findMany({
      where: placementWhere,
      orderBy: placementOrderBy,
      skip: (params.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        curator: { select: { id: true, name: true, email: true } },
        wallpaper: {
          select: {
            id: true,
            title: true,
            slug: true,
            thumb400Url: true,
            isPublic: true,
            isApproved: true,
            uploader: { select: { id: true, name: true, email: true } },
          },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(placementTotal / PAGE_SIZE));

  return (
    <PlacementsClient
      count={placementTotal}
      totalPages={totalPages}
      placements={placementRows.map((item) => ({
        id: item.id,
        placement: item.placement,
        startAt: item.startAt.toISOString(),
        endAt: item.endAt?.toISOString() ?? null,
        priority: item.priority,
        active: item.active,
        createdAt: item.createdAt.toISOString(),
        curator: item.curator,
        wallpaper: {
          id: item.wallpaper.id,
          title: item.wallpaper.title,
          slug: item.wallpaper.slug,
          thumb400Url: item.wallpaper.thumb400Url,
          isPublic: item.wallpaper.isPublic,
          isApproved: item.wallpaper.isApproved,
          uploader: item.wallpaper.uploader,
        },
      }))}
    />
  );
};

export default PlacementsContent;
