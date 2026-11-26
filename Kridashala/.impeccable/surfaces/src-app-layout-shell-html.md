---
version: 1
slug: "src-app-layout-shell-html"
primary_target: "src/app/layout/shell.html"
related_targets: ["src/styles.scss"]
---

## Scope
Whole console (shell + every module + auth). Mode: Operate. Redesign: replace the old visual world and keep all behavior and copy.

## Direction contract
THESIS: a calm graphite instrument panel for the school day. It refuses the violet-gradient, pastel-blob template of the source app.
OWN-WORLD: a graphite rail (#101418) with an evergreen-teal accent and a marigold highlight reserved for warm moments. The canvas is cool stone, with white 18px cards, hairline borders, and soft offset shadows. Type is Geist, with Geist Mono tabular numerals for metrics. Floating-label fields and sticky-header tables. Light and dark themes.
STORY: staff see where they are (an indicator on the rail), what needs doing (metric cards, dense tables), and act with one obvious primary button.
FIRST VIEWPORT: a 248px dark rail on the left that collapses to 72px icons. A 60px frosted topbar holds the school switcher (left) and actions (right). Home shows the greeting panel at the top-left, quick actions in a 2x2 grid, and feature tiles at the right.
FORM: candidate 1 of my list (user-pinned, overriding roll index 5); seed 9beaf26c.
Signature interaction: the rail's active indicator and its collapse width animate on an expo ease-out. The theme toggle cross-fades.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
