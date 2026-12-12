import PageHeader from "@/components/UI/PageHeader";
import { buttonVariants } from "@/components/shadcnui/button";
import { requireAdminUser } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import { ArrowRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Suspense } from "react";
import DashboardLinks from "@/components/Admin/Dashboard/AdminDashboardLinks";
import DashboardModeration from "@/components/Admin/Dashboard/AdminDashboardModeration";
import DashboardRecent from "@/components/Admin/Dashboard/AdminDashboardRecent";
import {
  LinksSkeleton,
  MonitorsSkeleton,
  StatsSkeleton,
  TrendSkeleton,
  WatchlistSkeleton,
} from "@/components/Admin/Dashboard/AdminDashboardSkeletons";
import DashboardStats from "@/components/Admin/Dashboard/AdminDashboardStats";
import DashboardTrend from "@/components/Admin/Dashboard/AdminDashboardTrend";
import { TREND_DAYS } from "@/lib/trends";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Admin Dashboard",
  description: "Admin dashboard overview on Lumiwalls",
});

const AdminDashboardPage = async () => {
  await requireAdminUser();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Administration"
        title="Admin dashboard"
        description={`Platform overview for the last ${TREND_DAYS} days.`}
        actions={
          <Link
            href={"/admin/analytics" as Route}
            className={buttonVariants({ variant: "outline", size: "sm" })}>
            View analytics
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        }
      />

      <Suspense fallback={<StatsSkeleton />}>
        <DashboardStats />
      </Suspense>

      <Suspense fallback={<TrendSkeleton />}>
        <DashboardTrend />
      </Suspense>

      <Suspense fallback={<LinksSkeleton />}>
        <DashboardLinks />
      </Suspense>

      <Suspense fallback={<MonitorsSkeleton />}>
        <DashboardModeration />
      </Suspense>

      <Suspense fallback={<WatchlistSkeleton />}>
        <DashboardRecent />
      </Suspense>
    </div>
  );
};

export default AdminDashboardPage;
