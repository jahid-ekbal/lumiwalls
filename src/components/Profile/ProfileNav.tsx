"use client";

import { buttonVariants } from "@/components/shadcnui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { ShieldIcon, UserRoundIcon } from "lucide-react";

const PROFILE_TABS = [
  { value: "identity", label: "Identity", href: "/profile", icon: UserRoundIcon },
  { value: "security", label: "Security", href: "/profile/security", icon: ShieldIcon },
] as const;

export function ProfileNav() {
  const pathname = usePathname() ?? "";

  return (
    <div className="border-border/60 bg-card/50 w-fit rounded-control border p-1">
      <div className="flex gap-1">
        {PROFILE_TABS.map(({ value, label, href, icon: Icon }) => {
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