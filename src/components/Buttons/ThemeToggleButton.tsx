"use client";

import { Button } from "@/components/shadcnui/button";
import { cn } from "@/lib/utils";
import { MoonStarIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

type ThemeToggleButtonProps = {
  showLabel?: boolean;
  variant?: "ghost" | "outline";
  className?: string;
};

const ThemeToggleButton = ({
  showLabel = false,
  variant = "ghost",
  className,
}: ThemeToggleButtonProps) => {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted ? resolvedTheme !== "light" : true;
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";
  const shortLabel = isDark ? "Light" : "Dark";

  return (
    <Button
      type="button"
      variant={variant}
      size={showLabel ? "sm" : "icon-sm"}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn("relative", className)}>
      {!mounted ?
        <MoonStarIcon
          aria-hidden="true"
          data-icon={showLabel ? "inline-start" : undefined}
          className="text-muted-foreground"
        />
      : isDark ?
        <SunIcon
          aria-hidden="true"
          data-icon={showLabel ? "inline-start" : undefined}
          className="text-warning"
        />
      : <MoonStarIcon
          aria-hidden="true"
          data-icon={showLabel ? "inline-start" : undefined}
          className="text-info"
        />
      }
      {showLabel ?
        <span>{mounted ? shortLabel : "Theme"}</span>
      : null}
    </Button>
  );
};

export default ThemeToggleButton;
