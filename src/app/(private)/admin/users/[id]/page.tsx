import { AdminDetailSkeleton } from "@/components/UI/Skeletons";
import { requireAdminUser } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import UserDetailContent from "@/components/Admin/Sections/UserDetailContent";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "User detail",
  description: "Inspect a user account on Lumiwalls",
});

type Props = {
  params: Promise<{ id: string }>;
};

const UserDetailPage = async ({ params }: Props) => {
  await requireAdminUser();
  const { id } = await params;
  return (
    <div className="grid gap-6">
      <Suspense fallback={<AdminDetailSkeleton />}>
        <UserDetailContent userId={id} />
      </Suspense>
    </div>
  );
};

export default UserDetailPage;
