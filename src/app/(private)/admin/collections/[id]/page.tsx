import { AdminDetailSkeleton } from "@/components/UI/Skeletons";
import { createMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import CollectionDetailContent from "@/components/Admin/Sections/CollectionDetailContent";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Collection detail",
  description: "Manage items in a collection on Lumiwalls",
});

type Props = {
  params: Promise<{ id: string }>;
};

const CollectionDetailPage = async ({ params }: Props) => {
  const { id } = await params;
  return (
    <div className="grid gap-6">
      <Suspense fallback={<AdminDetailSkeleton />}>
        <CollectionDetailContent collectionId={id} />
      </Suspense>
    </div>
  );
};

export default CollectionDetailPage;
