---
name: Kridaverse
description: Picture-Book Pages, a bright and friendly workspace for preschool teams.
colors:
  sky: "#4FC3F7"
  sunshine: "#FFD54F"
  coral: "#FF8A65"
  mint: "#81C784"
  lavender: "#B39DDB"
  action-blue: "#0277BD"
  paper: "#FFFAF3"
  ink: "#26364A"
typography:
  display:
    fontFamily: "Nunito, Trebuchet MS, system-ui, sans-serif"
    fontSize: "clamp(28px, 3vw, 36px)"
    fontWeight: 900
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  page-title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "25px"
    fontWeight: 900
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.55
  metric:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.1
rounded:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "22px"
  xl: "26px"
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
    backgroundColor: "#0277BD"
    textColor: "#FFFFFF"
    rounded: "999px"
    height: "40px"
  card:
    backgroundColor: "#FFFFFF"
    rounded: "22px"
  navigation:
    backgroundColor: "#FFFFFF"
    activeColor: "#0277BD"
    rounded: "999px"
---

# Design System: Picture-Book Pages

## Overview

Kridaverse should feel like a welcoming early-learning space translated into a modern school app. The visual world takes its cues from illustrated picture books: bright paper, clear chapter-like navigation, warm rounded type, and friendly scenes that make school work feel approachable. Expressive color belongs to the navigation, progress, and illustrations; teacher records, forms, and financial data stay calm and easy to scan.

The desktop shell uses a bright sticky top bar with the school switcher, breadcrumbs, search, module launcher, and support tools. On narrower screens, tools wrap into an accessible second row. The launcher unfolds below the header as colorful, labeled chapter cards. Page-level contextual tabs remain available for sibling routes.

## Colors

The five user-pinned colors are the illustration and accent palette:

- **Sky blue** `#4FC3F7`: primary illustration color, selected navigation washes, and soft data visualizations.
- **Sunshine yellow** `#FFD54F`: warm highlights, reminders, and friendly brand accents.
- **Coral** `#FF8A65`: attention and celebration details.
- **Mint** `#81C784`: positive progress and nature-inspired accents.
- **Lavender** `#B39DDB`: supporting navigation and learning details.

Use the deep blue action color `#0277BD` with white text for high-contrast primary actions. Dark ink `#26364A` and muted ink `#586B80` keep body copy readable on paper and pastel surfaces. Pastel washes sit behind content rather than replacing its text color.

The light canvas is warm paper (`#FFFAF3`), with white reading surfaces and soft blue, yellow, coral, mint, or lavender tints. Status colors retain distinct accessible foregrounds and washes. User-selected calendar colors remain data and are not rewritten when the design changes.

The existing theme toggle remains functional. Dark mode uses a soft blue-night canvas, lifted blue surfaces, light text, and the same five accents; it does not revert to a black enterprise rail.

## Typography

Nunito is the rounded UI and display face, loaded as a real web font with system fallbacks. Headings and headline dashboard metrics use a confident weight and friendly tracking; summary figures sit on small pastel paper tabs with tabular numerals. Geist Mono remains reserved for dense measured values and tabular detail. Body and muted text maintain at least 4.5:1 contrast on their intended surfaces.

## Layout

- The top navigation stays sticky and bright. Its home mark, school picker, route breadcrumb, command search, workspace tools, and account menu retain their existing actions.
- The module launcher is a colorful, responsive grid of every existing module and route. Pastel chapter colors distinguish groups without hiding labels or active states.
- The home greeting is an illustrated storybook scene. Existing attendance, fees, staffing, admissions, events, and activity data remain live and unchanged.
- Dashboard headline metrics use restrained, sticker-like pastel tabs and rounded numerals to make school analytics feel handmade without reducing scanability.
- Page structures retain their current task-oriented arrangements, with more breathing room, softer section groupings, and rounded surfaces.
- Tables keep sticky headers, comfortable row spacing, subtle pastel alternation, readable badges, and clear hover/selection states.
- Forms retain their current fields, validation, and flows with rounded controls and pastel focus rings.
- At tablet and phone widths, the header tools remain reachable, content columns stack, and tables keep their horizontal-scroll behavior.

## Components and Motion

- Cards use 22–26px corners, fine borders, and soft offset shadows. Color washes are restrained to the card's illustration or accent role.
- Buttons are rounded, have clear hover and pressed states, and preserve a visible keyboard focus ring.
- Badges use high-contrast status text on light washes; status meaning is never conveyed by color alone.
- The module launcher, support tools, and existing dialogs retain their actions and semantics with softer corners and colorful icon tiles.
- The open-book dashboard illustration now lives inside an animated storybook scene (`app-scene`): a smiling sun with slowly turning rays, drifting clouds, twinkling stars, rolling hills, and a swaying kite on the home banner or a school bus driving along the road on the sign-in pages. Scene loops are transform/opacity only and sit behind content.
- Home focal sequence: the banner settles in, a coral crayon underline draws beneath the user's name, dashboard tiles arrive as one staggered set (capped at ~0.6s), headline figures count up, and meters and bars "colour in" via clip-path. Tiles on the home dashboard opt into `.bento-playful` (doodle corner, accent lift, icon wiggle on hover); other bento pages are unchanged.
- Sign-in pages: the Schools/Families selector uses a sliding indicator to show the portal change, the card pops in with soft sunshine and mint blobs behind it, and the login button carries a light sweep on hover.
- Hover lifts and page transitions stay subtle. `prefers-reduced-motion` stops every loop and entrance, and count-ups render their final value immediately.
- The same storybook language runs through every page (global "Playful theme" layer in `styles.scss`): page title bars (`.canvas-head`) are sky strips with a peeking, slowly turning sun, rolling hills and a crayon underline beneath the title; rail panels cycle sky/sun/lavender washes and slide in; canvas content, card grids, master lists, kanban lanes, timelines and the first table rows arrive as a short capped cascade; kanban lanes and step badges cycle the palette; pane and dialog headers share the sky gradient; empty-state icons float; primary buttons carry the sign-in sweep; chips and segmented toggles pop when selected; the active module tab gets a coral crayon underline.
- Entrance animations use `animation-fill-mode: backwards` and skip `app-modal`, so no transform lingers on page containers and fixed-position slide-overs always cover the viewport.

## Mobile App UI

Phones and the Capacitor Android app get a separate, app-native layout instead of a squeezed console. `UiModeService` turns it on for viewports up to 767px (up to 1023px inside the native app) and sets `html.m-ui`; staff can switch with "Use desktop layout" in More or "Use mobile layout" in the desktop account menu (saved as `kd-ui`).

- **Chrome (`layout/mobile-shell`):** a translucent sticky app bar (school mark and module on top-level tabs; back arrow, module and page elsewhere) with search, notifications and account; sibling pages as swipeable chips under it; a floating rounded tab bar with Home, Attendance, a raised Create button, Messages (Communication) and More. The tab bar hides while typing so forms stay usable.
- **Bottom sheets** replace dropdowns and the launcher: Create (shortcuts to attendance, diary, media and child activities), More (profile, every module as a colored chapter tile, assistant, tutorials, support, dark theme switch, reload, layout switch, logout), Notifications and school switching. Sheets drag down to dismiss and the Android back button closes them.
- **Mobile Home (`pages/mobile-home`):** storybook greeting, today's attendance card with the Mark action, shortcut tiles, only the follow-ups that need attention, fee collection, swipeable upcoming events and recent activity. Pull down to refresh data.
- **Shared pages under `html.m-ui`:** dialogs open as bottom sheets, rails become swipeable filter chips, controls are touch sized with 16px field text, the command palette drops from the top, the assistant is full screen, and safe-area insets are respected (`viewport-fit=cover`).
- **Parent app (`pages/family`, Families portal, Android only):** an app bar with refresh and log out, and a floating translucent tab bar with Home, Feed, Attendance, Fees and Messages. Home opens on an animated storybook header (`app-scene`) with the greeting. Overlapping it is a Today card with child avatar rings and a live attendance status. Below come quick tiles (message school, fees, notices, events) with count badges, a fees-due banner, swipeable photo "Moments" from the feed, notice cards with an Important flag, and ticket-style events. The Feed shows swipeable photo posts. Attendance has a present-rate ring, a 30-day colour-coded calendar and the history. Fees shows a balance card with a paid progress bar above the invoices. Messages is a chat with a composer docked above the tab bar. Styles are split across `family.scss` and `family-tabs.scss` to stay within the component style budget.
- **Fonts:** Nunito is bundled with the app (`@fontsource-variable/nunito`, listed in `angular.json` styles), so the Android app keeps its rounded type without network access to Google Fonts.

## Accessibility and Product Constraints

- Preserve all content, routes, APIs, forms, validation, permissions, state, and data flow.
- Keep keyboard focus visible, touch targets comfortable, status labels explicit, and text contrast at WCAG AA levels.
- Decoration never covers controls, competes with dense records, or introduces new product claims.
