"use client";

import { Badge } from "@/components/shadcnui/badge";
import { Button } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import { Input } from "@/components/shadcnui/input";
import { Textarea } from "@/components/shadcnui/textarea";
import {
  BADGE_PRESETS,
  BOTANICAL_SWATCH_PRESETS,
  linkItemSchema,
  type DecorationBlock,
  type ProfileDecorations,
} from "@/lib/profileDecorations";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  ExternalLinkIcon,
  LinkIcon,
  PaletteIcon,
  PlusIcon,
  QuoteIcon,
  SparklesIcon,
  TagIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

type ProfileDecorationsSectionProps = {
  decorations: ProfileDecorations;
  isOwner: boolean;
  onChange?: (next: ProfileDecorations) => void;
};

const BLOCK_BADGE_TONES = [
  "default",
  "info",
  "warning",
  "success",
  "bloom",
] as const;

const createStarterBlock = (type: DecorationBlock["type"]): DecorationBlock => {
  const id = crypto.randomUUID().slice(0, 8);
  switch (type) {
    case "spotlight":
      return {
        id,
        type: "spotlight",
        title: "Creator spotlight",
        body: "Double-click to share what inspires your gallery and setup.",
      };
    case "palette":
      return {
        id,
        type: "palette",
        title: "Signature palette",
        colors: ["#d73103", "#b57603", "#5e7850", "#1a4b6e"],
      };
    case "badges":
      return {
        id,
        type: "badges",
        title: "Aesthetics & gear",
        items: ["Botanical Mood", "Dark Gallery", "Curator"],
      };
    case "links":
      return {
        id,
        type: "links",
        title: "Featured links",
        links: [],
      };
  }
};

const BLOCK_TYPE_LABEL: Record<DecorationBlock["type"], string> = {
  spotlight: "Spotlight",
  palette: "Palette",
  badges: "Badges",
  links: "Links",
};

const ProfileDecorationsSection = ({
  decorations,
  isOwner,
  onChange,
}: ProfileDecorationsSectionProps) => {
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingBodyId, setEditingBodyId] = useState<string | null>(null);
  const [customSwatch, setCustomSwatch] = useState("#d73103");
  const [badgeDrafts, setBadgeDrafts] = useState<Record<string, string>>({});
  const [linkDrafts, setLinkDrafts] = useState<
    Record<string, { label: string; url: string }>
  >({});

  const blocks = decorations.blocks;

  if (!isOwner && blocks.length === 0) {
    return null;
  }

  const commitBlocks = (nextBlocks: DecorationBlock[]) => {
    onChange?.({
      ...decorations,
      blocks: nextBlocks,
    });
  };

  const addBlock = (type: DecorationBlock["type"]) => {
    if (blocks.length >= 6) {
      toast.info("You can keep up to 6 decoration cards on your profile.");
      return;
    }
    const created = createStarterBlock(type);
    commitBlocks([...blocks, created]);
    if (type === "links") {
      setEditingBodyId(created.id);
    }
  };

  const updateBlock = (id: string, next: DecorationBlock) => {
    commitBlocks(blocks.map((block) => (block.id === id ? next : block)));
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const copy = [...blocks];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, item);
    commitBlocks(copy);
  };

  const removeBlock = (id: string) => {
    commitBlocks(blocks.filter((block) => block.id !== id));
  };

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      toast.success(`Copied ${hex.toUpperCase()}`);
    } catch {
      toast.error("Could not copy color");
    }
  };

  return (
    <section
      aria-label="Profile decorations"
      className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <div className="flex items-center gap-2">
            <SparklesIcon
              aria-hidden="true"
              className="text-primary size-4"
            />
            <h2 className="font-heading text-h2 font-semibold tracking-tight">
              Profile decorations
            </h2>
            {blocks.length > 0 ?
              <Badge variant="outline">{blocks.length}</Badge>
            : null}
          </div>
          <p className="text-body-sm text-muted-foreground">
            {isOwner ?
              "Arrange custom spotlights, color palettes, flair badges, and links on your profile instead of an upload list."
            : "Custom showcase and aesthetic cards arranged by this creator."}
          </p>
        </div>

        {isOwner ?
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={blocks.length >= 6}
              onClick={() => addBlock("spotlight")}>
              <QuoteIcon data-icon="inline-start" />
              Spotlight
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={blocks.length >= 6}
              onClick={() => addBlock("palette")}>
              <PaletteIcon data-icon="inline-start" />
              Palette
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={blocks.length >= 6}
              onClick={() => addBlock("badges")}>
              <TagIcon data-icon="inline-start" />
              Badges
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={blocks.length >= 6}
              onClick={() => addBlock("links")}>
              <LinkIcon data-icon="inline-start" />
              Links
            </Button>
          </div>
        : null}
      </div>

      {blocks.length === 0 ?
        <Card className="border-border/70 bg-card/50 border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="bg-primary/14 text-primary ring-primary/25 inline-flex size-10 items-center justify-center rounded-2xl ring-1">
              <SparklesIcon className="size-5" />
            </span>
            <div className="grid max-w-md gap-1">
              <p className="font-medium">Decorate your profile space</p>
              <p className="text-muted-foreground text-sm">
                Add a Spotlight quote, signature color palette, flair badges, or
                featured links. Changes preview live until you click Save.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => addBlock("spotlight")}>
                <PlusIcon data-icon="inline-start" />
                Add spotlight
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => addBlock("palette")}>
                <PlusIcon data-icon="inline-start" />
                Add palette
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => addBlock("badges")}>
                <PlusIcon data-icon="inline-start" />
                Add badges
              </Button>
            </div>
          </CardContent>
        </Card>
      : <div className="grid gap-4 md:grid-cols-2">
          {blocks.map((block, index) => (
            <Card
              key={block.id}
              className="border-border/70 bg-card/85 flex h-full flex-col justify-between">
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <Badge
                    variant="secondary"
                    className="w-fit text-[10px] tracking-wide uppercase">
                    {BLOCK_TYPE_LABEL[block.type]}
                  </Badge>

                  {isOwner && editingTitleId === block.id ?
                    <Input
                      value={block.title}
                      autoFocus={true}
                      maxLength={60}
                      onChange={(event) =>
                        updateBlock(block.id, {
                          ...block,
                          title: event.target.value,
                        })
                      }
                      onBlur={() => setEditingTitleId(null)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === "Escape") {
                          setEditingTitleId(null);
                        }
                      }}
                      className="h-8 text-sm font-semibold"
                    />
                  : <CardTitle
                      onDoubleClick={() => {
                        if (isOwner) setEditingTitleId(block.id);
                      }}
                      title={isOwner ? "Double-click to edit title" : undefined}
                      className={
                        isOwner ?
                          "hover:bg-accent/40 -mx-1.5 cursor-text rounded-md px-1.5 py-0.5 text-base transition-colors"
                        : "text-base"
                      }>
                      {block.title}
                    </CardTitle>
                  }
                </div>

                {isOwner ?
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Move decoration up"
                      disabled={index === 0}
                      onClick={() => moveBlock(index, -1)}>
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Move decoration down"
                      disabled={index === blocks.length - 1}
                      onClick={() => moveBlock(index, 1)}>
                      <ArrowDownIcon />
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Remove decoration card"
                      onClick={() => removeBlock(block.id)}>
                      <Trash2Icon className="text-destructive" />
                    </Button>
                  </div>
                : null}
              </CardHeader>

              <CardContent className="grid gap-3 pt-0">
                {block.type === "spotlight" ?
                  isOwner && editingBodyId === block.id ?
                    <Textarea
                      value={block.body}
                      rows={3}
                      autoFocus={true}
                      maxLength={320}
                      onChange={(event) =>
                        updateBlock(block.id, {
                          ...block,
                          body: event.target.value,
                        })
                      }
                      onBlur={() => setEditingBodyId(null)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          setEditingBodyId(null);
                        }
                      }}
                    />
                  : <blockquote
                      onDoubleClick={() => {
                        if (isOwner) setEditingBodyId(block.id);
                      }}
                      title={
                        isOwner ?
                          "Double-click to edit spotlight note"
                        : undefined
                      }
                      className={
                        isOwner ?
                          "border-primary/60 bg-muted/40 hover:bg-muted/70 cursor-text rounded-r-xl border-l-3 py-2 pr-3 pl-3.5 text-sm leading-relaxed whitespace-pre-line transition-colors"
                        : "border-primary/60 bg-muted/40 rounded-r-xl border-l-3 py-2 pr-3 pl-3.5 text-sm leading-relaxed whitespace-pre-line"
                      }>
                      {block.body}
                    </blockquote>

                : null}

                {block.type === "palette" ?
                  <div className="grid gap-3">
                    <div className="flex flex-wrap gap-2">
                      {block.colors.map((hex, colorIndex) => (
                        <div
                          key={`${hex}-${colorIndex}`}
                          className="border-border/70 bg-background/70 flex items-center gap-1.5 rounded-full border py-1 pr-2 pl-1.5">
                          <button
                            type="button"
                            onClick={() => void copyHex(hex)}
                            aria-label={`Copy ${hex}`}
                            className="flex cursor-pointer items-center gap-1.5 font-mono text-xs uppercase">
                            <span
                              aria-hidden="true"
                              className="ring-border size-4 rounded-full ring-1"
                              style={{ backgroundColor: hex }}
                            />
                            <span>{hex}</span>
                            <CopyIcon className="text-muted-foreground size-3" />
                          </button>
                          {isOwner && block.colors.length > 1 ?
                            <button
                              type="button"
                              aria-label={`Remove swatch ${hex}`}
                              onClick={() =>
                                updateBlock(block.id, {
                                  ...block,
                                  colors: block.colors.filter(
                                    (_, idx) => idx !== colorIndex,
                                  ),
                                })
                              }
                              className="text-muted-foreground hover:text-destructive cursor-pointer rounded-full p-0.5">
                              <XIcon className="size-3" />
                            </button>
                          : null}
                        </div>
                      ))}
                    </div>

                    {isOwner && block.colors.length < 6 ?
                      <div className="border-border/50 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
                        {BOTANICAL_SWATCH_PRESETS.filter(
                          (preset) => !block.colors.includes(preset),
                        ).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            aria-label={`Add preset color ${preset}`}
                            onClick={() =>
                              updateBlock(block.id, {
                                ...block,
                                colors: [...block.colors, preset],
                              })
                            }
                            className="ring-border hover:ring-foreground size-5 cursor-pointer rounded-full ring-1 transition-transform hover:scale-110"
                            style={{ backgroundColor: preset }}
                          />
                        ))}
                        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs">
                          <input
                            type="color"
                            value={customSwatch}
                            aria-label="Choose custom hex swatch"
                            onChange={(event) =>
                              setCustomSwatch(event.target.value)
                            }
                            className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              if (
                                block.colors.includes(customSwatch) ||
                                block.colors.length >= 6
                              ) {
                                return;
                              }
                              updateBlock(block.id, {
                                ...block,
                                colors: [...block.colors, customSwatch],
                              });
                            }}>
                            <PlusIcon data-icon="inline-start" />
                            Add hex
                          </Button>
                        </label>
                      </div>
                    : null}
                  </div>
                : null}

                {block.type === "badges" ?
                  <div className="grid gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {block.items.map((label, badgeIndex) => {
                        const tone =
                          BLOCK_BADGE_TONES[
                            badgeIndex % BLOCK_BADGE_TONES.length
                          ];
                        return (
                          <Badge
                            key={`${label}-${badgeIndex}`}
                            variant={tone}
                            className="gap-1">
                            <span>{label}</span>
                            {isOwner && block.items.length > 1 ?
                              <button
                                type="button"
                                aria-label={`Remove ${label} badge`}
                                onClick={() =>
                                  updateBlock(block.id, {
                                    ...block,
                                    items: block.items.filter(
                                      (_, idx) => idx !== badgeIndex,
                                    ),
                                  })
                                }
                                className="cursor-pointer rounded-full opacity-75 hover:opacity-100">
                                <XIcon className="size-3" />
                              </button>
                            : null}
                          </Badge>
                        );
                      })}
                    </div>

                    {isOwner && block.items.length < 8 ?
                      <div className="border-border/50 grid gap-2 border-t pt-2.5">
                        <div className="flex flex-wrap gap-1">
                          {BADGE_PRESETS.filter(
                            (preset) => !block.items.includes(preset),
                          )
                            .slice(0, 4)
                            .map((preset) => (
                              <Button
                                key={preset}
                                type="button"
                                size="xs"
                                variant="ghost"
                                onClick={() =>
                                  updateBlock(block.id, {
                                    ...block,
                                    items: [...block.items, preset],
                                  })
                                }>
                                <PlusIcon data-icon="inline-start" />
                                {preset}
                              </Button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            value={badgeDrafts[block.id] ?? ""}
                            maxLength={28}
                            placeholder="Custom badge label"
                            onChange={(event) =>
                              setBadgeDrafts((prev) => ({
                                ...prev,
                                [block.id]: event.target.value,
                              }))
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                const next = (
                                  badgeDrafts[block.id] ?? ""
                                ).trim();
                                if (!next) return;
                                updateBlock(block.id, {
                                  ...block,
                                  items: [...block.items, next],
                                });
                                setBadgeDrafts((prev) => ({
                                  ...prev,
                                  [block.id]: "",
                                }));
                              }
                            }}
                            className="h-8 text-xs"
                          />
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              const next = (badgeDrafts[block.id] ?? "").trim();
                              if (!next) return;
                              updateBlock(block.id, {
                                ...block,
                                items: [...block.items, next],
                              });
                              setBadgeDrafts((prev) => ({
                                ...prev,
                                [block.id]: "",
                              }));
                            }}>
                            <PlusIcon data-icon="inline-start" />
                            Add
                          </Button>
                        </div>
                      </div>
                    : null}
                  </div>
                : null}

                {block.type === "links" ?
                  <div className="grid gap-2.5">
                    <div className="grid gap-2">
                      {block.links.map((item, linkIndex) => (
                        <div
                          key={`${item.url}-${linkIndex}`}
                          className="border-border/70 bg-muted/35 flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary flex min-w-0 items-center gap-2 text-sm font-medium transition-colors">
                            <ExternalLinkIcon className="text-muted-foreground size-3.5 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </a>
                          {isOwner && block.links.length > 1 ?
                            <Button
                              type="button"
                              size="icon-xs"
                              variant="ghost"
                              aria-label={`Remove ${item.label} link`}
                              onClick={() =>
                                updateBlock(block.id, {
                                  ...block,
                                  links: block.links.filter(
                                    (_, idx) => idx !== linkIndex,
                                  ),
                                })
                              }>
                              <XIcon />
                            </Button>
                          : null}
                        </div>
                      ))}
                    </div>

                    {isOwner && block.links.length < 4 ?
                      <div className="border-border/50 grid gap-2 border-t pt-2.5 sm:grid-cols-[1fr_1.4fr_auto]">
                        <Input
                          value={linkDrafts[block.id]?.label ?? ""}
                          maxLength={32}
                          placeholder="Label"
                          onChange={(event) =>
                            setLinkDrafts((prev) => ({
                              ...prev,
                              [block.id]: {
                                label: event.target.value,
                                url: prev[block.id]?.url ?? "",
                              },
                            }))
                          }
                          className="h-8 text-xs"
                        />
                        <Input
                          value={linkDrafts[block.id]?.url ?? ""}
                          placeholder="https://..."
                          onChange={(event) =>
                            setLinkDrafts((prev) => ({
                              ...prev,
                              [block.id]: {
                                label: prev[block.id]?.label ?? "",
                                url: event.target.value,
                              },
                            }))
                          }
                          className="h-8 text-xs"
                        />
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            const entry = linkDrafts[block.id];
                            const label = entry?.label?.trim() ?? "";
                            const url = entry?.url?.trim() ?? "";
                            const parsedUrl = linkItemSchema.shape.url.safeParse(url);
                            if (!label || !parsedUrl.success) {
                              toast.error(
                                parsedUrl.success ?
                                  "Enter a link label."
                                : (parsedUrl.error.issues[0]?.message ??
                                  "Enter a valid http(s) URL."),
                              );
                              return;
                            }
                            updateBlock(block.id, {
                              ...block,
                              links: [...block.links, { label, url }],
                            });
                            setLinkDrafts((prev) => ({
                              ...prev,
                              [block.id]: { label: "", url: "" },
                            }));
                          }}>
                          <PlusIcon data-icon="inline-start" />
                          Add
                        </Button>
                      </div>
                    : null}
                  </div>
                : null}
              </CardContent>
            </Card>
          ))}
        </div>
      }
    </section>
  );
};

export default ProfileDecorationsSection;
