import { redirect } from "next/navigation";

type FeaturedPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const FeaturedPage = async ({ searchParams }: FeaturedPageProps) => {
  const raw = await searchParams;
  const tab = Array.isArray(raw.tab) ? raw.tab[0] : raw.tab;
  redirect(tab === "placements" ? "/admin/placements" : "/admin/flags");
};

export default FeaturedPage;
