import SettingsClient from "@/components/Settings/SettingsClient";
import { requireActiveUser } from "@/lib/auth/session";
import prisma from "@/lib/database/dbClient";
import { createMetadata } from "@/lib/metadata";
import { isPrimaryAdminEmail } from "@/server/admin";
import type { Route } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Settings",
  description: "Manage your profile details and appearance on Lumiwalls",
});

const firstParam = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

type SettingsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const SettingsPage = async ({ searchParams }: SettingsPageProps) => {
  const raw = await searchParams;
  if (firstParam(raw.tab) === "help") {
    redirect("/settings/help" as Route);
  }

  const session = await requireActiveUser();

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      bio: true,
      location: true,
      handle: true,
    },
  });

  if (!user) {
    redirect("/");
  }

  return (
    <SettingsClient
      initialName={user.name}
      initialBio={user.bio ?? ""}
      initialLocation={user.location ?? ""}
      initialHandle={user.handle ?? ""}
      email={user.email}
      isProtectedAdmin={isPrimaryAdminEmail(user.email)}
    />
  );
};

export default SettingsPage;
