"use client";

import EmptyState from "@/components/UI/EmptyState";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/shadcnui/chart";
import { formatBytes } from "@/lib/format";
import { FolderKanbanIcon, HardDriveIcon, ShieldCheckIcon } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

const categoryChartConfig = {
  count: {
    label: "Wallpapers",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

export const CategoryDistributionChart = ({
  categories,
}: {
  categories: { id: string; name: string; count: number }[];
}) => {
  const chartData = useMemo(
    () =>
      categories.slice(0, 8).map((item) => ({
        name: item.name,
        count: item.count,
      })),
    [categories],
  );
  const hasCounts = chartData.some((item) => item.count > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category distribution</CardTitle>
        <CardDescription>
          Top catalog categories by wallpaper count
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasCounts ?
          <EmptyState
            compact={true}
            icon={FolderKanbanIcon}
            title="No categorized wallpapers yet"
            description="Category share will appear once wallpapers are assigned to categories."
          />
        : <ChartContainer
            config={categoryChartConfig}
            className="aspect-auto h-56">
            <BarChart
              accessibilityLayer
              data={chartData}
              layout="vertical"
              margin={{
                left: 8,
                right: 16,
              }}>
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                width={110}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={6}
                barSize={18}
              />
            </BarChart>
          </ChartContainer>
        }
      </CardContent>
    </Card>
  );
};

const moderationChartConfig = {
  count: {
    label: "Wallpapers",
  },
  approved: {
    label: "Approved",
    color: "var(--chart-4)",
  },
  pending: {
    label: "Pending",
    color: "var(--chart-3)",
  },
  rejected: {
    label: "Rejected",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export const ModerationQueueChart = ({
  pending,
  approved,
  rejected,
}: {
  pending: number;
  approved: number;
  rejected: number;
}) => {
  const chartData = useMemo(
    () => [
      { stage: "Approved", count: approved, fill: "var(--color-approved)" },
      { stage: "Pending", count: pending, fill: "var(--color-pending)" },
      { stage: "Rejected", count: rejected, fill: "var(--color-rejected)" },
    ],
    [approved, pending, rejected],
  );
  const total = approved + pending + rejected;

  if (total === 0) {
    return (
      <EmptyState
        compact={true}
        icon={ShieldCheckIcon}
        title="No moderation queue history yet"
        description="Queue decisions will appear as uploads enter review."
      />
    );
  }

  return (
    <ChartContainer
      config={moderationChartConfig}
      className="aspect-auto h-40">
      <BarChart
        accessibilityLayer
        data={chartData}
        margin={{
          left: 0,
          right: 8,
        }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="stage"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={32}
          allowDecimals={false}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel={true} />}
        />
        <Bar
          dataKey="count"
          radius={[6, 6, 0, 0]}
          barSize={36}
        />
      </BarChart>
    </ChartContainer>
  );
};

const FORMAT_PALETTE = [
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-1)",
  "var(--chart-5)",
] as const;

const storageFormatConfig = {
  bytes: {
    label: "Storage",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export const StorageFormatChart = ({
  formats,
}: {
  formats: { format: string; files: number; bytes: number }[];
}) => {
  const chartData = useMemo(
    () =>
      formats.slice(0, 6).map((row, index) => ({
        format: row.format.toUpperCase(),
        bytes: row.bytes,
        files: row.files,
        fill: FORMAT_PALETTE[index % FORMAT_PALETTE.length],
      })),
    [formats],
  );

  if (chartData.length === 0) {
    return (
      <EmptyState
        compact={true}
        icon={HardDriveIcon}
        title="No storage breakdown yet"
        description="Format distribution will populate after wallpapers are stored."
      />
    );
  }

  return (
    <ChartContainer
      config={storageFormatConfig}
      className="aspect-auto h-44">
      <BarChart
        accessibilityLayer
        data={chartData}
        layout="vertical"
        margin={{
          left: 8,
          right: 16,
        }}>
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatBytes(Number(value))}
        />
        <YAxis
          dataKey="format"
          type="category"
          tickLine={false}
          axisLine={false}
          width={72}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value, _name, item) => {
                const payload = item?.payload as
                  { format?: string; files?: number } | undefined;
                return (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-muted-foreground">
                      {`${payload?.format ?? "Format"} (${payload?.files ?? 0} files)`}
                    </span>
                    <span className="font-mono font-medium tabular-nums">
                      {formatBytes(Number(value))}
                    </span>
                  </div>
                );
              }}
            />
          }
        />
        <Bar
          dataKey="bytes"
          radius={6}
          barSize={18}
        />
      </BarChart>
    </ChartContainer>
  );
};
