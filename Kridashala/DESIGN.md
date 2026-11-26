---
name: Kridashala (Kriyo console)
description: Graphite & Evergreen, a calm instrument panel for the preschool day.
colors:
  evergreen: "#0b7a68"
  evergreen-deep: "#08604f"
  evergreen-wash: "#e6f3f0"
  evergreen-night: "#34c3a7"
  marigold: "#e5a00d"
  marigold-ink: "#8a5a00"
  marigold-wash: "#fdf4df"
  graphite-rail: "#101418"
  graphite-rail-raised: "#1f262c"
  rail-text: "#c5cdd1"
  rail-muted: "#7f8a90"
  stone-canvas: "#f1f3f2"
  surface: "#ffffff"
  surface-sub: "#f6f7f6"
  surface-press: "#eceeed"
  ink: "#121619"
  ink-soft: "#353d42"
  ink-muted: "#5b656b"
  hairline: "#dbe0de"
  hairline-soft: "#e7eae8"
  status-green: "#17804c"
  status-red: "#c4363b"
  status-amber: "#a86400"
  status-blue: "#2c64cc"
  status-cyan: "#0a6f82"
  night-canvas: "#0b0e10"
  night-surface: "#13171a"
  night-ink: "#e7ecea"
typography:
  display:
    fontFamily: "Geist, Segoe UI Variable Text, system-ui, sans-serif"
    fontSize: "clamp(30px, 3.4vw, 44px)"
    fontWeight: 660
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  page-title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "23px"
    fontWeight: 680
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  section-title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 620
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 560
    lineHeight: 1.3
  inset-label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.01em"
  metric:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "30px"
    fontWeight: 560
    lineHeight: 1.1
    letterSpacing: "-0.03em"
rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "22px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
components:
  button-primary:
    backgroundColor: "{colors.evergreen}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.evergreen-deep}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "36px"
  chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    height: "32px"
  chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "40px"
  input-inset-label:
    height: "50px"
    padding: "18px 12px 0"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "20px"
  nav-item-active:
    backgroundColor: "{colors.graphite-rail-raised}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    height: "36px"
---

# Design System: Kridashala (Kriyo console)

## Overview

**Graphite & Evergreen.** The console is a calm instrument panel for a busy preschool day. A dark graphite rail holds navigation in both themes. Work happens on a cool stone canvas with white surfaces, hairline borders and soft offset shadows. A single evergreen accent marks action and focus. Marigold appears only in warm moments: the greeting, stars, the school mark and "new" dots.

The system deliberately refuses the source app's look: violet gradients, pastel blobs, pink canvas, Lato at weight 900, and colored left-border cards. It runs in light and dark themes through `[data-theme]` on `<html>`. Every component reads CSS custom properties from `src/styles.scss`, so themes only swap values.

## Colors

### Primary
- **Evergreen** `#0b7a68` (night `#34c3a7`): primary buttons, focus rings, active states, links, selection, the rail's active indicator.
- **Evergreen wash** `#e6f3f0`: selected rows/cards, soft buttons, table row hover.

### Secondary
- **Marigold** `#e5a00d`, ink `#8a5a00`, wash `#fdf4df`: greeting pill, star ratings, school logo tile, "what's new" dot, informational notes. Never used for primary actions.

### Neutral
- **Graphite rail** `#101418`: navigation rail, toasts, the home hero, media covers, the support button. It is the same in both themes.
- **Stone canvas** `#f1f3f2`, **surface** `#fff`, **surface-sub** `#f6f7f6`, **surface-press** `#eceeed`.
- **Ink** `#121619` / soft `#353d42` / muted `#5b656b` (≥4.5:1 on white; placeholders use muted).
- **Hairlines** `#dbe0de` / `#e7eae8`.

### Status
Green, red, amber, blue and cyan each have a solid tone plus `-50` (wash) and `-100` (border) steps. Badges, metric accents, attendance states and invoice states all use these tones. In dark mode the washes become 12% alpha tints.

### Named Rules
- **One Accent Rule.** Evergreen is the only action color. Status hues describe state; they never style primary buttons.
- **Rail Is Constant.** The graphite rail does not invert with the theme. It is the product's anchor.
- **Data Keeps Its Color.** Colors that users pick (calendar event swatches) are data and are never re-themed.

## Typography

**Geist** handles all UI text, with variable weights from 400 to 700. **Geist Mono** is reserved for measured numbers: metric values, invoice totals and tutorial durations. Tables and dates use `tabular-nums`.

### Hierarchy
- Display (home hero): clamp 30–44px / 660 / -0.035em.
- Page title: 23px / 680 / -0.025em, set in ink, never in an accent color.
- Section title: 16px / 620, with a 17px evergreen icon.
- Body: 14px / 1.5. Labels: 13px / 560. Inset labels: 11px / 600.
- Table headers: 12px / 560, muted, sentence case.

### Named Rules
- **No 900s.** The heaviest weight in use is 680. Emphasis comes from size and tracking, not from bolding everything.

## Layout

- **Shell:** there is no sidebar.
  - A 56px sticky, frosted workspace header shows breadcrumbs (school switcher / module / page) and a command field (Ctrl K).
  - A 44px sticky contextual tab strip lists the current module's sibling pages.
  - A floating graphite **dock** at bottom-center holds Home, Modules (app launcher), Ask Kriyo, Tutorials, notifications, theme, settings and support.
  - Content is capped at 1600px, with 24–28px gutters and 120px of bottom padding to clear the dock.
  - `--sticky-top` on `.app` exposes the header height (68px, or 112px when the tab strip shows) so page rails can stick beneath it.
- **Page compositions** come from shared primitives in `src/styles.scss`:
  - `.ws`: a 232px sticky left rail plus a canvas, with an optional `.ws-inspector`.
  - `.split`: a master list plus a detail pane.
  - `.bento`: a 12-column tile grid.
  - `.card-grid`, `.timeline`, `.kanban`.
  - `.composer`: numbered `.step` cards plus a sticky `.summary`.
  - `.action-bar`: a floating graphite bar that appears only when something is selected.
- **Page mapping:**
  - Attendance, Notice Board, Children/Staff/Driver Profiles and Albums use a rail and canvas.
  - Fee Invoices, Parent Notes and Assessments use master-detail.
  - Enquiries and LMS use kanban.
  - Activity logs use a timeline.
  - Activity, Diary and Media forms use the step composer.
- **Home is the admin analytics bento:** children attendance by program; fee collection with outstanding amounts by program; a "Needs attention" queue; staff attendance; school at a glance; the admissions funnel; upcoming events; and a recent-activity strip. Every figure is derived from the store.
- Spacing runs on a 4pt scale (`--sp-1`…`--sp-10`). Sections sit 16–20px apart, and grids use 12–16px gaps.

### Named Rules
- **No Stat Strip.** Pages never open with a row of metric cards. Counts live in the rail, an inline summary, or a bento tile.
- **Dialogs Slide In.** Every `<app-modal>` renders as a full-height right-side inspector (520px, or 820px when `wide`), never as a centered box.
- **Selection Summons Actions.** Bulk actions live in the floating `.action-bar` and appear only when something is selected.

## Elevation & Depth

### Shadow Vocabulary
- `--shadow-xs`: inputs, outline buttons.
- `--shadow-sm`: cards, metric cards.
- `--shadow`: hover lift.
- `--shadow-lg`: dropdowns, modals, drawers, toasts.

All shadows use an offset with a soft blur and are tinted with graphite (`rgba(16,24,22,…)`). Dark mode uses deeper black shadows.

### Named Rules
- **Glass Has a Job.** Backdrop blur appears only where content scrolls beneath chrome: the topbar, the sticky attendance toolbar and modal scrims.

## Shapes

The radius scale is 6 / 8 / 12 / 18 / 22 px, plus pill. Controls use 8px, cards 18px, and modals, the hero and the drawer 22px. Chips are pills, while badges and status tags use 6px.

## Components

### Buttons
- Primary: solid evergreen with an inset top highlight, 36px tall.
- Outline: surface background with a hairline border.
- Soft variants: wash background with a `-100` border.
- Small buttons are 30px and large buttons 44px.
- Every button presses down 1px on `:active`.

### Chips
- Pill-shaped, 32px tall, with a hairline border.
- The active chip inverts to an ink background with surface-colored text.
- Counts appear in mono inside a small tile.

### Cards / Containers
- 18px radius, hairline-soft border, `--shadow-sm`. Cards are never nested.
- Metric cards carry a 28×3px tone tab at the top-left, an icon tile in the tone's wash, and a mono value.

### Inputs / Fields
- Controls are 40px with an 8px radius.
- Focus shows an evergreen border plus a 3px ring.
- Touched invalid fields turn red.
- **Inset floating labels:** wherever a `.field` holds exactly a `label` followed by one `.input`, `.select` or `.textarea`, the label moves inside the control at 11px and the control grows to 50px. This is done purely with CSS `:has()`, so templates stay unchanged.

### Tables
- Sticky headers on `surface-sub`.
- Zebra rows mixed at 55%.
- Rows tint with evergreen wash on hover.
- Numbers are tabular.
- `.table-wrap` caps its height at 72vh so the sticky header engages.

### Navigation
- **Command palette (Ctrl/⌘ K):** searches every page plus shell actions. Arrow keys move, Enter runs, Esc closes.
- **App launcher:** a masonry panel of all modules that rises above the dock. Each module has a graphite icon tile; the current module is tinted.
- **Contextual tabs:** an evergreen underline scales in under the active tab.
- **Dock buttons:** 40px with a 12px radius, lifting 2px on hover. The active dock button is raised graphite with an evergreen icon.

### Feedback
- Toasts are graphite pills at the top center, under the header, with a red inset edge for errors.
- Empty states use a 56px icon tile inside a dashed halo.
- `.skeleton` provides a shimmer for loading.

## Do's and Don'ts

### Do:
- Read every color from tokens, so dark mode comes for free.
- Use Geist Mono only for figures that are measured or counted.
- Keep one primary action per surface.
- Respect `prefers-reduced-motion`: animations collapse to ~0ms.

### Don't:
- Don't reintroduce gradients on buttons, text or avatars.
- Don't use colored `border-left` strips on cards, alerts or list items.
- Don't style page titles in the accent color.
- Don't re-theme user-picked data colors.
- Don't add eyebrow or kicker labels above headings.
