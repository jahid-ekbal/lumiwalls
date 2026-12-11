import { Card } from "@/components/shadcnui/card";
import { Skeleton } from "@/components/shadcnui/skeleton";

const CreatorProfileLoading = () => {
  return (
    <div className="grid w-full gap-6">
      <Skeleton className="h-8 w-36" />

      <Card className="gap-0 overflow-hidden py-0">
        <Skeleton className="h-44 w-full rounded-none sm:h-56" />
        <div className="-mt-10 grid gap-4 px-4 pb-6 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <Skeleton className="size-20 rounded-full" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
          <div className="grid gap-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="flex flex-wrap gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    </div>
  );
};

export default CreatorProfileLoading;
