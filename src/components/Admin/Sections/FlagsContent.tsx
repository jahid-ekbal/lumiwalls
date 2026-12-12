import FlagsClient from "@/components/Admin/FlagsClient";
import { requireAdminUser } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import type { FlagsSearchParamsType } from "@/lib/zodSchema";
import type { Prisma } from "@generated/prisma/client";

const PAGE_SIZE = 12;

type Props = {
  params: FlagsSearchParamsType;
};

const FlagsContent = async ({ params }: Props) => {
  await requireAdminUser();
  const query = params.q.trim();

  const flagClauses: Prisma.WallpaperWhereInput[] = [
    { isApproved: true, isPublic: true },
  ];
  if (params.flag === "featured") {
    flagClauses.push({ featured: true });
  } else if (params.flag === "pick") {
    flagClauses.push({ editorsPick: true });
  } else if (params.flag === "both") {
    flagClauses.push({ featured: true, editorsPick: true });
  } else {
    flagClauses.push({ OR: [{ featured: true }, { editorsPick: true }] });
  }
  if (query !== "") {
    flagClauses.push({
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { uploader: { email: { contains: query, mode: "insensitive" } } },
      ],
    });
  }
  const flagWhere: Prisma.WallpaperWhereInput = { AND: flagClauses };

  const [flagTotal, flagRows] = await Promise.all([
    prisma.wallpaper.count({ where: flagWhere }),
    prisma.wallpaper.findMany({
      where: flagWhere,
      orderBy: { updatedAt: "desc" },
      skip: (params.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        thumb400Url: true,
        featured: true,
        editorsPick: true,
        uploader: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(flagTotal / PAGE_SIZE));

  return (
    <FlagsClient
      count={flagTotal}
      totalPages={totalPages}
      flags={flagRows.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        thumb400Url: item.thumb400Url,
        featured: item.featured,
        editorsPick: item.editorsPick,
        uploader: item.uploader,
      }))}
    />
  );
};

export default FlagsContent;
