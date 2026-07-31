# Design brief

Direction: flat, Material-inspired minimalism on warm stone neutrals with a single sage accent and an espresso-tinted dark theme. Restrained glass in exactly two places. The interface should feel calm, warm, and professional — a tool for lawyers and auditors, not a demo.

Read this before any UI task. Tokens below are the source of truth; wire them as CSS variables in `:root` / `.dark` during setup and never restate them as literals in components.

## Typography

- Primary: Sora (weights 400, 500, 600), self-hosted via Fontsource. 600 only for page-level headings.
- Mono: system mono stack, used for file sizes and dates in listings.
- Base size 14px in dense UI (tables, menus), 16px for dialog body text. Line height 1.5.

## Color tokens

Single chromatic color: sage. Any other hue may appear only as the destructive semantic. Neutrals are warm (stone family, espresso-tinted in dark) — never zinc/slate/gray.

| shadcn variable          | Light   | Dark    |
| ------------------------ | ------- | ------- |
| --background             | #FAF9F7 | #1A1410 |
| --foreground             | #292524 | #EAE4DD |
| --card                   | #FFFFFF | #231C16 |
| --card-foreground        | #292524 | #EAE4DD |
| --popover                | #FFFFFF | #231C16 |
| --popover-foreground     | #292524 | #EAE4DD |
| --primary                | #4A7C6F | #A8C8BE |
| --primary-foreground     | #FFFFFF | #1A2E29 |
| --secondary              | #EDEBE8 | #2E261F |
| --secondary-foreground   | #57534E | #A89F96 |
| --muted                  | #F0EEEB | #2A221C |
| --muted-foreground       | #78716C | #A89F96 |
| --accent                 | #EDF2EF | #242D26 |
| --accent-foreground      | #33564D | #C3DAD2 |
| --destructive            | #B4544A | #CF7B71 |
| --destructive-foreground | #FFFFFF | #2A1310 |
| --border                 | #E7E5E4 | #332A22 |
| --input                  | #E7E5E4 | #332A22 |
| --ring                   | #4A7C6F | #8FB8AC |

Notes

- `accent` is the selection/hover surface (sage tint), not a second brand color.
- Primary hover: darken light primary toward #416E62; in dark, nudge toward #99BBB0. Use Tailwind opacity/brightness modifiers, not new hex values.
- Faint metadata text (row secondary info): `muted-foreground` at 70–80% opacity, do not invent a new token.

## Icons

- lucide-react only, stroke width 1.75 everywhere.
- 16px inside menus and rows, 20px in the toolbar/header. One size per context.
- Never emoji, never mixed icon sets.

## Shape and depth

- Radius: cards and dialogs 12px, inputs and controls 8px, primary action buttons and chips pill (`rounded-full`).
- Depth comes from tone, not shadows: surfaces differ by background token; shadows only where shadcn ships them by default (popover, dialog).
- No gradients anywhere.

## Glass (exactly two places)

1. Sticky header: `bg-background/80` + `backdrop-blur` so content slides underneath.
2. Dialog and PDF-viewer overlays: dark scrim with slight blur instead of flat black.

Nowhere else — no glass cards, no glass buttons, no glow. If header blur visibly stutters on mobile during the polish pass, drop it from the header and keep it on overlays.

## Selection and active states

- Selected/active row: `accent` background + 2px left border in `primary`. Border radius 0 on that row edge.
- Hover on rows: `accent` at reduced opacity or `muted`, pick one during implementation and use it consistently.

## Responsive (mobile-first)

- Base layout targets 375px; widen with `md:` / `lg:`.
- File table becomes a list on mobile: name on top, metadata below, overflow menu on the right.
- Breadcrumbs collapse to "… / current" on narrow screens.
- Dialogs: full-width bottom-sheet feel on mobile, centered modal from `md:`.
- Touch targets at least 40px.
- PDF viewer on mobile: keep the iframe attempt, but always show a "Download" / "Open in new tab" fallback since mobile browsers render embedded PDFs inconsistently.

## Hard don'ts

- No second chromatic color, no color-cycling for file types
- No hardcoded colors in components (semantic tokens only)
- No gradients, glow, or decorative shadows
- No emoji as icons
- No visible but unimplemented controls
