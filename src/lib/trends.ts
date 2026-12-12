import type { EngagementPoint } from "@/components/Admin/AdminEngagementChart";
import type { TrendPoint } from "@/components/Admin/AdminTrendChart";
import type { UploadTrendPoint } from "@/components/Dashboard/UserUploadsTrendChart";
import { formatUtcDayLabel } from "@/lib/format";

export const TREND_DAYS = 30;

export const toDayKey = (date: Date) => date.toISOString().slice(0, 10);

export type DailyCountRow = {
  day: string;
  count: number;
};

const createUtcDayBuckets = <T>(
  now: Date,
  days: number,
  createEmpty: () => T,
): Map<string, T> => {
  const buckets = new Map<string, T>();

  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now);
    day.setUTCDate(now.getUTCDate() - i);
    buckets.set(toDayKey(day), createEmpty());
  }

  return buckets;
};

export const buildTrend = (
  wallpaperDates: Date[],
  userDates: Date[],
  now: Date,
  days = TREND_DAYS,
): TrendPoint[] => {
  const buckets = createUtcDayBuckets(now, days, () => ({
    wallpapers: 0,
    users: 0,
  }));

  for (const date of wallpaperDates) {
    const bucket = buckets.get(toDayKey(date));
    if (bucket) {
      bucket.wallpapers += 1;
    }
  }

  for (const date of userDates) {
    const bucket = buckets.get(toDayKey(date));
    if (bucket) {
      bucket.users += 1;
    }
  }

  return [...buckets.entries()].map(([date, counts]) => ({
    date,
    label: formatUtcDayLabel(date),
    ...counts,
  }));
};

export const buildEngagementTrend = (
  viewRows: DailyCountRow[],
  downloadRows: DailyCountRow[],
  favoriteRows: DailyCountRow[],
  now: Date,
  days: number,
): EngagementPoint[] => {
  const buckets = createUtcDayBuckets(now, days, () => ({
    views: 0,
    downloads: 0,
    favorites: 0,
  }));

  for (const row of viewRows) {
    const bucket = buckets.get(row.day);
    if (bucket) {
      bucket.views += row.count;
    }
  }

  for (const row of downloadRows) {
    const bucket = buckets.get(row.day);
    if (bucket) {
      bucket.downloads += row.count;
    }
  }

  for (const row of favoriteRows) {
    const bucket = buckets.get(row.day);
    if (bucket) {
      bucket.favorites += row.count;
    }
  }

  return [...buckets.entries()].map(([date, counts]) => ({
    date,
    label: formatUtcDayLabel(date),
    ...counts,
  }));
};

export const buildUploadTrend = (
  uploadDates: Date[],
  now: Date,
  days = TREND_DAYS,
): UploadTrendPoint[] => {
  const buckets = createUtcDayBuckets(now, days, () => ({ uploads: 0 }));

  for (const date of uploadDates) {
    const bucket = buckets.get(toDayKey(date));
    if (bucket) {
      bucket.uploads += 1;
    }
  }

  return [...buckets.entries()].map(([date, counts]) => ({
    date,
    label: formatUtcDayLabel(date),
    ...counts,
  }));
};
