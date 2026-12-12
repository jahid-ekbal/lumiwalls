import ProfileFavorites from "@/components/Profile/ProfileFavorites";
import ProfileIdentity from "@/components/Profile/ProfileIdentity";
import { requireActiveUser } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import { profileParamsSchema } from "@/lib/zodSchema";
import { redirect } from "next/navigation";
import type { Route } from "next";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Profile",
  description: "Your member identity and account security on Lumiwalls",
});

const firstParam = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

type ProfilePageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const ProfilePage = async ({ searchParams }: ProfilePageProps) => {
  const session = await requireActiveUser();
  const raw = await searchParams;
  const parsed = profileParamsSchema.safeParse({ tab: firstParam(raw.tab) });
  const { tab } = parsed.success ? parsed.data : profileParamsSchema.parse({});
  const forceReset =
    firstParam(raw.forceReset) === "1" || session.user.mustChangePassword;

  // Legacy tab=security bookmarks / links redirect to the dedicated route.
  if (tab === "security") {
    redirect(
      ("/profile/security" + (forceReset ? "?forceReset=1" : "")) as Route,
    );
  }

  if (tab === "favorites") {
    const previewSlug = (firstParam(raw.preview) ?? "").trim();
    return <ProfileFavorites previewSlug={previewSlug} />;
  }

  return <ProfileIdentity />;
};

export default ProfilePage;
