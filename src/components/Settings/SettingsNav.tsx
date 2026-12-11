"use client";

import { buttonVariants } from "@/components/shadcnui/button";
import { HelpCircleIcon, SlidersHorizontalIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SETTINGS_TABS = [
  {
    value: "settings",
    label: "Settings",
    href: "/settings",
    icon: SlidersHorizontalIcon,
  },
  {
    value: "help",
    label: "Help",
    href: "/settings/help",
    icon: HelpCircleIcon,
  },
] as const;

export function SettingsNav() {
  const pathname = usePathname() ?? "";

  return (
    <div className="border-border/60 bg-card/50 rounded-control w-fit border p-1">
      <div className="flex gap-1">
        {SETTINGS_TABS.map(({ value, label, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={value}
              href={href as Route}
              aria-current={isActive ? "page" : undefined}
              className={buttonVariants({
                variant: isActive ? "default" : "ghost",
                size: "sm",
              })}
              data-active={isActive ? true : undefined}>
              <Icon data-icon="inline-start" />
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
