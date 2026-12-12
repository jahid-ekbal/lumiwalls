import ProfileStudio from "@/components/Profile/ProfileStudio";
import { buttonVariants } from "@/components/shadcnui/button";
import { Card, CardContent, CardTitle } from "@/components/shadcnui/card";
import { isBanActive, requireActiveUser } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { activeUserWhere, publicWallpaperWhere } from "@/lib/database/visibility";
import { createMetadata } from "@/lib/metadata";
import { parseProfileDecorations } from "@/lib/profileDecorations";
import { cn } from "@/lib/utils";
import { ArrowLeftIcon, ShieldOffIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FollowButton from "@/components/Profile/FollowButton";
import ShareProfileButton from "@/components/Profile/ShareProfileButton";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Creator profile",
  description: "A creator profile on Lumiwalls",
});

type CreatorProfilePageProps = {
  params: Promise<{ handle: string }>;
};

const CreatorProfilePage = async ({ params }: CreatorProfilePageProps) => {
  const session = await requireActiveUser();

  const { handle: rawHandle } = await params;
  let handle = "";
  try {
    handle = decodeURIComponent(rawHandle).toLowerCase();
  } catch {
    notFound();
  }

  const activeFollowerFilter = activeUserWhere();
  const visibleWallpapers = publicWallpaperWhere();

  const profile = await prisma.user.findUnique({
    where: { handle },
    select: {
      id: true,
      name: true,
      email: true,
      handle: true,
      bio: true,
      location: true,
      image: true,
      bannerUrl: true,
      profileDecorations: true,
      createdAt: true,
      banned: true,
      banExpires: true,
      followers: {
        where: { follower: activeFollowerFilter },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          follower: {
            select: { id: true, name: true, handle: true, image: true },
          },
        },
      },
      following: {
        where: { following: activeFollowerFilter },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          following: {
            select: { id: true, name: true, handle: true, image: true },
          },
        },
      },
      _count: {
        select: {
          wallpapers: {
            where: { isApproved: true, isPublic: true, hiddenByAdmin: false },
          },
          followers: { where: { follower: activeFollowerFilter } },
          following: { where: { following: activeFollowerFilter } },
        },
      },
    },
  });

  if (!profile) {
    notFound();
  }

  if (isBanActive(profile)) {
    return (
      <div className="grid w-full place-items-center py-12">
        <Card className="w-full max-w-md">
          <CardContent className="grid justify-items-center gap-3 text-center">
            <ShieldOffIcon className="text-muted-foreground size-8" />
            <CardTitle>This profile is not available</CardTitle>
            <p className="text-muted-foreground text-sm">
              This account is currently suspended and its content is
              unavailable.
            </p>
            <Link
              href={"/browse" as Route}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-fit",
              )}>
              <ArrowLeftIcon
                data-icon="inline-start"
                className="size-4"
              />
              <span>Back to browse</span>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const viewerId = session.user.id;
  const isOwner = viewerId === profile.id;
  const profileHandle = profile.handle ?? "";

  const [viewsAgg, followRow, creatorBoards] = await Promise.all([
    prisma.wallpaper.aggregate({
      where: {
        uploaderId: profile.id,
        isApproved: true,
        isPublic: true,
        hiddenByAdmin: false,
      },
      _sum: { viewCount: true },
    }),
    prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: viewerId,
          followingId: profile.id,
        },
      },
      select: { followerId: true },
    }),
    prisma.collection.findMany({
      where: {
        ownerId: profile.id,
        isCurated: false,
        ...(isOwner ? {} : { isPublicToMembers: true }),
      },
      orderBy: { updatedAt: "desc" },
      take: 12,
      select: {
        id: true,
        title: true,
        slug: true,
        coverUrl: true,
        _count: {
          select: { items: { where: { wallpaper: visibleWallpapers } } },
        },
      },
    }),
  ]);

  const totalViews = viewsAgg._sum.viewCount ?? 0;

  return (
    <ProfileStudio
      routeMode="creator"
      isOwner={isOwner}
      user={{
        id: profile.id,
        name: profile.name,
        email: isOwner ? profile.email : null,
        image: profile.image,
        bannerUrl: profile.bannerUrl,
        bio: profile.bio,
        location: profile.location,
        handle: profileHandle,
        createdAt: profile.createdAt.toISOString(),
        counts: {
          wallpapers: profile._count.wallpapers,
          views: totalViews,
          followers: profile._count.followers,
          following: profile._count.following,
        },
        followers: profile.followers.map((row) => row.follower),
        following: profile.following.map((row) => row.following),
        decorations: parseProfileDecorations(profile.profileDecorations),
      }}
      boards={creatorBoards.map((board) => ({
        id: board.id,
        title: board.title,
        slug: board.slug,
        coverUrl: board.coverUrl,
        itemCount: board._count.items,
      }))}
      topBarSlot={
        <Link
          href={"/browse" as Route}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "w-fit",
          )}>
          <ArrowLeftIcon data-icon="inline-start" />
          <span>Back to browse</span>
        </Link>
      }
      actionsSlot={
        <>
          <ShareProfileButton handle={profileHandle} />
          {!isOwner ?
            <FollowButton
              handle={profileHandle}
              following={Boolean(followRow)}
            />
          : null}
        </>
      }
    />
  );
};

export default CreatorProfilePage;
