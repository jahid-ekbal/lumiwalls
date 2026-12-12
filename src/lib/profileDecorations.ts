import { z } from "zod";

export const CARD_THEMES = [
  "default",
  "poppy",
  "iris",
  "marigold",
  "botanical",
  "blush",
] as const;

export const AVATAR_FRAMES = [
  "none",
  "poppy-crown",
  "golden-halo",
  "botanical-vine",
  "iris-aurora",
  "velvet-rose",
] as const;

export const BANNER_EFFECTS = [
  "none",
  "vignette",
  "botanical-glow",
  "sparkle-dust",
  "grid-frame",
] as const;

export type CardThemeId = (typeof CARD_THEMES)[number];
export type AvatarFrameId = (typeof AVATAR_FRAMES)[number];
export type BannerEffectId = (typeof BANNER_EFFECTS)[number];

export const spotlightBlockSchema = z.object({
  id: z.string().trim().min(1).max(40),
  type: z.literal("spotlight"),
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required" })
    .max(60, { error: "Title must not exceed 60 characters" }),
  body: z
    .string()
    .trim()
    .min(1, { error: "Note is required" })
    .max(320, { error: "Note must not exceed 320 characters" }),
});

export const paletteBlockSchema = z.object({
  id: z.string().trim().min(1).max(40),
  type: z.literal("palette"),
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required" })
    .max(60, { error: "Title must not exceed 60 characters" }),
  colors: z
    .array(
      z
        .string()
        .trim()
        .regex(/^#[0-9a-fA-F]{6}$/, {
          error: "Colors must use 6-digit hex format",
        }),
    )
    .min(1, { error: "Keep at least 1 swatch" })
    .max(6, { error: "Maximum 6 palette swatches" }),
});

export const badgesBlockSchema = z.object({
  id: z.string().trim().min(1).max(40),
  type: z.literal("badges"),
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required" })
    .max(60, { error: "Title must not exceed 60 characters" }),
  items: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(28, { error: "Badge label must not exceed 28 characters" }),
    )
    .min(1, { error: "Add at least 1 badge" })
    .max(8, { error: "Maximum 8 badges" }),
});

export const linkItemSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, { error: "Link label is required" })
    .max(32, { error: "Link label must not exceed 32 characters" }),
  url: z
    .url({ error: "Enter a valid http or https URL" })
    .max(2048, { error: "Link URL must not exceed 2048 characters" })
    .refine((val) => /^https?:\/\//i.test(val), {
      error: "Links must start with http:// or https://",
    }),
});

export const linksBlockSchema = z.object({
  id: z.string().trim().min(1).max(40),
  type: z.literal("links"),
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required" })
    .max(60, { error: "Title must not exceed 60 characters" }),
  links: z
    .array(linkItemSchema)
    .min(1, { error: "Add at least 1 link" })
    .max(4, { error: "Maximum 4 links" }),
});

export const decorationBlockSchema = z.discriminatedUnion("type", [
  spotlightBlockSchema,
  paletteBlockSchema,
  badgesBlockSchema,
  linksBlockSchema,
]);

export type DecorationBlock = z.infer<typeof decorationBlockSchema>;

export const profileDecorationsSchema = z.object({
  cardTheme: z.enum(CARD_THEMES).default("default"),
  avatarFrame: z.enum(AVATAR_FRAMES).default("none"),
  bannerEffect: z.enum(BANNER_EFFECTS).default("none"),
  moodEmoji: z.string().trim().max(8).default(""),
  moodText: z
    .string()
    .trim()
    .max(60, { error: "Status note must not exceed 60 characters" })
    .default(""),
  blocks: z
    .array(decorationBlockSchema)
    .max(6, { error: "Maximum 6 decoration blocks allowed" })
    .default([]),
});

export type ProfileDecorations = z.infer<typeof profileDecorationsSchema>;

export const DEFAULT_PROFILE_DECORATIONS: ProfileDecorations = {
  cardTheme: "default",
  avatarFrame: "none",
  bannerEffect: "none",
  moodEmoji: "",
  moodText: "",
  blocks: [],
};

export function parseProfileDecorations(raw: unknown): ProfileDecorations {
  const parsed = profileDecorationsSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  return { ...DEFAULT_PROFILE_DECORATIONS, blocks: [] };
}

export const CARD_THEME_META: Record<
  CardThemeId,
  { label: string; swatchClass: string; cardClass: string }
> = {
  default: {
    label: "Gallery Classic",
    swatchClass: "bg-muted border-border",
    cardClass: "",
  },
  poppy: {
    label: "Poppy Ember",
    swatchClass: "bg-primary/80 border-primary",
    cardClass:
      "ring-primary/35 bg-gradient-to-b from-primary/8 via-card to-card",
  },
  iris: {
    label: "Iris Dusk",
    swatchClass: "bg-info/80 border-info",
    cardClass: "ring-info/35 bg-gradient-to-b from-info/10 via-card to-card",
  },
  marigold: {
    label: "Marigold Gilded",
    swatchClass: "bg-warning/80 border-warning",
    cardClass:
      "ring-warning/35 bg-gradient-to-b from-warning/10 via-card to-card",
  },
  botanical: {
    label: "Botanical Sage",
    swatchClass: "bg-success/80 border-success",
    cardClass:
      "ring-success/35 bg-gradient-to-b from-success/10 via-card to-card",
  },
  blush: {
    label: "Rose Velvet",
    swatchClass: "bg-bloom/80 border-bloom",
    cardClass: "ring-bloom/35 bg-gradient-to-b from-bloom/10 via-card to-card",
  },
};

export const AVATAR_FRAME_META: Record<
  AvatarFrameId,
  { label: string; ringClass: string }
> = {
  none: {
    label: "Clean Ring",
    ringClass: "ring-card ring-4",
  },
  "poppy-crown": {
    label: "Poppy Crown",
    ringClass:
      "ring-primary ring-4 shadow-[0_0_0_6px_color-mix(in_oklch,var(--warning)_45%,transparent)]",
  },
  "golden-halo": {
    label: "Golden Halo",
    ringClass:
      "ring-warning ring-4 shadow-[0_0_20px_-2px_color-mix(in_oklch,var(--warning)_55%,transparent)]",
  },
  "botanical-vine": {
    label: "Botanical Vine",
    ringClass:
      "ring-success ring-4 shadow-[0_0_0_6px_color-mix(in_oklch,var(--success)_28%,transparent)]",
  },
  "iris-aurora": {
    label: "Iris Aurora",
    ringClass:
      "ring-info ring-4 shadow-[0_0_22px_-2px_color-mix(in_oklch,var(--info)_60%,transparent)]",
  },
  "velvet-rose": {
    label: "Velvet Rose",
    ringClass:
      "ring-bloom ring-4 shadow-[0_0_0_6px_color-mix(in_oklch,var(--bloom)_32%,transparent)]",
  },
};

export const BANNER_EFFECT_META: Record<
  BannerEffectId,
  { label: string; overlayClass: string }
> = {
  none: {
    label: "Pure Surface",
    overlayClass: "",
  },
  vignette: {
    label: "Studio Vignette",
    overlayClass:
      "bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.58)_100%)]",
  },
  "botanical-glow": {
    label: "Botanical Glow",
    overlayClass:
      "bg-[radial-gradient(28rem_14rem_at_15%_15%,color-mix(in_oklch,var(--primary)_28%,transparent),transparent_70%),radial-gradient(26rem_14rem_at_88%_85%,color-mix(in_oklch,var(--info)_28%,transparent),transparent_70%)]",
  },
  "sparkle-dust": {
    label: "Gilded Specks",
    overlayClass:
      "bg-[radial-gradient(circle_at_18%_28%,rgba(255,244,214,0.5)_1px,transparent_2px),radial-gradient(circle_at_72%_22%,rgba(255,244,214,0.45)_1.5px,transparent_2.5px),radial-gradient(circle_at_84%_68%,rgba(255,244,214,0.5)_1px,transparent_2px),radial-gradient(circle_at_36%_74%,rgba(255,244,214,0.4)_1.5px,transparent_2.5px),radial-gradient(circle_at_54%_38%,rgba(255,244,214,0.35)_1px,transparent_2px)]",
  },
  "grid-frame": {
    label: "Editorial Grid",
    overlayClass:
      "bg-[linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:32px_32px]",
  },
};

export const MOOD_EMOJI_PRESETS = [
  "🎨",
  "✨",
  "🌿",
  "📷",
  "🌙",
  "🔥",
  "☕",
  "🎧",
] as const;

export const BOTANICAL_SWATCH_PRESETS = [
  "#d73103",
  "#b57603",
  "#5e7850",
  "#1a4b6e",
  "#e2907f",
  "#f3efdc",
  "#14110a",
] as const;

export const BADGE_PRESETS = [
  "Ultra-Wide 21:9",
  "Botanical Mood",
  "Dark Gallery",
  "Macro Detail",
  "Minimalist",
  "Film Grain",
  "Architecture",
  "Curator",
] as const;
