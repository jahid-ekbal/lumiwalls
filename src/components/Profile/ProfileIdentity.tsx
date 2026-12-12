import { ProfileNav } from "@/components/Profile/ProfileNav";
import ProfileStudio from "@/components/Profile/ProfileStudio";
import { getActiveSession } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { activeUserWhere, publicWallpaperWhere } from "@/lib/database/visibility";
import { parseProfileDecorations } from "@/lib/profileDecorations";

const ProfileIdentity = async () => {
  const session = await getActiveSession();
  if (!session?.user) {
    return null;
  }

  const activeUsers = activeUserWhere();
  const visibleWallpapers = publicWallpaperWhere();

  const [user, personalBoards] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        bannerUrl: true,
        bio: true,
        location: true,
        handle: true,
        profileDecorations: true,
        createdAt: true,
        followers: {
          where: { follower: activeUsers },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            follower: {
              select: { id: true, name: true, handle: true, image: true },
            },
          },
        },
        following: {
          where: { following: activeUsers },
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
            wallpapers: true,
            favorites: { where: { wallpaper: visibleWallpapers } },
            followers: { where: { follower: activeUsers } },
            following: { where: { following: activeUsers } },
          },
        },
      },
    }),
    prisma.collection.findMany({
      where: {
        ownerId: session.user.id,
        isCurated: false,
      },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        slug: true,
        coverUrl: true,
        _count: { select: { items: true } },
      },
    }),
  ]);

  if (!user) {
    return null;
  }

  return (
    <ProfileStudio
      routeMode="profile"
      isOwner={true}
      topBarSlot={<ProfileNav activeTab="identity" />}
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        bannerUrl: user.bannerUrl,
        bio: user.bio,
        location: user.location,
        handle: user.handle,
        createdAt: user.createdAt.toISOString(),
        counts: {
          wallpapers: user._count.wallpapers,
          favorites: user._count.favorites,
          followers: user._count.followers,
          following: user._count.following,
        },
        followers: user.followers.map((row) => row.follower),
        following: user.following.map((row) => row.following),
        decorations: parseProfileDecorations(user.profileDecorations),
      }}
      boards={personalBoards.map((board) => ({
        id: board.id,
        title: board.title,
        slug: board.slug,
        coverUrl: board.coverUrl,
        itemCount: board._count.items,
      }))}
    />
  );
};

export default ProfileIdentity;
