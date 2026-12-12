import PageHeader from "@/components/UI/PageHeader";
import { requireActiveUser } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import DashboardActivityFeed from "@/components/Dashboard/DashboardActivityFeed";
import DashboardFavorites from "@/components/Dashboard/DashboardFavorites";
import {
  ActivitySkeleton,
  FavoritesSkeleton,
  ReportsSkeleton,
  StatsSkeleton,
  StorageSkeleton,
  TrendSkeleton,
  UploadsSkeleton,
} from "@/components/Dashboard/DashboardSkeletons";
import DashboardReports from "@/components/Dashboard/DashboardReports";
import DashboardStats from "@/components/Dashboard/DashboardStats";
import DashboardStorage from "@/components/Dashboard/DashboardStorage";
import DashboardUploadsList from "@/components/Dashboard/DashboardUploadsList";
import DashboardUploadsTrend from "@/components/Dashboard/DashboardUploadsTrend";
import { TREND_DAYS } from "@/lib/trends";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Dashboard",
  description: "Your personal dashboard overview on Lumiwalls",
});

const DashboardPage = async () => {
  await requireActiveUser();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Personal overview"
        title="Dashboard"
        description={`Your uploads, favorites, and activity over the last ${TREND_DAYS} days and beyond.`}
      />

      <Suspense fallback={<StatsSkeleton />}>
        <DashboardStats />
      </Suspense>

      <Suspense fallback={<TrendSkeleton />}>
        <DashboardUploadsTrend />
      </Suspense>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Suspense fallback={<FavoritesSkeleton />}>
          <DashboardFavorites />
        </Suspense>
        <Suspense fallback={<UploadsSkeleton />}>
          <DashboardUploadsList />
        </Suspense>
      </div>

      <Suspense fallback={<ActivitySkeleton />}>
        <DashboardActivityFeed />
      </Suspense>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Suspense fallback={<ReportsSkeleton />}>
          <DashboardReports />
        </Suspense>
        <Suspense fallback={<StorageSkeleton />}>
          <DashboardStorage />
        </Suspense>
      </div>
    </div>
  );
};

export default DashboardPage;
