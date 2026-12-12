"use client";

import Brand from "@/components/Brand/Brand";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/shadcnui/sidebar";
import { authClient } from "@/lib/auth-client";
import {
  BarChart3Icon,
  CalendarClockIcon,
  CompassIcon,
  FlagIcon,
  FolderHeartIcon,
  FolderOpenIcon,
  GaugeIcon,
  ImagesIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShapesIcon,
  ShieldIcon,
  SparklesIcon,
  TagsIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

type SidebarNavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  tooltip?: string;
};

const items: SidebarNavItem[] = [
  { title: "Browse", url: "/browse", icon: CompassIcon },
  { title: "Collections", url: "/collections", icon: FolderHeartIcon },
  { title: "My uploads", url: "/upload", icon: ImagesIcon },
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboardIcon },
];

const adminItems: SidebarNavItem[] = [
  {
    title: "Dashboard",
    url: "/admin",
    icon: GaugeIcon,
    tooltip: "Admin dashboard",
  },
  { title: "Categories", url: "/admin/categories", icon: ShapesIcon },
  { title: "Tags", url: "/admin/tags", icon: TagsIcon },
  { title: "Moderation", url: "/admin/moderation", icon: ShieldIcon },
  { title: "Users", url: "/admin/users", icon: UsersIcon },
  { title: "Reports", url: "/admin/reports", icon: FlagIcon },
  { title: "Collections", url: "/admin/collections", icon: FolderOpenIcon },
  { title: "Flags", url: "/admin/flags", icon: SparklesIcon },
  { title: "Placements", url: "/admin/placements", icon: CalendarClockIcon },
  { title: "Analytics", url: "/admin/analytics", icon: BarChart3Icon },
  { title: "Audit Log", url: "/admin/audit", icon: ScrollTextIcon },
];

export function AppSidebar({
  forcePasswordReset = false,
}: {
  forcePasswordReset?: boolean;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const isAdmin = !forcePasswordReset && session?.user.role === "admin";
  const path = pathname ?? "";

  useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [path, isMobile, setOpenMobile]);

  const closeMobile = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  function isActivePath(url: string) {
    return path === url || path.startsWith(url + "/");
  }

  return (
    <Sidebar
      collapsible="icon"
      variant="sidebar"
      className="z-40">
      <SidebarHeader>
        <div className="flex h-12 items-center px-1">
          <Brand showText={state === "expanded" || isMobile} />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {forcePasswordReset ?
          <SidebarGroup>
            <SidebarGroupLabel>Password rotation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={isActivePath("/profile/security")}
                    render={
                      <Link
                        href={"/profile/security" as Route}
                        aria-current={
                          isActivePath("/profile/security") ? "page" : undefined
                        }
                        onClick={closeMobile}>
                        <KeyRoundIcon aria-hidden="true" />
                        <span>Update password</span>
                      </Link>
                    }
                    tooltip="Update password"
                  />
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        : <>
            <SidebarGroup>
              <SidebarGroupLabel>Gallery</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const active = isActivePath(item.url);
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          isActive={active}
                          render={
                            <Link
                              href={item.url as Route}
                              aria-current={active ? "page" : undefined}
                              onClick={closeMobile}>
                              <item.icon aria-hidden="true" />
                              <span>{item.title}</span>
                            </Link>
                          }
                          tooltip={item.tooltip ?? item.title}
                        />
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {isAdmin ?
              <SidebarGroup>
                <SidebarGroupLabel>Admin</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {adminItems.map((item) => {
                      const isAdminDashboard = item.url === "/admin";
                      const active =
                        isAdminDashboard ?
                          path === "/admin"
                        : isActivePath(item.url);

                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            isActive={active}
                            render={
                              <Link
                                href={item.url as Route}
                                aria-current={active ? "page" : undefined}
                                onClick={closeMobile}>
                                <item.icon aria-hidden="true" />
                                <span>{item.title}</span>
                              </Link>
                            }
                            tooltip={item.tooltip ?? item.title}
                          />
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            : null}
          </>
        }
      </SidebarContent>

      {!forcePasswordReset ?
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isActivePath("/profile") || isActivePath("/profile/security")}
                render={
                  <Link
                    href={"/profile" as Route}
                    aria-current={isActivePath("/profile") ? "page" : undefined}
                    onClick={closeMobile}>
                    <UserRoundIcon aria-hidden="true" />
                    <span>Profile</span>
                  </Link>
                }
                tooltip="Profile"
              />
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isActivePath("/settings")}
                render={
                  <Link
                    href={"/settings" as Route}
                    aria-current={isActivePath("/settings") ? "page" : undefined}
                    onClick={closeMobile}>
                    <SettingsIcon aria-hidden="true" />
                    <span>Settings</span>
                  </Link>
                }
                tooltip="Settings"
              />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      : null}

      <SidebarRail />
    </Sidebar>
  );
}
