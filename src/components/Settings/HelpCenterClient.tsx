"use client";

import { Badge } from "@/components/shadcnui/badge";
import { Button, buttonVariants } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import { Input } from "@/components/shadcnui/input";
import { cn } from "@/lib/utils";
import {
  ArrowRightIcon,
  BarChart3Icon,
  CalendarClockIcon,
  CompassIcon,
  FlagIcon,
  FolderHeartIcon,
  FolderOpenIcon,
  GaugeIcon,
  HelpCircleIcon,
  ImagesIcon,
  LayoutDashboardIcon,
  ScrollTextIcon,
  SearchIcon,
  SettingsIcon,
  ShapesIcon,
  ShieldCheckIcon,
  ShieldIcon,
  SparklesIcon,
  TagsIcon,
  UserRoundIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useMemo, useState } from "react";

type HelpSectionGroup =
  "discovery" | "creation" | "account" | "admin-ops" | "admin-curation";

type HelpFeatureGuide = {
  id: string;
  group: HelpSectionGroup;
  audience: "member" | "admin";
  title: string;
  subtitle: string;
  href: Route;
  icon: LucideIcon;
  tone: "poppy" | "iris" | "gold" | "leaf" | "rose";
  highlights: string[];
};

const TONE_STYLES: Record<
  HelpFeatureGuide["tone"],
  { ring: string; icon: string }
> = {
  poppy: {
    ring: "ring-primary/20 hover:ring-primary/40",
    icon: "bg-primary/14 text-primary ring-primary/25",
  },
  iris: {
    ring: "ring-info/20 hover:ring-info/40",
    icon: "bg-info/14 text-info ring-info/25",
  },
  gold: {
    ring: "ring-warning/25 hover:ring-warning/45",
    icon: "bg-warning/14 text-warning ring-warning/25",
  },
  leaf: {
    ring: "ring-success/20 hover:ring-success/40",
    icon: "bg-success/14 text-success ring-success/25",
  },
  rose: {
    ring: "ring-bloom/20 hover:ring-bloom/40",
    icon: "bg-bloom/14 text-bloom ring-bloom/25",
  },
};

const MEMBER_GUIDES: HelpFeatureGuide[] = [
  {
    id: "browse",
    group: "discovery",
    audience: "member",
    title: "Browse & Gallery Discovery",
    subtitle: "Discover community wallpapers with live filters and Lightbox",
    href: "/browse" as Route,
    icon: CompassIcon,
    tone: "poppy",
    highlights: [
      "Filter wallpapers by category, tags, minimum width/height resolution, aspect ratio, and dominant color buckets.",
      "Sort feeds by newest uploads, most viewed, or most downloaded.",
      "Click any card to open the high-resolution Lightbox (?preview=slug), inspect EXIF/color metadata, download variants, favorite, save to boards, or file a moderation report.",
    ],
  },
  {
    id: "collections",
    group: "discovery",
    audience: "member",
    title: "Collections & Personal Boards",
    subtitle: "Organize wallpapers into private or member-visible boards",
    href: "/collections" as Route,
    icon: FolderHeartIcon,
    tone: "rose",
    highlights: [
      "Explore official editorial packs curated by Lumiwalls administrators.",
      "Create personal boards, rename titles/descriptions, toggle Public to members vs Hidden, and remove or rearrange pins.",
      "Pin any wallpaper directly from Browse or Lightbox via the Save to Board menu.",
    ],
  },
  {
    id: "uploads",
    group: "creation",
    audience: "member",
    title: "My Uploads Studio",
    subtitle: "Publish wallpapers and track moderation status in real time",
    href: "/upload" as Route,
    icon: ImagesIcon,
    tone: "gold",
    highlights: [
      "Upload JPEG, PNG, WebP, or AVIF images up to 50 MB; Lumiwalls automatically generates optimized 400/800/1920 WebP sizes, aspect ratio, color palette, and perceptual hash.",
      "Edit wallpaper titles, descriptions, categories, tags, and toggle Public / Hidden visibility at any time.",
      "Monitor moderation status badges (Approved, Pending review, or Rejected with reviewer notes).",
    ],
  },
  {
    id: "dashboard",
    group: "creation",
    audience: "member",
    title: "Creator Dashboard",
    subtitle: "Track personal reach, 30-day upload activity, and saved items",
    href: "/dashboard" as Route,
    icon: LayoutDashboardIcon,
    tone: "iris",
    highlights: [
      "Monitor your total uploads, pending moderation queue count, lifetime views, downloads, and favorites.",
      "View a 30-day Upload Activity chart along with lists of recent submissions, favorited wallpapers, and your filed reports.",
    ],
  },
  {
    id: "profile",
    group: "account",
    audience: "member",
    title: "Discord-Style Profile & Decorations",
    subtitle: "Double-click text inline, click images to swap, and decorate",
    href: "/profile" as Route,
    icon: UserRoundIcon,
    tone: "leaf",
    highlights: [
      "Double-click your Display Name, @handle, Bio, Mood status, or Location anywhere on your Profile or Creator URL (/u/handle) to edit right in place.",
      "Click directly on the Banner or Avatar image to upload, crop-preview, or remove your profile artwork.",
      "Open Customize Style to choose Card Themes, Avatar Frames, Banner Effects, and Mood Stickers, then personalize Profile Decorations below (Spotlights, Color Palettes, Flair Badges, Links) instead of an upload list.",
      "Whenever changes exist, an automatic Save Changes and Reset bar appears at the bottom.",
    ],
  },
  {
    id: "security",
    group: "account",
    audience: "member",
    title: "Profile Security & Sessions",
    subtitle: "Manage password strength and revoke signed-in devices",
    href: "/profile/security" as Route,
    icon: ShieldIcon,
    tone: "gold",
    highlights: [
      "Change your account password safely using Argon2id hashing and server peppering.",
      "Inspect active browser, OS, and device sessions and revoke individual devices or sign out all other sessions.",
    ],
  },
  {
    id: "settings",
    group: "account",
    audience: "member",
    title: "Preferences & Theme Studio",
    subtitle: "Switch Dark/Light botanical themes, handle, or account settings",
    href: "/settings" as Route,
    icon: SettingsIcon,
    tone: "poppy",
    highlights: [
      "Toggle between Warm Chiaroscuro Dark and Gallery Parchment Light modes across the entire platform (or use the Theme Toggle button on sign-in, header, and auth pages).",
      "Update your custom creator @handle URL (/u/your-handle), bio, and account lifecycle controls.",
    ],
  },
];

const ADMIN_GUIDES: HelpFeatureGuide[] = [
  {
    id: "admin-dashboard",
    group: "admin-ops",
    audience: "admin",
    title: "Admin Dashboard",
    subtitle: "Daily control tower for intake growth and queue alerts",
    href: "/admin" as Route,
    icon: GaugeIcon,
    tone: "poppy",
    highlights: [
      "Monitor platform-wide KPI cards (users, uploads, pending moderation, views, downloads, and taxonomy totals).",
      "Inspect the 30-day Platform growth & intake chart tracking daily Uploads vs New user registrations.",
      "Watch pending queue age, unresolved user reports, and the 48-hour Watchlist.",
    ],
  },
  {
    id: "admin-analytics",
    group: "admin-curation",
    audience: "admin",
    title: "Platform Analytics",
    subtitle: "Interactive 7d/30d/90d audience engagement & system breakdown",
    href: "/admin/analytics" as Route,
    icon: BarChart3Icon,
    tone: "iris",
    highlights: [
      "Analyze daily Views, Downloads, Favorites, and Download/View conversion rate across 7, 30, or 90 day windows.",
      "Inspect Category distribution, Moderation Queue funnel, Top Uploaders/Wallpapers tables, and Storage footprint by image format.",
      "Export engagement logs, rankings, and storage breakdowns to CSV.",
    ],
  },
  {
    id: "admin-moderation",
    group: "admin-ops",
    audience: "admin",
    title: "Moderation Queue",
    subtitle: "Approve or reject community wallpaper uploads",
    href: "/admin/moderation" as Route,
    icon: ShieldCheckIcon,
    tone: "leaf",
    highlights: [
      "Review pending wallpaper submissions with full resolution metadata and preview.",
      "Approve wallpapers to publish onto Browse or reject with detailed feedback notes (supports batch actions).",
    ],
  },
  {
    id: "admin-reports",
    group: "admin-ops",
    audience: "admin",
    title: "User Reports",
    subtitle: "Triage community flags and hide violating content",
    href: "/admin/reports" as Route,
    icon: FlagIcon,
    tone: "rose",
    highlights: [
      "Inspect reports categorized by Spam, Nudity, Copyright, Violence, or Other with reporter context.",
      "Resolve or dismiss flags while optionally hiding violating wallpapers from public discovery.",
    ],
  },
  {
    id: "admin-users",
    group: "admin-ops",
    audience: "admin",
    title: "Users & Access Control",
    subtitle: "Roles, temporary password resets, bans, and moderation history",
    href: "/admin/users" as Route,
    icon: UsersIcon,
    tone: "gold",
    highlights: [
      "Search member accounts, inspect individual profiles/uploads, and promote or demote Admin roles (with primary admin safety lock).",
      "Ban or unban accounts with expiration timestamps/reasons, hide specific user wallpapers, or issue one-time reset passwords forcing rotation on next sign-in.",
    ],
  },
  {
    id: "admin-taxonomy",
    group: "admin-curation",
    audience: "admin",
    title: "Categories & Tags Taxonomy",
    subtitle: "Manage upload categories and filterable tags",
    href: "/admin/categories" as Route,
    icon: ShapesIcon,
    tone: "leaf",
    highlights: [
      "Create, edit, color-code, and clean up catalog categories used across Upload Studio and Browse filters.",
      "Also tune free-form tags under /admin/tags to sharpen discovery filters.",
    ],
  },
  {
    id: "admin-tags",
    group: "admin-curation",
    audience: "admin",
    title: "Tag Directory Management",
    subtitle: "Curate descriptive tags, slugs, and tag metadata",
    href: "/admin/tags" as Route,
    icon: TagsIcon,
    tone: "iris",
    highlights: [
      "Create and update filter tags with custom slugs, icons, colors, and descriptions.",
      "Merge or prune unused tags without breaking approved wallpapers.",
    ],
  },
  {
    id: "admin-collections",
    group: "admin-curation",
    audience: "admin",
    title: "Curated Collections",
    subtitle: "Publish official featured wallpaper packs onto Browse",
    href: "/admin/collections" as Route,
    icon: FolderOpenIcon,
    tone: "rose",
    highlights: [
      "Assemble themed official collections, upload cover imagery, control active visibility and display order.",
      "Manage wallpaper ordering inside each curated pack.",
    ],
  },
  {
    id: "admin-flags",
    group: "admin-curation",
    audience: "admin",
    title: "Featured Flags & Picks",
    subtitle: "Highlight standout artwork with Featured and Editor Pick flags",
    href: "/admin/flags" as Route,
    icon: SparklesIcon,
    tone: "poppy",
    highlights: [
      "Toggle Featured and Editor's Pick badges on approved public wallpapers.",
      "Boost curated quality directly in Browse discovery shelves.",
    ],
  },
  {
    id: "admin-placements",
    group: "admin-curation",
    audience: "admin",
    title: "Scheduled Placements",
    subtitle: "Schedule Hero, Trending, and Seasonal homepage banners",
    href: "/admin/placements" as Route,
    icon: CalendarClockIcon,
    tone: "gold",
    highlights: [
      "Assign wallpapers to HERO, TRENDING, or SEASONAL slots with start/end schedule dates and priority weights.",
      "Enable or expire seasonal highlights cleanly without code changes.",
    ],
  },
  {
    id: "admin-audit",
    group: "admin-ops",
    audience: "admin",
    title: "Admin Audit Log",
    subtitle: "Immutable trail of every administrative decision",
    href: "/admin/audit" as Route,
    icon: ScrollTextIcon,
    tone: "iris",
    highlights: [
      "Search and filter every moderation review, role change, ban, placement, and taxonomy mutation.",
      "Inspect actor identity, target object, action summary, and exact timestamp.",
    ],
  },
];

type CategoryFilter = "all" | HelpSectionGroup;

const CATEGORY_OPTIONS: {
  id: CategoryFilter;
  label: string;
  adminOnly?: boolean;
}[] = [
  { id: "all", label: "All guides" },
  { id: "discovery", label: "Browse & Collections" },
  { id: "creation", label: "Uploads & Dashboard" },
  { id: "account", label: "Profile & Settings" },
  { id: "admin-ops", label: "Admin Operations", adminOnly: true },
  {
    id: "admin-curation",
    label: "Admin Curation & Analytics",
    adminOnly: true,
  },
];

type HelpCenterClientProps = {
  isAdmin: boolean;
  userHandle: string | null;
};

const HelpCenterClient = ({ isAdmin, userHandle }: HelpCenterClientProps) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const availableGuides = useMemo(
    () => (isAdmin ? [...MEMBER_GUIDES, ...ADMIN_GUIDES] : MEMBER_GUIDES),
    [isAdmin],
  );

  const visibleCategories = useMemo(
    () => CATEGORY_OPTIONS.filter((opt) => !opt.adminOnly || isAdmin),
    [isAdmin],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableGuides.filter((item) => {
      if (category !== "all" && item.group !== category) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.highlights.some((line) => line.toLowerCase().includes(q))
      );
    });
  }, [availableGuides, category, query]);

  const memberMatches = filtered.filter((item) => item.audience === "member");
  const adminMatches = filtered.filter((item) => item.audience === "admin");

  return (
    <div className="grid w-full gap-6">
      <Card className="border-primary/25 from-primary/8 via-card to-card bg-gradient-to-br">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isAdmin ? "default" : "info"}>
                {isAdmin ?
                  <>
                    <ShieldCheckIcon data-icon="inline-start" />
                    Administrator access
                  </>
                : <>
                    <UserRoundIcon data-icon="inline-start" />
                    Member access
                  </>
                }
              </Badge>
              <Badge variant="outline">
                {`${availableGuides.length} features documented`}
              </Badge>
            </div>
            <CardTitle className="flex items-center gap-2">
              <HelpCircleIcon
                aria-hidden="true"
                className="text-primary size-5"
              />
              Lumiwalls Feature & Operations Guide
            </CardTitle>
            <CardDescription className="max-w-2xl">
              {isAdmin ?
                "Complete documentation for every member workflow plus full Administrator console powers, moderation workflows, analytics, and audit trails."
              : "Detailed documentation of every discovery, board curation, upload studio, Discord-style profile customization, and security feature available in your account."
              }
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={(userHandle ? `/u/${userHandle}` : "/profile") as Route}
              className={buttonVariants({ variant: "outline", size: "sm" })}>
              Open my profile
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
            {isAdmin ?
              <Link
                href={"/admin" as Route}
                className={buttonVariants({ variant: "default", size: "sm" })}>
                <ShieldCheckIcon data-icon="inline-start" />
                Open Admin console
              </Link>
            : null}
          </div>
        </CardHeader>

        <CardContent className="grid gap-3 pt-0">
          <div className="relative max-w-md">
            <SearchIcon
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search features, shortcuts, or tools..."
              aria-label="Search feature guides"
              className="pr-9 pl-9"
            />
            {query ?
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-1">
                <XIcon className="size-3.5" />
              </button>
            : null}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {visibleCategories.map((opt) => (
              <Button
                key={opt.id}
                type="button"
                size="xs"
                variant={category === opt.id ? "default" : "outline"}
                onClick={() => setCategory(opt.id)}
                className="rounded-full">
                <SparklesIcon data-icon="inline-start" />
                {opt.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ?
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-muted-foreground text-sm">
              No guide entries match your search. Try another keyword or clear
              the filter.
            </p>
          </CardContent>
        </Card>
      : <>
          {memberMatches.length > 0 ?
            <section className="grid gap-4">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-h2 font-semibold tracking-tight">
                  Member & Creator Features
                </h2>
                <Badge variant="info">{memberMatches.length}</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {memberMatches.map((guide) => {
                  const Icon = guide.icon;
                  const tone = TONE_STYLES[guide.tone];
                  return (
                    <Card
                      key={guide.id}
                      className={cn(
                        "flex h-full flex-col justify-between transition-colors",
                        tone.ring,
                      )}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              "inline-flex size-9 shrink-0 items-center justify-center rounded-xl ring-1",
                              tone.icon,
                            )}>
                            <Icon
                              aria-hidden="true"
                              className="size-4"
                            />
                          </span>
                          <Badge variant="outline">Member</Badge>
                        </div>
                        <CardTitle className="pt-2 text-base">
                          {guide.title}
                        </CardTitle>
                        <CardDescription>{guide.subtitle}</CardDescription>
                      </CardHeader>
                      <CardContent className="grid gap-4 pt-0">
                        <ul className="text-muted-foreground grid list-disc gap-1.5 pl-4 text-xs leading-relaxed">
                          {guide.highlights.map((bullet, idx) => (
                            <li key={idx}>{bullet}</li>
                          ))}
                        </ul>
                        <Link
                          href={guide.href}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "w-fit",
                          )}>
                          Open feature
                          <ArrowRightIcon data-icon="inline-end" />
                        </Link>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          : null}

          {isAdmin && adminMatches.length > 0 ?
            <section className="grid gap-4">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-h2 font-semibold tracking-tight">
                  Admin Control Center & Governance
                </h2>
                <Badge variant="default">{adminMatches.length}</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {adminMatches.map((guide) => {
                  const Icon = guide.icon;
                  const tone = TONE_STYLES[guide.tone];
                  return (
                    <Card
                      key={guide.id}
                      className={cn(
                        "flex h-full flex-col justify-between transition-colors",
                        tone.ring,
                      )}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              "inline-flex size-9 shrink-0 items-center justify-center rounded-xl ring-1",
                              tone.icon,
                            )}>
                            <Icon
                              aria-hidden="true"
                              className="size-4"
                            />
                          </span>
                          <Badge variant="default">Admin only</Badge>
                        </div>
                        <CardTitle className="pt-2 text-base">
                          {guide.title}
                        </CardTitle>
                        <CardDescription>{guide.subtitle}</CardDescription>
                      </CardHeader>
                      <CardContent className="grid gap-4 pt-0">
                        <ul className="text-muted-foreground grid list-disc gap-1.5 pl-4 text-xs leading-relaxed">
                          {guide.highlights.map((bullet, idx) => (
                            <li key={idx}>{bullet}</li>
                          ))}
                        </ul>
                        <Link
                          href={guide.href}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "w-fit",
                          )}>
                          Open tool
                          <ArrowRightIcon data-icon="inline-end" />
                        </Link>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          : null}
        </>
      }
    </div>
  );
};

export default HelpCenterClient;
