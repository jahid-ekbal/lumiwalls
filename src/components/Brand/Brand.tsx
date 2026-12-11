import { cn } from "@/lib/utils";
import { WallpaperIcon } from "lucide-react";

const Brand = ({
  showText = true,
  className,
}: {
  showText?: boolean;
  className?: string;
}) => {
  return (
    <div className={cn("flex items-center justify-center gap-2.5", className)}>
      <span className="bg-primary/14 text-primary ring-primary/25 inline-flex size-7 shrink-0 items-center justify-center rounded-lg ring-1">
        <WallpaperIcon
          aria-hidden="true"
          className="size-4"
        />
      </span>
      {showText && (
        <span className="font-heading text-lg font-semibold tracking-tight">
          Lumiwalls
        </span>
      )}
    </div>
  );
};

export default Brand;
