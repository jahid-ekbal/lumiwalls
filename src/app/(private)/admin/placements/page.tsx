import PageHeader from "@/components/UI/PageHeader";
import { TableCardSkeleton } from "@/components/UI/Skeletons";
import { createMetadata } from "@/lib/metadata";
import { placementsSearchParamsSchema } from "@/lib/zodSchema";
import { Suspense } from "react";
import PlacementsContent from "@/components/Admin/Sections/PlacementsContent";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Placements",
  description: "Create and manage scheduled wallpaper placements on Lumiwalls",
});

const firstParam = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

type PlacementsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const PlacementsPage = async ({ searchParams }: PlacementsPageProps) => {
  const raw = await searchParams;
  const parsed = placementsSearchParamsSchema.safeParse({
    q: firstParam(raw.q),
    placement: firstParam(raw.placement),
    window: firstParam(raw.window),
    sort: firstParam(raw.sort),
    page: firstParam(raw.page),
  });
  const params =
    parsed.success ? parsed.data : placementsSearchParamsSchema.parse({});

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Curation"
        title="Placements"
        description="Create and manage scheduled wallpaper placements."
      />
      <Suspense fallback={<TableCardSkeleton rows={6} />}>
        <PlacementsContent params={params} />
      </Suspense>
    </div>
  );
};

export default PlacementsPage;
