# Lumiwalls Design System (`DESIGN.md`)

Hybrid specification combining Lumiwalls' botanical floral still-life palette (derived from `public/images/login-art.jpg`) with Pinterest discovery geometry (`docs/pinterest-design.md`) and `base-luma` `@base-ui/react` primitives (`src/app/globals.css`).

---

## 1. Visual World & Theme Parity

- **Mode split**: Experience (Browse, Collections, Lightbox, Creator Profiles) and Operate (Dashboard, Upload, Settings, Admin).
- **Dark-first + full Light parity**: Warm chiaroscuro espresso dark canvas (`oklch(0.165 0.016 70)`) and elevated espresso card surfaces (`oklch(0.205 0.018 70)`), paired with warm linen parchment light surfaces (`oklch(0.98 0.01 82)` canvas, `oklch(0.994 0.005 82)` cards), anchored by Poppy Vermilion (`--primary`), Iris Cobalt (`--info`), Marigold Gold (`--warning`), Botanical Green (`--success`), and Blush Rose (`--bloom`).
- **Single-elevation rule**: Choose either a hairline border (`border-border/70`) or scrim/backdrop elevation, never double heavy drop shadows over bordered cards.
- **Immersive image-over-scrim contrast**: Any overlay controls sitting atop photography use explicit high-contrast dark scrims (`bg-neutral-950/75 text-white ring-white/15`) so icons and actions remain readable in both Light and Dark themes.
- **Showcase auth parity**: Public entry screens (`/`, `/sign-up`, `/forgot-password`) present the botanical still-life split layout with an interactive light/dark `ThemeToggleButton` and `.ambient-wash` glow, without exposing uploaded user gallery previews.

## 2. Layout & Full-Width Fluid Canvas

- **Full-width workspace**: All private pages (`Browse`, `Collections`, `Dashboard`, `Upload`, `Profile`, `Settings`, `Creators`, `Admin`) and their `loading.tsx` skeletons expand edge-to-edge across the viewport (`w-full px-4 py-6 sm:px-6 lg:px-8`) beside `AppSidebar` (`SidebarInset`), never artificially bottlenecked to narrow centered columns.
- **Discovery rhythm**: Tight `gap-3` / `gap-4` masonry gutters across responsive breakpoints (`1` col mobile, `2` col `sm`, `3` col `lg`, `4` col `xl`, `5` col `2xl`).
- **Reading measure**: Paragraph copy and form descriptions stay readable (`max-w-2xl` on copy blocks), while card grids, tables, analytics charts, and galleries claim full horizontal width.

## 3. Card Proportions, Masonry & Image Geometry

- **Discovery cards (`BrowseGrid`, `CollectionDetail`, `Profile`, `Public Profile`)**: Natural-aspect masonry preserving each wallpaper's true ratio (`width / height`, clamped safely between `0.5` and `2.5` to prevent extreme slivers) with `thumb800Url` primary thumbnails, `blurDataUrl` placeholder blur, rounded `16px` (`--radius-inset`) edges, zero internal border padding around the artwork, and subtle `1.02` hover zoom inside `overflow-hidden`.
- **Uniform grid cards (`Dashboard`, `Collections` directory, `UploadManager`, `Stats`)**: Equal-height grid tracks using flex column (`h-full flex flex-col`) and consistent `aspect-16/10` media headers so adjacent cards never stagger unevenly within non-masonry rows.
- **Touch targets**: Primary circular/pill action buttons meet WCAG 44x44px minimum hit areas on touch viewports (`min-h-11 min-w-11` in Lightbox navigation and mobile action pills).

## 4. Typography & Radii

- **Fonts**: `Noto Sans` headings (`--font-heading`) and `Nunito Sans` body (`--font-sans`), loaded via `src/lib/fonts.ts`, with `tabular-nums` on counts, analytics tables, and dimensions.
- **No em dashes**: Use commas, colons, semicolons, or parentheses across all UI copy and code comments.
- **Radius ladder**: `16px` (`--radius-inset`) for cards, thumbnails, and inputs; `22px` (`--radius-surface`) for large surfaces and dialogs; `9999px` (`--radius-badge`) for filter pills, tags, avatars, and floating overlay controls.

## 5. Motion & View Transitions

- Honor `prefers-reduced-motion: reduce` everywhere (disabling `.ambient-wash`, `.gallery-stagger`, card hover scales, and smooth transitions).
- Use React `<ViewTransition>` and `addTransitionType` strictly where continuity adds clarity (hero/gallery preview transitions and ordered Next/Previous frame slides), never as scattershot decorative loops.
