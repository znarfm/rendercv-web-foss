---
name: RenderCV Web
description: Quiet, flat drafting workbench for authoring RenderCV YAML and previewing Typst PDFs in the browser.
colors:
  cobalt-blue: "#2563eb"
  sky-cyan: "#38bdf8"
  paper-white: "#ffffff"
  slate-wash: "#f8fafc"
  slate-mist: "#f1f5f9"
  slate-canvas: "#e2e8f0"
  slate-ink: "#0f172a"
  slate-muted: "#475569"
  crimson-alert: "#b91c1c"
  emerald-success: "#047857"
  amber-warning: "#78350f"
  obsidian-page: "#121214"
  graphite-sidebar: "#18181b"
  graphite-header: "#1c1c1f"
  graphite-card: "#202024"
  graphite-input: "#27272a"
  graphite-border: "#2e2e33"
  zinc-ink: "#f4f4f5"
  zinc-muted: "#a1a1aa"
  coral-alert: "#f87171"
  mint-success: "#34d399"
  sand-warning: "#fde68a"
typography:
  title:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.375
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.25
  caption:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.25
  micro:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.2
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "4.8px"
  md: "6.4px"
  lg: "8px"
  xl: "11.2px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  header-height: "48px"
  pane-header-height: "36px"
  sidebar-width: "250px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-blue}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.lg}"
    height: "32px"
    padding: "0 10px"
  button-outline:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.lg}"
    height: "32px"
    padding: "0 10px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.slate-muted}"
    rounded: "{rounded.lg}"
    height: "28px"
    padding: "0 8px"
  button-destructive:
    backgroundColor: "rgba(220, 38, 38, 0.1)"
    textColor: "{colors.crimson-alert}"
    rounded: "{rounded.lg}"
    height: "32px"
    padding: "0 10px"
  input-default:
    backgroundColor: "transparent"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.lg}"
    height: "36px"
    padding: "4px 10px"
  badge-default:
    backgroundColor: "{colors.cobalt-blue}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.pill}"
    height: "20px"
    padding: "2px 8px"
  badge-outline:
    backgroundColor: "transparent"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.pill}"
    height: "20px"
    padding: "2px 8px"
  card-default:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.xl}"
    padding: "16px"
---

# Design System: RenderCV Web

## Overview

**Creative North Star: "The Drafting Workbench"**

RenderCV Web is a quiet, flat engineering tool built so the live compiled PDF resume always commands visual focus. The application chrome recedes behind crisp neutral surfaces, hairline 1px structural borders, and compact controls tailored for long editing sessions in both light and dark modes.

Visual craft comes from precision, alignment, and restraint rather than ornamentation. There are no marketing gradients, glassmorphic cards, or decorative chrome inside the workspace. Every control earns its footprint in a desktop-first split-pane layout that collapses cleanly into tabbed editor and preview views on narrow screens.

**Key Characteristics:**

- Quiet neutral chrome (slate in light mode, graphite/zinc in dark mode) framing the high-contrast PDF paper.
- Single cool accent shifting across themes: Cobalt Blue (`#2563eb`) in light mode, Sky Cyan (`#38bdf8`) in dark mode.
- Documented tab wayfinding accents (blue CV, indigo Design, teal Locale, amber Settings) scoped to editor tabs and their panel controls via `data-tab-accent`.
- Flat tonal layering divided by 1px hairline borders; shadows reserved strictly for floating overlays.
- Native system sans-serif for instant load and OS familiarity, paired with monospace strictly for YAML and error traces.
- Compact, keyboard-first controls with `tabular-nums` for zoom percentages, page counts, and timestamps.

## Colors

A crisp, cool utility palette built around neutral slate/zinc surfaces and a single high-contrast blue/sky accent that swaps per theme.

### Primary

- **Cobalt Blue** (`#2563eb`): Light-mode `--accent`, `--primary`, `--ring`, and active sidebar/focus states. Subtle tint uses `rgba(37, 99, 235, 0.12)`.
- **Sky Cyan** (`#38bdf8`): Dark-mode `--accent`, `--primary`, and `--ring`, paired with `#09090b` foreground text for contrast. Subtle tint uses `rgba(56, 189, 248, 0.15)`.

### Neutral

- **Paper White** (`#ffffff`): Light-mode page, header, and card background (`--bg-page`, `--bg-header`, `--bg-card`).
- **Slate Wash** (`#f8fafc`): Light-mode sidebar surface (`--bg-sidebar`).
- **Slate Mist** (`#f1f5f9`): Light-mode input wells, secondary surfaces, and hover accents (`--bg-input`, `--ui-accent`).
- **Slate Canvas** (`#e2e8f0`): Light-mode preview backdrop (`--preview-bg`) and structural border (`--border-color`).
- **Slate Ink** (`#0f172a`): Light-mode primary text (`--text-primary`).
- **Slate Muted** (`#475569`): Light-mode secondary text, toolbar icons, and muted labels (`--text-secondary`). Passes WCAG AA across white (`7.58:1`), sidebar (`7.24:1`), and input (`6.92:1`) surfaces.
- **Obsidian Page** (`#121214`): Dark-mode main page background (`--bg-page`).
- **Graphite Sidebar** (`#18181b`): Dark-mode sidebar surface (`--bg-sidebar`).
- **Graphite Header** (`#1c1c1f`): Dark-mode top bar and pane header (`--bg-header`).
- **Graphite Card** (`#202024`): Dark-mode elevated cards and popovers (`--bg-card`).
- **Graphite Input** (`#27272a`): Dark-mode input wells, preview backdrop, and hover surfaces (`--bg-input`, `--preview-bg`, `--ui-accent`).
- **Graphite Border** (`#2e2e33`): Dark-mode hairline dividers (`--border-color`). Input borders step up to `#3f3f46`.
- **Zinc Ink** (`#f4f4f5`): Dark-mode primary text (`--text-primary`).
- **Zinc Muted** (`#a1a1aa`): Dark-mode secondary text and toolbar icons (`--text-secondary`).

### Semantic

- **Crimson Alert** (`#b91c1c`) / **Coral Alert** (`#f87171`): Destructive actions and render error states in light and dark modes respectively (`6.47:1` on light white, `5.45:1` on 10% tint, `5.87:1` on dark card surface).
- **Emerald Success** (`#047857`) / **Mint Success** (`#34d399`): Semantic `--success` token for the preview timestamp badge (`5.48:1` light, `8.84:1` dark).
- **Amber Warning** (`#78350f` on `#fffbeb`) / **Sand Warning** (`#fde68a` on `rgba(69, 26, 3, 0.5)`): Semantic `--warning`, `--warning-bg`, and `--warning-border` tokens for the YAML sync warning banner.

### Tab Wayfinding Accents

The editor sub-tabs (`CV`, `Design`, `Locale`, `Settings`) intentionally use four distinct accent hues for fast wayfinding in the dense workbench. This is a scoped exception to the Single Accent Rule; never apply these hues to page chrome, preview surfaces, or unrelated actions.

- **CV:** `#1d4ed8` light (`rgba(29, 78, 216, 0.1)` subtle, `0.28` border) / `#38bdf8` dark.
- **Design:** `#4338ca` light / `#a5b4fc` dark.
- **Locale:** `#115e59` light / `#2dd4bf` dark.
- **Settings:** `#92400e` light / `#fbbf24` dark.
- Use for the sliding active tab indicator tint/border, active tab text/icon/dot, section-title icons, and tab-panel controls (`Switch`, `ToggleGroupItem`, focus rings, drag highlights, links). `[data-tab-accent="CV|Design|Locale|Settings"]` overrides `--primary` and `--ring` on the editor `<Tabs>` container while leaving global header, sidebar, and preview chrome on the cool theme accent.

### Named Rules

**The Paper Leads Rule.** Keep surrounding preview chrome strictly in neutral slate/zinc (`#e2e8f0` light, `#27272a` dark) so the white PDF document always carries the strongest contrast.

**The Single Accent Rule.** Reserve Cobalt Blue (`#2563eb`) / Sky Cyan (`#38bdf8`) for primary actions, active selections, focus rings, progress bars, and links. Never mix decorative secondary brand colors into workspace chrome. The documented Tab Wayfinding Accents are the sole exception.

**The Surface Separation Rule.** Keep hover surface tint (`--ui-accent`: `#f1f5f9` light, `#27272a` dark) distinct from the brand accent (`--accent`) so interactive menus and ghost buttons stay quiet.

## Typography

**UI / Body Font:** System sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`). Zero webfont download keeps cold loads fast and matches native OS rendering. On-demand font selector preview faces are registered under a prefixed family (`"RenderCV Preview <family>"`) so CDN fonts like `Roboto` never override `--font-sans`.
**Mono Font:** System monospace (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`). Reserved exclusively for Monaco YAML editing, error traces, and code output.

### Hierarchy

- **Title** (500, `1rem` / 16px, line-height 1.375): Card titles and dialog headings.
- **Body** (400, `0.875rem` / 14px, line-height 1.5): Form inputs (desktop), buttons, tabs, and primary interface copy. Mobile inputs bump to `1rem` (16px) to prevent iOS auto-zoom.
- **Label** (500, `0.8125rem` / 13px, line-height 1.25): Header toggles (such as the YAML switch) and compact control labels.
- **Caption** (500, `0.75rem` / 12px, line-height 1.25): Pane headers, zoom readout (`tabular-nums`), tooltips, helper text, and compact action buttons.
- **Micro** (500, `0.6875rem` / 11px, line-height 1.2): Status badges, page counts (`tabular-nums`), and inline error action buttons.
- **Mono** (400, `0.75rem` / 12px, line-height 1.5): Render error diagnostics (`whitespace-pre-wrap`) and YAML editor content.

## Layout

- **Viewport shell:** Full-height locked workspace (`100dvh`, `overflow: hidden`) so scrolling happens strictly inside independent panes (sidebar list, form/YAML editor, PDF preview).
- **Primary desktop structure (`>= 1024px`):** Collapsible left sidebar (`250px` default via `--sidebar-width`), top global header (`48px` height), and horizontal resizable split-pane (`50% / 50%` default, `25%` minimum each) separated by a `6px` draggable handle (`w-1.5 bg-border hover:bg-primary/60`).
- **Pane headers:** `36px` tall (`h-9`) hairline-bordered bars inside editor and preview panes for status badges, page counts, and pane-local actions (Print PDF).
- **Compact layout (`< 1024px`, `COMPACT_BREAKPOINT = 1024`):** Split-pane switches to a top `Editor | Preview` tab bar; sidebar opens as an offcanvas sheet with an explicit close button and a Search commands entry. Touch targets are at least `36px` across the full compact range (`< lg`), with `44px` floating mobile zoom controls. Desktop header zoom controls, the zoom separators, and the floating zoom pill swap at `lg` (`1024px`), not `sm`. Header icon controls are `36px` below `lg` and `28px` at `lg+`.
- **Container queries inside panes:** The editor `<Tabs>` and inner form containers use `@container` (`@sm`, `@md`, `@lg`) so controls, padding, and tab labels respond to the actual resizable pane width rather than only the viewport width.
- **Progressive disclosure:** Every editor tab opens only its primary group by default (`Personal Information`, `Page`, `Language`, `General Settings`); only the first CV section and its first entry open initially. Each tab provides an `Expand all` / `Collapse all` control, and the CV sections show a compact `Jump to` outline.
- **Spacing rhythm:** Tight 4px / 8px / 12px / 16px increments suited for dense data-entry forms and toolbars.
- **Scrollbars:** Thin `8px` custom scrollbars styled with `--scrollbar-thumb` and `--scrollbar-thumb-hover` over transparent tracks.

## Elevation & Depth

Flat tonal layering with 1px structural borders. Surfaces differentiate via subtle luminance steps (sidebar `#f8fafc` vs page `#ffffff` vs preview canvas `#e2e8f0` in light; `#121214` / `#18181b` / `#1c1c1f` / `#202024` / `#27272a` in dark). Shadows are omitted from standard panes and cards.

**Shadow Vocabulary:**

- **Floating Alert (`shadow-md`):** Render error alert overlaid at the top of the preview pane (`top-2.5 inset-x-2.5 z-20`).
- **Floating Overlay (`shadow-lg`):** Drag-and-drop YAML/ZIP import overlay card and the mobile floating zoom pill (`bg-card/90 backdrop-blur`).
- **Active Tab Pill (`shadow-sm`):** Subtle lift on the active segment inside default `TabsList` (removed in `line` variant).

### Named Rules

**The Flat Workspace Rule.** Never apply drop shadows to sidebar items, form cards, headers, or toolbars. Use 1px `border-border` hairlines and surface color steps instead; reserve shadows exclusively for floating overlays and modals.

## Shapes

- **Base radius:** `8px` (`--radius: 0.5rem`), scaling proportionally via CSS calculations:
  - Small (`4.8px`): Micro controls and inner radii.
  - Medium (`6.4px`): Tab triggers, inner button segments, inline rename rows.
  - Large (`8px`): Standard buttons, inputs, selects, and grouped controls.
  - Extra-large (`11.2px` / `rounded-xl` `12px` in Tailwind): Cards and drag-and-drop import modal.
  - Pill (`9999px`): Badges and the floating mobile zoom bar.
- **Borders:** Consistent `1px` hairlines using `--border` (`#e2e8f0` light, `#2e2e33` dark); dark-mode form inputs use `--input` (`#3f3f46`) for clear field affordance.
- **Focus rings:** `3px` semi-transparent ring (`focus-visible:ring-3 focus-visible:ring-ring/50`) paired with `focus-visible:border-ring`.

## Components

Built on shadcn/ui (`base-nova` style) over `@base-ui/react` primitives with Lucide icons (`14px–16px` crisp stroke icons).

### Buttons

Compact, hairline-aligned actions with `rounded-lg` (`8px`) corners, `1px` border slot, and `translate-y-px` active press feedback.

- **Primary (`default`):** Cobalt Blue / Sky Cyan fill, contrasting foreground text, `80%` opacity on hover.
- **Outline:** Transparent/background fill with `1px` `--border`, shifting to `--muted` on hover. Used for header toolbar actions (Theme, Export, Zoom, Command Palette).
- **Secondary:** `--secondary` fill (`#f1f5f9` / `#27272a`) with subtle color-mix darkening on hover.
- **Ghost:** Transparent resting state, `--muted` fill on hover. Used for icon-only toolbar actions (Sidebar toggle, Undo/Redo, Print).
- **Destructive:** `10%` destructive tint fill with `--destructive` text, `20%` fill on hover.
- **Sizes:** `xs` (`24px`), `sm` (`28px` on desktop, grows to `36px` below `lg`), `default` (`32px`), `lg` (`36px`), plus matching square `icon-*` variants (`icon-sm` grows to `36px` below `lg`). All buttons, toggles, selects, and segmented controls share one `8px` radius; joined `ButtonGroup` controls zero inner corners and remove inner borders.
- **ToggleGroup (`spacing={0}`, `variant="outline"`):** Non-first items overlap adjacent borders via `-ml-px` (horizontal) / `-mt-px` (vertical) with `first:ml-0` / `first:mt-0`, and active items raise with `aria-pressed:z-10 data-[state=on]:z-10` so all four sides of the active border remain visible without double 2px seams.

### Inputs

Crisp, low-profile form fields designed for dense CV sections.

- Standard form fields: `36px` height (`h-9`), `8px` radius, `1px` `--input` border, transparent light background (`bg-input/30` dark). Compact Design rows use `28px` (`h-7`) at desktop and grow to `36px` below `lg`.
- Selects match their paired inputs: default `36px` (`h-9`), `size="sm"` `28px` desktop / `36px` compact. Explicit height classes must not lose to variant defaults.
- Focus switches border to `--ring` with `3px` `ring-ring/50` halo.
- Invalid state (`aria-invalid`) uses `--destructive` border and ring tint, paired with inline error text (hex colors, Settings current date).
- Disabled state dims to `50%` opacity with `cursor-not-allowed`.

### Tabs

Dual-purpose switcher for mobile `Editor | Preview` views and editor sections (`CV`, `Design`, `Locale`, `Settings`), using `@base-ui/react/tabs` `TabsPrimitive.Indicator` (`TabsIndicator`) for a shared sliding active indicator.

- **Default variant:** `3px` padded muted track (`h-8`, `8px` radius, `relative`) with a sliding `TabsIndicator` pill (`shadow-sm` by default; tinted border/background with `shadow-none` on the 4 editor tabs via `indicatorClassName`).
- **Line variant:** Transparent track where `TabsIndicator` renders as a `2px` sliding bottom foreground bar with no shadow (replacing per-trigger `after:` pseudo-elements).
- **Motion:** Indicator slides via `translate-x-(--active-tab-left)` and transitions `translate`, `width`, `height`, `background-color`, and `border-color` over `200ms cubic-bezier(0.22, 1, 0.36, 1)`. Under `prefers-reduced-motion: reduce`, spatial movement drops and color/border transitions run at `120ms`. Panel content enters with `tab-panel-in` (`180ms cubic-bezier(0.22, 1, 0.36, 1)`, opacity + `4px` Y-shift; fade-only under reduced motion).
- **Mobile & narrow-pane 4-tab layout:** `VisualEditor` removes `overflow-x-auto` and uses container-query trigger spacing (`gap-1 px-1.5 text-xs @sm:gap-1.5 @sm:px-2.5 @sm:text-sm @lg:px-3.5`) so `CV`, `Design`, `Locale`, and `Settings` fit narrow panes and mobile viewports without horizontal scrolling or scrollbars.

### Badges

Compact pill metadata chips (`20px` height, `9999px` radius, `2px 8px` padding, `12px` or `11px` medium text).

- Used for page counts (`tabular-nums`), build progress spinners, and last-rendered emerald timestamps inside the preview header.

### Cards

Flat bordered containers (`12px` radius, `16px` padding, `ring-1 ring-foreground/10`, zero drop shadow) used to group settings and overlay messages.

### Signature Component: AppHeader & ExportMenu

A dense `48px` single-row workbench bar grouping:

- Left cluster: Sidebar toggle (`Mod+\`) and Undo/Redo `ButtonGroup` (`Mod+Z` / `Mod+Shift+Z`).
- Right cluster: Command Palette search trigger (`Mod+K`, `<lg` icon, `lg+` full), Form/YAML `Switch`, Zoom `ButtonGroup` (`-` / `Fit` / `+`, `lg+`; floating preview pill below `lg`), split `ExportMenu` (`PDF` `Mod+S` + dropdown for YAML/Typst/HTML/Markdown/PNG), and `Theme` selector (`System` / `Light` / `Dark`, closes on selection).
- Vertical separators are `16px` tall and optically centered against the `28px`/`36px` controls; they never use `self-stretch`.
- **Status:** Sidebar footer shows `Saved in this browser only` aligned to the `SidebarMenuButton` label column (`gap-2`, `size-4` icon); preview header shows a labelled `Rendered HH:MM` badge with full timestamp tooltip. PDF page articles isolate repaints via `contain: layout style paint`.
- Theme card selector and FontSelectRow use one joined `ButtonGroup` (28px desktop / 36px compact) with shared background and seam-free 8px outer radius.
- Advanced Section Title Style uses a compact descriptive `Select` instead of raw glyph toggles; Links switches live under Advanced Styling rather than a separate card.

## Do's and Don'ts

### Do:

- **Do** preserve `100dvh` locked viewport scrolling with independent scroll containers for sidebar, editor, and preview.
- **Do** use `tabular-nums` on every numeric readout that updates live (zoom percentage, page count, render timestamp).
- **Do** pair icon-only buttons with descriptive `aria-label` attributes, tooltips, and `<Kbd>` shortcut hints.
- **Do** respect `prefers-reduced-motion: reduce` (global rule in `src/index.css` disables fast/spatial animations while keeping gentle `120ms` color/opacity feedback and slowed loading indicators).
- **Do** keep dark-mode input borders at `#3f3f46` (`--input`) and foreground on Sky Cyan primary buttons at `#09090b` for WCAG AA contrast.
- **Do** keep touch targets at least `36px` across the compact layout (`< 1024px`) — including sidebar inline rename buttons (`lg:size-6`) and render error alert actions (`max-lg:h-9`) — with `44px` (`size-11`) targets in the floating preview zoom pill and explicit close controls on mobile sheets.
- **Do** announce async render status via `<output aria-live="polite" aria-atomic="true">`, mark active sidebar resumes with `aria-current="true"`, mark checked `CommandPalette` items with `sr-only` `(current)` labels, and wrap root plus lazy panels (`YamlEditor`, `DesignEditor`, `LocaleTab`, `SettingsTab`, `CommandPalette`) in `ErrorBoundary`.
- **Do** separate light color swatches from white cards with flat hairline rings (`ring-1 ring-inset ring-black/10 dark:ring-white/15`) instead of drop shadows.
- **Do** keep prose field hints and error alert buttons at `text-xs` (`12px`), reserving `11px` strictly for compact badges, `<Kbd>` hints, and uppercase eyebrows.
- **Do** keep icon-only action rows compact with an overflow menu where secondary actions exist; provide labelled help/shortcuts in the sidebar.
- **Do** show inline validation and recovery actions for invalid hex colors/dates, YAML sync warnings, and PDF preview load errors (`Alert` with retry).

### Don't:

- **Don't** add marketing gradients, glassmorphic cards, or decorative shadows to panes, headers, or form cards.
- **Don't** replace `--ui-accent` with `--accent` for hover surfaces; hover states must stay neutral and quiet.
- **Don't** introduce custom web fonts into the app chrome; keep the zero-network system sans/mono stack, and namespace any on-demand preview `FontFace` entries (`"RenderCV Preview <family>"`) so they cannot shadow system fonts.
- **Don't** put unstyled raw colors inside components when a semantic CSS custom property (`--bg-header`, `--preview-bg`, `--border`, `--primary`) exists.
- **Don't** override the PDF canvas background with dark tints inside the document itself; `.pdf-text-layer` intentionally uses `color-scheme: only light`.
