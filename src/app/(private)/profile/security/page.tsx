import { requireActiveUser } from "@/lib/auth/session";
import ProfileSecurity from "@/app/(private)/profile/_components/profile-security";

export const dynamic = "force-dynamic";

type SecurityPageProps = {
  searchParams: Promise<{ forceReset?: string }>;
};

const SecurityPage = async ({ searchParams }: SecurityPageProps) => {
  const session = await requireActiveUser();
  const raw = await searchParams;
  const forceReset = raw.forceReset === "1" || session.user.mustChangePassword;

  return <ProfileSecurity forceReset={forceReset} />;
};

export default SecurityPage;