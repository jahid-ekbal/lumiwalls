"use client";

import { buttonVariants } from "@/components/shadcnui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { HeartIcon, ShieldIcon, UserRoundIcon } from "lucide-react";

type ProfileTab = "identity" | "favorites" | "security";

const PROFILE_TABS = [
  {
    value: "identity" as const,
    label: "Identity",
    href: "/profile",
    icon: UserRoundIcon,
  },
  {
    value: "favorites" as const,
    label: "Favorites",
    href: "/profile?tab=favorites",
    icon: HeartIcon,
  },
  {
    value: "security" as const,
    label: "Security",
    href: "/profile/security",
    icon: ShieldIcon,
  },
] as const;

export function ProfileNav({ activeTab }: { activeTab?: ProfileTab }) {
  const pathname = usePathname() ?? "";
  const resolvedTab: ProfileTab =
    activeTab ?? (pathname === "/profile/security" ? "security" : "identity");

  return (
    <div className="border-border/60 bg-card/50 w-fit rounded-control border p-1">
      <div className="flex flex-wrap gap-1">
        {PROFILE_TABS.map(({ value, label, href, icon: Icon }) => {
          const isActive = resolvedTab === value;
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