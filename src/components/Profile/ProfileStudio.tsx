"use client";

import FollowListButtons, {
  type FollowListPerson,
} from "@/components/Profile/FollowListDialog";
import ProfileDecorationsSection from "@/components/Profile/ProfileDecorationsSection";
import ProfileMedia from "@/components/Profile/ProfileMedia";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/shadcnui/avatar";
import { Badge } from "@/components/shadcnui/badge";
import { Button, buttonVariants } from "@/components/shadcnui/button";
import { Card } from "@/components/shadcnui/card";
import { Input } from "@/components/shadcnui/input";
import { Textarea } from "@/components/shadcnui/textarea";
import { authClient } from "@/lib/auth-client";
import {
  formatCompactCount,
  formatCount,
  formatDate,
  formatPluralCount,
  initialsOf,
} from "@/lib/format";
import { toImagePath } from "@/lib/imageUrl";
import {
  AVATAR_FRAME_META,
  AVATAR_FRAMES,
  BANNER_EFFECT_META,
  BANNER_EFFECTS,
  CARD_THEME_META,
  CARD_THEMES,
  MOOD_EMOJI_PRESETS,
  profileDecorationsSchema,
  type ProfileDecorations,
} from "@/lib/profileDecorations";
import { cn } from "@/lib/utils";
import { profileHandleSchema, profileUpdateSchema } from "@/lib/zodSchema";
import { saveInlineProfile } from "@/server/actions/profile";
import {
  CalendarDaysIcon,
  CheckIcon,
  ExternalLinkIcon,
  FolderHeartIcon,
  Loader2Icon,
  MailIcon,
  MapPinIcon,
  PaletteIcon,
  PencilIcon,
  RotateCcwIcon,
  SmilePlusIcon,
  SparklesIcon,
} from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

export type ProfileBoardSummary = {
  id: string;
  title: string;
  slug: string;
  coverUrl: string | null;
  itemCount: number;
};

export type ProfileStudioUser = {
  id: string;
  name: string;
  email?: string | null;
  image: string | null;
  bannerUrl: string | null;
  bio: string | null;
  location: string | null;
  handle: string | null;
  createdAt: string;
  counts: {
    wallpapers: number;
    favorites?: number;
    views?: number;
    followers: number;
    following: number;
  };
  followers: FollowListPerson[];
  following: FollowListPerson[];
  decorations: ProfileDecorations;
};

type EditableFieldName = "name" | "handle" | "bio" | "location" | "moodText";

type ProfileDraftState = {
  name: string;
  handle: string;
  bio: string;
  location: string;
  decorations: ProfileDecorations;
};

type ProfileStudioProps = {
  user: ProfileStudioUser;
  isOwner: boolean;
  boards?: ProfileBoardSummary[];
  topBarSlot?: ReactNode;
  actionsSlot?: ReactNode;
  routeMode: "profile" | "creator";
};

const toDraftState = (user: ProfileStudioUser): ProfileDraftState => ({
  name: user.name,
  handle: user.handle ?? "",
  bio: user.bio ?? "",
  location: user.location ?? "",
  decorations: user.decorations,
});

const ProfileStudio = ({
  user,
  isOwner,
  boards = [],
  topBarSlot,
  actionsSlot,
  routeMode,
}: ProfileStudioProps) => {
  const router = useRouter();
  const initialSnapshot = useMemo(() => toDraftState(user), [user]);

  const [saved, setSaved] = useState<ProfileDraftState>(initialSnapshot);
  const [draft, setDraft] = useState<ProfileDraftState>(initialSnapshot);
  const [editingField, setEditingField] = useState<EditableFieldName | null>(
    null,
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [failedBannerUrl, setFailedBannerUrl] = useState<string | null>(null);
  const beforeEditRef = useRef<string>("");

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved],
  );

  const bannerSrc = toImagePath(user.bannerUrl);
  const hasWorkingBanner = Boolean(bannerSrc) && failedBannerUrl !== bannerSrc;
  const avatarSrc = toImagePath(user.image);
  const cardTheme = CARD_THEME_META[draft.decorations.cardTheme];
  const avatarFrame = AVATAR_FRAME_META[draft.decorations.avatarFrame];
  const bannerEffect = BANNER_EFFECT_META[draft.decorations.bannerEffect];

  const getFieldValue = (field: EditableFieldName): string => {
    if (field === "moodText") return draft.decorations.moodText;
    return draft[field];
  };

  const setFieldValue = (field: EditableFieldName, value: string) => {
    setFormError(null);
    if (field === "moodText") {
      setDraft((prev) => ({
        ...prev,
        decorations: { ...prev.decorations, moodText: value },
      }));
      return;
    }
    setDraft((prev) => ({
      ...prev,
      [field]: field === "handle" ? value.toLowerCase() : value,
    }));
  };

  const startEdit = (field: EditableFieldName) => {
    if (!isOwner) return;
    beforeEditRef.current = getFieldValue(field);
    setEditingField(field);
  };

  const cancelFieldEdit = (field: EditableFieldName) => {
    setFieldValue(field, beforeEditRef.current);
    setEditingField(null);
  };

  const handleReset = () => {
    setDraft(saved);
    setEditingField(null);
    setFormError(null);
  };

  const handleSave = async () => {
    setFormError(null);
    const identityCheck = profileUpdateSchema.safeParse({
      name: draft.name,
      bio: draft.bio,
      location: draft.location,
    });
    if (!identityCheck.success) {
      const msg =
        identityCheck.error.issues[0]?.message ?? "Check your profile details";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    const handleChanged = draft.handle.trim() !== saved.handle.trim();
    if (handleChanged) {
      const handleCheck = profileHandleSchema.safeParse({
        handle: draft.handle,
      });
      if (!handleCheck.success) {
        const msg =
          handleCheck.error.issues[0]?.message ??
          "Enter a valid lowercase handle";
        setFormError(msg);
        toast.error(msg);
        return;
      }
    }

    const decCheck = profileDecorationsSchema.safeParse(draft.decorations);
    if (!decCheck.success) {
      const msg =
        decCheck.error.issues[0]?.message ??
        "Check your decoration cards before saving";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    setIsSaving(true);
    const result = await saveInlineProfile({
      name: identityCheck.data.name,
      bio: identityCheck.data.bio,
      location: identityCheck.data.location,
      handle: draft.handle,
      decorations: decCheck.data,
    });
    setIsSaving(false);

    if (!result.success) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    const nextSaved: ProfileDraftState = {
      name: result.profile.name,
      handle: result.profile.handle ?? "",
      bio: result.profile.bio,
      location: result.profile.location,
      decorations: result.profile.decorations,
    };
    setSaved(nextSaved);
    setDraft(nextSaved);
    setEditingField(null);
    toast.success("Profile updated");

    await authClient.getSession({ query: { disableCookieCache: true } });

    if (
      routeMode === "creator" &&
      result.profile.handle &&
      result.profile.handle !== user.handle
    ) {
      router.replace(`/u/${result.profile.handle}` as Route);
    } else {
      router.refresh();
    }
  };

  return (
    <div className={cn("grid w-full gap-6", isDirty && "pb-24")}>
      {topBarSlot ?
        <div>{topBarSlot}</div>
      : null}

      <Card className={cn("gap-0 overflow-hidden py-0", cardTheme.cardClass)}>
        <div className="bg-muted/40 relative h-44 overflow-hidden sm:h-56">
          <ProfileMedia
            kind="banner"
            hasImage={Boolean(bannerSrc)}
            isOwner={isOwner}>
            <div className="relative size-full">
              {hasWorkingBanner && bannerSrc ?
                <Image
                  src={bannerSrc}
                  alt="Profile banner"
                  fill={true}
                  priority={true}
                  sizes="100vw"
                  onError={() => setFailedBannerUrl(bannerSrc)}
                  className="object-cover"
                />
              : <div
                  aria-hidden="true"
                  className="from-muted via-muted/70 to-card relative size-full overflow-hidden bg-gradient-to-br">
                  <div className="bg-primary/10 absolute -top-24 -left-16 size-72 rounded-full blur-3xl" />
                  <div className="bg-info/10 absolute -right-12 -bottom-20 size-64 rounded-full blur-3xl" />
                  <div className="via-border absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent" />
                </div>
              }
              {bannerEffect.overlayClass ?
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-0",
                    bannerEffect.overlayClass,
                  )}
                />
              : null}
            </div>
          </ProfileMedia>
        </div>

        <div className="-mt-10 grid gap-4 px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <ProfileMedia
              kind="avatar"
              hasImage={Boolean(avatarSrc)}
              isOwner={isOwner}>
              <Avatar className={cn("size-20", avatarFrame.ringClass)}>
                {avatarSrc ?
                  <AvatarImage
                    src={avatarSrc}
                    alt={draft.name}
                  />
                : null}
                <AvatarFallback className="text-2xl">
                  {initialsOf(draft.name)}
                </AvatarFallback>
              </Avatar>
            </ProfileMedia>

            <div className="flex flex-wrap items-center gap-2">
              {actionsSlot}
              {routeMode === "profile" && saved.handle ?
                <Link
                  href={`/u/${saved.handle}` as Route}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                  })}>
                  <ExternalLinkIcon data-icon="inline-start" />
                  Creator profile
                </Link>
              : null}
              {isOwner ?
                <Button
                  type="button"
                  variant={customizeOpen ? "default" : "secondary"}
                  size="sm"
                  aria-expanded={customizeOpen}
                  onClick={() => setCustomizeOpen((prev) => !prev)}>
                  <PaletteIcon data-icon="inline-start" />
                  Customize style
                </Button>
              : null}
            </div>
          </div>

          {isOwner ?
            <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
              <SparklesIcon
                aria-hidden="true"
                className="text-primary size-3.5 shrink-0"
              />
              <span>
                Double-click name, @handle, bio, mood, or location to edit in
                place. Click banner or avatar to change images.
              </span>
            </div>
          : null}

          {isOwner && customizeOpen ?
            <div className="border-border/70 bg-background/65 grid gap-4 rounded-2xl border p-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="grid gap-1.5">
                  <p className="text-xs font-medium">Card theme</p>
                  <div className="flex flex-wrap gap-1.5">
                    {CARD_THEMES.map((themeId) => {
                      const meta = CARD_THEME_META[themeId];
                      const active = draft.decorations.cardTheme === themeId;
                      return (
                        <Button
                          key={themeId}
                          type="button"
                          size="xs"
                          variant={active ? "secondary" : "outline"}
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              decorations: {
                                ...prev.decorations,
                                cardTheme: themeId,
                              },
                            }))
                          }>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-2.5 rounded-full border",
                              meta.swatchClass,
                            )}
                          />
                          <span>{meta.label}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <p className="text-xs font-medium">Avatar frame</p>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_FRAMES.map((frameId) => {
                      const active = draft.decorations.avatarFrame === frameId;
                      return (
                        <Button
                          key={frameId}
                          type="button"
                          size="xs"
                          variant={active ? "secondary" : "outline"}
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              decorations: {
                                ...prev.decorations,
                                avatarFrame: frameId,
                              },
                            }))
                          }>
                          <SparklesIcon data-icon="inline-start" />
                          <span>{AVATAR_FRAME_META[frameId].label}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <p className="text-xs font-medium">Banner effect</p>
                  <div className="flex flex-wrap gap-1.5">
                    {BANNER_EFFECTS.map((effectId) => {
                      const active =
                        draft.decorations.bannerEffect === effectId;
                      return (
                        <Button
                          key={effectId}
                          type="button"
                          size="xs"
                          variant={active ? "secondary" : "outline"}
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              decorations: {
                                ...prev.decorations,
                                bannerEffect: effectId,
                              },
                            }))
                          }>
                          <PaletteIcon data-icon="inline-start" />
                          <span>{BANNER_EFFECT_META[effectId].label}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-border/50 flex flex-wrap items-center gap-2 border-t pt-3">
                <span className="text-xs font-medium">Mood emoji:</span>
                {MOOD_EMOJI_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Select mood emoji ${emoji}`}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        decorations: { ...prev.decorations, moodEmoji: emoji },
                      }))
                    }
                    className={cn(
                      "hover:bg-accent inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-sm transition-colors",
                      draft.decorations.moodEmoji === emoji &&
                        "bg-accent ring-primary ring-1",
                    )}>
                    {emoji}
                  </button>
                ))}
                {draft.decorations.moodEmoji || draft.decorations.moodText ?
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        decorations: {
                          ...prev.decorations,
                          moodEmoji: "",
                          moodText: "",
                        },
                      }))
                    }>
                    <RotateCcwIcon data-icon="inline-start" />
                    Clear mood
                  </Button>
                : null}
              </div>
            </div>
          : null}

          <div className="grid gap-1.5">
            {isOwner && editingField === "name" ?
              <div className="grid max-w-md gap-1">
                <Input
                  value={draft.name}
                  autoFocus={true}
                  maxLength={60}
                  aria-label="Edit display name"
                  onChange={(event) =>
                    setFieldValue("name", event.target.value)
                  }
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") setEditingField(null);
                    if (event.key === "Escape") cancelFieldEdit("name");
                  }}
                  className="font-heading h-9 text-lg font-semibold"
                />
                <span className="text-muted-foreground text-[11px]">
                  Press Enter when done or Esc to cancel
                </span>
              </div>
            : <div className="group/name flex w-fit items-center gap-1.5">
                {routeMode === "creator" ?
                  <h1
                    onDoubleClick={() => startEdit("name")}
                    title={
                      isOwner ? "Double-click to edit display name" : undefined
                    }
                    className={cn(
                      "font-heading text-h1 font-semibold tracking-tight",
                      isOwner &&
                        "hover:bg-accent/45 hover:ring-border/70 -mx-1.5 cursor-text rounded-lg px-1.5 py-0.5 transition-colors hover:ring-1",
                    )}>
                    {draft.name || "Untitled member"}
                  </h1>
                : <h2
                    onDoubleClick={() => startEdit("name")}
                    title={
                      isOwner ? "Double-click to edit display name" : undefined
                    }
                    className={cn(
                      "font-heading text-h2 font-semibold tracking-tight",
                      isOwner &&
                        "hover:bg-accent/45 hover:ring-border/70 -mx-1.5 cursor-text rounded-lg px-1.5 py-0.5 transition-colors hover:ring-1",
                    )}>
                    {draft.name || "Untitled member"}
                  </h2>
                }
                {isOwner ?
                  <button
                    type="button"
                    aria-label="Edit display name"
                    onClick={() => startEdit("name")}
                    className="text-muted-foreground hover:text-foreground cursor-pointer rounded-md p-1 opacity-60 transition-opacity group-hover/name:opacity-100">
                    <PencilIcon className="size-3.5" />
                  </button>
                : null}
              </div>
            }

            {isOwner && editingField === "handle" ?
              <div className="grid max-w-xs gap-1">
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground text-sm font-medium">
                    @
                  </span>
                  <Input
                    value={draft.handle}
                    autoFocus={true}
                    maxLength={36}
                    spellCheck={false}
                    aria-label="Edit creator handle"
                    onChange={(event) =>
                      setFieldValue("handle", event.target.value)
                    }
                    onBlur={() => setEditingField(null)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") setEditingField(null);
                      if (event.key === "Escape") cancelFieldEdit("handle");
                    }}
                    className="h-8 text-sm"
                  />
                </div>
                <span className="text-muted-foreground text-[11px]">
                  Lowercase letters, numbers, and single hyphens
                </span>
              </div>
            : draft.handle || isOwner ?
              <div className="group/handle flex w-fit items-center gap-1.5">
                <span
                  onDoubleClick={() => startEdit("handle")}
                  title={isOwner ? "Double-click to edit @handle" : undefined}
                  className={cn(
                    "text-muted-foreground text-sm",
                    isOwner &&
                      "hover:bg-accent/45 hover:text-foreground hover:ring-border/70 -mx-1.5 cursor-text rounded-lg px-1.5 py-0.5 transition-colors hover:ring-1",
                  )}>
                  @{draft.handle || "set-handle"}
                </span>
                {isOwner ?
                  <button
                    type="button"
                    aria-label="Edit creator handle"
                    onClick={() => startEdit("handle")}
                    className="text-muted-foreground hover:text-foreground cursor-pointer rounded-md p-1 opacity-0 transition-opacity group-hover/handle:opacity-100">
                    <PencilIcon className="size-3" />
                  </button>
                : null}
              </div>
            : null}

            {isOwner && editingField === "moodText" ?
              <div className="mt-1 flex max-w-sm items-center gap-2">
                {draft.decorations.moodEmoji ?
                  <span className="text-base">
                    {draft.decorations.moodEmoji}
                  </span>
                : null}
                <Input
                  value={draft.decorations.moodText}
                  autoFocus={true}
                  maxLength={60}
                  placeholder="Share a quick mood or status"
                  aria-label="Edit mood status"
                  onChange={(event) =>
                    setFieldValue("moodText", event.target.value)
                  }
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") setEditingField(null);
                    if (event.key === "Escape") cancelFieldEdit("moodText");
                  }}
                  className="h-8 text-xs"
                />
              </div>
            : (
              draft.decorations.moodEmoji ||
              draft.decorations.moodText ||
              isOwner
            ) ?
              <div className="pt-1">
                <span
                  onDoubleClick={() => startEdit("moodText")}
                  title={
                    isOwner ? "Double-click to edit mood status" : undefined
                  }
                  className={cn(
                    "border-border/70 bg-background/70 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs shadow-xs",
                    isOwner &&
                      "hover:border-primary/40 hover:bg-accent/40 cursor-text transition-colors",
                  )}>
                  <span>{draft.decorations.moodEmoji || "✨"}</span>
                  <span
                    className={
                      draft.decorations.moodText ?
                        "text-foreground"
                      : "text-muted-foreground"
                    }>
                    {draft.decorations.moodText ||
                      "Double-click to set a mood status"}
                  </span>
                  {isOwner ?
                    <button
                      type="button"
                      aria-label="Edit mood status"
                      onClick={() => startEdit("moodText")}
                      className="text-muted-foreground hover:text-foreground cursor-pointer pl-0.5">
                      <SmilePlusIcon className="size-3.5" />
                    </button>
                  : null}
                </span>
              </div>
            : null}

            {isOwner && editingField === "bio" ?
              <div className="grid max-w-2xl gap-1 pt-1">
                <Textarea
                  value={draft.bio}
                  rows={3}
                  autoFocus={true}
                  maxLength={500}
                  aria-label="Edit bio"
                  placeholder="Add a short bio so visitors know what you curate and shoot."
                  onChange={(event) => setFieldValue("bio", event.target.value)}
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") cancelFieldEdit("bio");
                  }}
                />
                <span className="text-muted-foreground text-[11px]">
                  Click outside when done or press Esc to revert
                </span>
              </div>
            : draft.bio || isOwner ?
              <div className="group/bio flex max-w-2xl items-start gap-1.5 pt-1">
                <p
                  onDoubleClick={() => startEdit("bio")}
                  title={isOwner ? "Double-click to edit bio" : undefined}
                  className={cn(
                    "text-body-sm flex-1 whitespace-pre-line",
                    !draft.bio && "text-muted-foreground",
                    isOwner &&
                      "hover:bg-accent/45 hover:ring-border/70 -mx-1.5 cursor-text rounded-lg px-1.5 py-1 transition-colors hover:ring-1",
                  )}>
                  {draft.bio ||
                    "Double-click here to add a short bio so visitors know what you curate and shoot."}
                </p>
                {isOwner ?
                  <button
                    type="button"
                    aria-label="Edit bio"
                    onClick={() => startEdit("bio")}
                    className="text-muted-foreground hover:text-foreground mt-1 cursor-pointer rounded-md p-1 opacity-0 transition-opacity group-hover/bio:opacity-100">
                    <PencilIcon className="size-3.5" />
                  </button>
                : null}
              </div>
            : null}
          </div>

          <div className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
            <span>
              <span className="text-foreground font-semibold tabular-nums">
                {formatCount(user.counts.wallpapers)}
              </span>{" "}
              uploads
            </span>
            {typeof user.counts.views === "number" ?
              <span>
                <span className="text-foreground font-semibold tabular-nums">
                  {formatCompactCount(user.counts.views)}
                </span>{" "}
                views
              </span>
            : null}
            {typeof user.counts.favorites === "number" ?
              <span>
                <span className="text-foreground font-semibold tabular-nums">
                  {formatCount(user.counts.favorites)}
                </span>{" "}
                favorites
              </span>
            : null}
            <FollowListButtons
              followersCount={user.counts.followers}
              followingCount={user.counts.following}
              followers={user.followers}
              following={user.following}
            />
          </div>

          <div className="text-caption text-muted-foreground grid gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-1">
            {isOwner && user.email ?
              <span className="flex items-center gap-1.5">
                <MailIcon
                  aria-hidden="true"
                  className="size-3.5"
                />
                {user.email}
              </span>
            : null}

            {isOwner && editingField === "location" ?
              <div className="flex items-center gap-1.5">
                <MapPinIcon
                  aria-hidden="true"
                  className="size-3.5"
                />
                <Input
                  value={draft.location}
                  autoFocus={true}
                  maxLength={80}
                  aria-label="Edit location"
                  placeholder="City, country"
                  onChange={(event) =>
                    setFieldValue("location", event.target.value)
                  }
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") setEditingField(null);
                    if (event.key === "Escape") cancelFieldEdit("location");
                  }}
                  className="h-7 w-48 text-xs"
                />
              </div>
            : draft.location || isOwner ?
              <span
                onDoubleClick={() => startEdit("location")}
                title={isOwner ? "Double-click to edit location" : undefined}
                className={cn(
                  "flex w-fit items-center gap-1.5",
                  isOwner &&
                    "hover:bg-accent/45 hover:text-foreground hover:ring-border/70 -mx-1.5 cursor-text rounded-md px-1.5 py-0.5 transition-colors hover:ring-1",
                )}>
                <MapPinIcon
                  aria-hidden="true"
                  className="size-3.5"
                />
                <span>{draft.location || "Double-click to add location"}</span>
              </span>
            : null}

            <span className="flex items-center gap-1.5">
              <CalendarDaysIcon
                aria-hidden="true"
                className="size-3.5"
              />
              {routeMode === "profile" ? "Joined " : "Member since "}
              <time
                suppressHydrationWarning={true}
                dateTime={user.createdAt}>
                {formatDate(
                  user.createdAt,
                  routeMode === "profile" ? "MMM d, yyyy" : "MMMM yyyy",
                )}
              </time>
            </span>
          </div>
        </div>
      </Card>

      {boards.length > 0 ?
        <section className="grid gap-3">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-h2 font-semibold tracking-tight">
              Boards
            </h2>
            <Badge variant="outline">{boards.length}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {boards.map((board) => {
              const coverSrc = toImagePath(board.coverUrl);
              return (
                <Link
                  key={board.id}
                  href={`/collections/${board.slug}` as Route}
                  className="border-border/70 bg-card hover:border-foreground/30 rounded-inset flex h-full flex-col overflow-hidden border transition-colors">
                  <div className="bg-muted/40 relative h-28 w-full overflow-hidden">
                    {coverSrc ?
                      <Image
                        src={coverSrc}
                        alt={board.title}
                        fill={true}
                        sizes="(max-width: 768px) 100vw, 25vw"
                        className="object-cover"
                      />
                    : <div className="flex size-full items-center justify-center">
                        <FolderHeartIcon className="text-muted-foreground size-6" />
                      </div>
                    }
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <span className="truncate text-sm font-medium">
                      {board.title}
                    </span>
                    <span className="text-caption text-muted-foreground shrink-0">
                      {formatPluralCount(board.itemCount, "pin", "pins")}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      : null}

      <ProfileDecorationsSection
        decorations={draft.decorations}
        isOwner={isOwner}
        onChange={(nextDecorations) => {
          setFormError(null);
          setDraft((prev) => ({ ...prev, decorations: nextDecorations }));
        }}
      />

      {isOwner && isDirty ?
        <div
          role="region"
          aria-label="Unsaved profile changes"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-2xl">
          <div className="border-primary/35 bg-card/95 ring-primary/15 animate-in fade-in-0 slide-in-from-bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xl ring-1 backdrop-blur-md duration-200">
            <div className="grid gap-0.5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <span
                  aria-hidden="true"
                  className="bg-primary size-2 rounded-full"
                />
                <span>Careful, you have unsaved changes.</span>
              </div>
              {formError ?
                <p className="text-destructive text-xs">{formError}</p>
              : null}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={handleReset}>
                <RotateCcwIcon data-icon="inline-start" />
                Reset
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={isSaving}
                onClick={() => void handleSave()}>
                {isSaving ?
                  <>
                    <Loader2Icon
                      data-icon="inline-start"
                      className="animate-spin"
                    />
                    Saving...
                  </>
                : <>
                    <CheckIcon data-icon="inline-start" />
                    Save changes
                  </>
                }
              </Button>
            </div>
          </div>
        </div>
      : null}
    </div>
  );
};

export default ProfileStudio;
