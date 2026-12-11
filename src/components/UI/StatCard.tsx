import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

export type StatCardTone =
  "neutral" | "poppy" | "iris" | "gold" | "leaf" | "rose";

const TONE_CLASSES: Record<
  StatCardTone,
  {
    card: string;
    icon: string;
  }
> = {
  neutral: {
    card: "",
    icon: "bg-muted text-muted-foreground ring-border/60",
  },
  poppy: {
    card: "ring-primary/20 hover:ring-primary/45 dark:ring-primary/25 dark:hover:ring-primary/50",
    icon: "bg-primary/14 text-primary ring-primary/25",
  },
  iris: {
    card: "ring-info/20 hover:ring-info/45 dark:ring-info/25 dark:hover:ring-info/50",
    icon: "bg-info/14 text-info ring-info/25",
  },
  gold: {
    card: "ring-warning/25 hover:ring-warning/45 dark:ring-warning/25 dark:hover:ring-warning/50",
    icon: "bg-warning/14 text-warning ring-warning/25",
  },
  leaf: {
    card: "ring-success/20 hover:ring-success/45 dark:ring-success/25 dark:hover:ring-success/50",
    icon: "bg-success/14 text-success ring-success/25",
  },
  rose: {
    card: "ring-bloom/20 hover:ring-bloom/45 dark:ring-bloom/25 dark:hover:ring-bloom/50",
    icon: "bg-bloom/14 text-bloom ring-bloom/25",
  },
};

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatCardTone;
  href?: Route;
  className?: string;
};

const StatCard = ({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  href,
  className,
}: StatCardProps) => {
  const formattedValue = typeof value === "number" ? formatCount(value) : value;
  const toneStyles = TONE_CLASSES[tone];

  const content = (
    <Card
      size="sm"
      className={cn(
        "h-full gap-2.5 transition-colors",
        toneStyles.card,
        href && "hover:ring-foreground/25 focus-within:ring-ring",
        className,
      )}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-0">
        <CardTitle className="text-caption text-muted-foreground font-medium tracking-normal">
          {label}
        </CardTitle>
        {Icon ?
          <span
            className={cn(
              "inline-flex size-8 shrink-0 items-center justify-center rounded-xl ring-1",
              toneStyles.icon,
            )}>
            <Icon
              aria-hidden="true"
              className="size-4"
            />
          </span>
        : null}
      </CardHeader>
      <CardContent className="grid gap-1">
        <p className="font-heading text-2xl font-semibold tracking-tight tabular-nums">
          {formattedValue}
        </p>
        {hint ?
          <p className="text-caption text-muted-foreground truncate">{hint}</p>
        : null}
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="focus-visible:ring-ring/50 rounded-surface block outline-none focus-visible:ring-3">
        {content}
      </Link>
    );
  }

  return content;
};

export default StatCard;
