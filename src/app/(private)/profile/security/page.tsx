import { requireActiveUser } from "@/lib/auth/session";
import ProfileSecurity from "@/components/Profile/ProfileSecurity";

export const dynamic = "force-dynamic";

type SecurityPageProps = {
  searchParams: Promise<{ forceReset?: string }>;
};

const SecurityPage = async ({ searchParams }: SecurityPageProps) => {
  const session = await requireActiveUser({ allowPendingPasswordReset: true });
  const raw = await searchParams;
  const forceReset = raw.forceReset === "1" || session.user.mustChangePassword;

  return <ProfileSecurity forceReset={forceReset} />;
};

export default SecurityPage;
