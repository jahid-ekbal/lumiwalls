"use client";

import { downloadCSV } from "@/components/Admin/csvExport";
import EmptyState from "@/components/UI/EmptyState";
import { Button } from "@/components/shadcnui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/shadcnui/chart";
import { formatCount } from "@/lib/format";
import { ActivityIcon, DownloadIcon, EyeIcon, HeartIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

export type EngagementPoint = {
  date: string;
  label: string;
  views: number;
  downloads: number;
  favorites: number;
};

type SeriesKey = "views" | "downloads" | "favorites";

const chartConfig = {
  views: {
    label: "Views",
    color: "var(--chart-2)",
  },
  downloads: {
    label: "Downloads",
    color: "var(--chart-1)",
  },
  favorites: {
    label: "Favorites",
    color: "var(--chart-5)",
  },
} satisfies ChartConfig;

const SERIES_META: {
  key: SeriesKey;
  label: string;
  colorVar: string;
  dashArray?: string;
  icon: typeof EyeIcon;
}[] = [
  {
    key: "views",
    label: "Views",
    colorVar: "var(--chart-2)",
    icon: EyeIcon,
  },
  {
    key: "downloads",
    label: "Downloads",
    colorVar: "var(--chart-1)",
    dashArray: "6 3",
    icon: DownloadIcon,
  },
  {
    key: "favorites",
    label: "Favorites",
    colorVar: "var(--chart-5)",
    dashArray: "2 3",
    icon: HeartIcon,
  },
];

const AdminEngagementChart = ({
  data,
  days,
}: {
  data: EngagementPoint[];
  days: number;
}) => {
  const summaryId = useId();
  const [visibleSeries, setVisibleSeries] = useState<
    Record<SeriesKey, boolean>
  >({
    views: true,
    downloads: true,
    favorites: true,
  });

  const totals = useMemo(() => {
    let views = 0;
    let downloads = 0;
    let favorites = 0;
    for (const point of data) {
      views += point.views;
      downloads += point.downloads;
      favorites += point.favorites;
    }
    const conversionPct =
      views > 0 ? Math.round((downloads / views) * 1000) / 10 : 0;
    return { views, downloads, favorites, conversionPct };
  }, [data]);

  const hasActivity =
    data.length > 0 &&
    (totals.views > 0 || totals.downloads > 0 || totals.favorites > 0);

  const activeSeriesCount = Object.values(visibleSeries).filter(Boolean).length;

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => {
      if (prev[key] && activeSeriesCount <= 1) {
        return prev;
      }
      return { ...prev, [key]: !prev[key] };
    });
  };

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="bg-info/10 border-info/20 rounded-2xl border p-3">
          <p className="text-info text-xs font-medium">{`Views (${days}d)`}</p>
          <p className="text-foreground text-xl font-semibold tabular-nums">
            {formatCount(totals.views)}
          </p>
        </div>
        <div className="bg-primary/10 border-primary/20 rounded-2xl border p-3">
          <p className="text-primary text-xs font-medium">{`Downloads (${days}d)`}</p>
          <p className="text-foreground text-xl font-semibold tabular-nums">
            {formatCount(totals.downloads)}
          </p>
        </div>
        <div className="bg-bloom/10 border-bloom/20 rounded-2xl border p-3">
          <p className="text-bloom text-xs font-medium">{`Favorites (${days}d)`}</p>
          <p className="text-foreground text-xl font-semibold tabular-nums">
            {formatCount(totals.favorites)}
          </p>
        </div>
        <div className="bg-warning/10 border-warning/25 rounded-2xl border p-3">
          <p className="text-warning text-xs font-medium">
            Download / view rate
          </p>
          <p className="text-foreground text-xl font-semibold tabular-nums">
            {`${totals.conversionPct}%`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Toggle engagement series"
          className="flex flex-wrap items-center gap-2">
          {SERIES_META.map((series) => {
            const Icon = series.icon;
            const active = visibleSeries[series.key];
            return (
              <Button
                key={series.key}
                type="button"
                size="xs"
                variant={active ? "secondary" : "outline"}
                aria-pressed={active}
                onClick={() => toggleSeries(series.key)}
                className="gap-2 rounded-full">
                <Icon
                  aria-hidden="true"
                  data-icon="inline-start"
                />
                <svg
                  aria-hidden="true"
                  width="18"
                  height="6"
                  viewBox="0 0 18 6"
                  className="shrink-0">
                  <line
                    x1="0"
                    y1="3"
                    x2="18"
                    y2="3"
                    stroke={series.colorVar}
                    strokeWidth="2.5"
                    strokeDasharray={series.dashArray}
                    opacity={active ? 1 : 0.4}
                  />
                </svg>
                <span>{series.label}</span>
              </Button>
            );
          })}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!hasActivity}
          onClick={() =>
            downloadCSV(
              `engagement-${days}d.csv`,
              ["date", "views", "downloads", "favorites"],
              data.map((point) => [
                point.date,
                point.views,
                point.downloads,
                point.favorites,
              ]),
            )
          }>
          <DownloadIcon data-icon="inline-start" />
          Export CSV
        </Button>
      </div>

      <p
        id={summaryId}
        className="sr-only">
        {`Audience engagement for the last ${days} days. Views: ${totals.views}. Downloads: ${totals.downloads}. Favorites: ${totals.favorites}.`}
      </p>

      {!hasActivity ?
        <EmptyState
          compact={true}
          icon={ActivityIcon}
          title="No audience engagement in this window"
          description="No wallpaper views, downloads, or favorites were logged during this period."
        />
      : <div aria-describedby={summaryId}>
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-64">
            <AreaChart
              accessibilityLayer
              data={data}
              margin={{
                left: 0,
                right: 12,
              }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={days <= 7 ? 8 : 24}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                width={36}
                allowDecimals={false}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              {visibleSeries.views ?
                <Area
                  dataKey="views"
                  type="monotone"
                  animationDuration={250}
                  fill="var(--color-views)"
                  fillOpacity={0.22}
                  stroke="var(--color-views)"
                  strokeWidth={2}
                />
              : null}
              {visibleSeries.downloads ?
                <Area
                  dataKey="downloads"
                  type="monotone"
                  animationDuration={250}
                  fill="var(--color-downloads)"
                  fillOpacity={0.16}
                  stroke="var(--color-downloads)"
                  strokeWidth={2}
                  strokeDasharray="6 3"
                />
              : null}
              {visibleSeries.favorites ?
                <Area
                  dataKey="favorites"
                  type="monotone"
                  animationDuration={250}
                  fill="var(--color-favorites)"
                  fillOpacity={0.14}
                  stroke="var(--color-favorites)"
                  strokeWidth={2}
                  strokeDasharray="2 3"
                />
              : null}
            </AreaChart>
          </ChartContainer>
        </div>
      }
    </div>
  );
};

export default AdminEngagementChart;
