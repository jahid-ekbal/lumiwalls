import HelpCenterClient from "@/components/Settings/HelpCenterClient";
import { requireActiveUser } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Help & Feature Guide",
  description:
    "Explore detailed documentation for member and administrator tools on Lumiwalls",
});

const SettingsHelpPage = async () => {
  const session = await requireActiveUser();
  const isAdmin = session.user.role === "admin";

  return (
    <HelpCenterClient
      isAdmin={isAdmin}
      userHandle={session.user.handle ?? null}
    />
  );
};

export default SettingsHelpPage;
