import PageHeader from "@/components/UI/PageHeader";
import { TableCardSkeleton } from "@/components/UI/Skeletons";
import { createMetadata } from "@/lib/metadata";
import { flagsSearchParamsSchema } from "@/lib/zodSchema";
import { Suspense } from "react";
import FlagsContent from "@/components/Admin/Sections/FlagsContent";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Flags",
  description: "Control featured flags and editor's picks on Lumiwalls",
});

const firstParam = (
  value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

type FlagsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const FlagsPage = async ({ searchParams }: FlagsPageProps) => {
  const raw = await searchParams;
  const parsed = flagsSearchParamsSchema.safeParse({
    q: firstParam(raw.q),
    flag: firstParam(raw.flag),
    page: firstParam(raw.page),
  });
  const params =
    parsed.success ? parsed.data : flagsSearchParamsSchema.parse({});

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Curation"
        title="Flags"
        description="Control featured flags and editor's picks."
      />
      <Suspense fallback={<TableCardSkeleton rows={6} />}>
        <FlagsContent params={params} />
      </Suspense>
    </div>
  );
};

export default FlagsPage;
