# Design brief

Direction: flat, Material-inspired minimalism on warm stone neutrals with a single sage accent and an espresso-tinted dark theme. Restrained glass in exactly two places. The interface should feel calm, warm, and professional — a tool for lawyers and auditors, not a demo.

Read this before any UI task. Tokens below are the source of truth; wire them as CSS variables in `:root` / `.dark` during setup and never restate them as literals in components.

## Typography

- Primary: Sora (weights 400, 500, 600), self-hosted via Fontsource. 600 for page-level headings and the active sidebar nav item; nothing else.
- Mono: system mono stack, used for file sizes and dates in listings.
- Dense UI (file table, sidebar tree, menus) is 14px on mobile and 16px from `md:` — `text-sm md:text-base`. Dialog body text is 16px. Line height 1.5.
- Desktop scale: the app must not read small. App title in the header: `text-lg`, weight 600, `text-xl` from `md:`. Breadcrumbs and other page chrome: `text-sm`, `text-base` from `md:`. Empty/not-found/error states: icon `size-10` (`size-12` from `md:`); heading `text-lg` weight 500 (`text-xl` from `md:`); supporting copy `text-sm text-muted-foreground` (`text-base` from `md:`). Icon buttons in the header get a 40px (`size-10`) hit area from `md:`. Dense surfaces step up with everything else: `text-sm md:text-base`, and their rows grow to match so the result reads comfortable rather than stretched — tree and menu rows go from 32px to 40px minimum height at `md:`. One type scale governs the whole app; there is no dense-UI exception.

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
| --accent                 | #D5E4DC | #242D26 |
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

- Radius: cards and dialogs 12px (`rounded-xl`); inputs, controls and every button 8px (`rounded-lg`), whatever the variant. Buttons are not pill-shaped. Chips and badges, if any are ever added, are the one exception and stay `rounded-full`.
- Depth comes from tone, not shadows: surfaces differ by background token; shadows only where shadcn ships them by default (popover, dialog).
- No gradients anywhere.

## Glass (exactly two places)

1. Sticky header: `bg-background/80` + `backdrop-blur` so content slides underneath.
2. Overlay scrims — dialogs, the PDF viewer, and the mobile sidebar drawer: dark scrim with slight blur instead of flat black. The drawer panel itself is opaque; only its scrim is glass.

Nowhere else — no glass cards, no glass buttons, no glow. If header blur visibly stutters on mobile during the polish pass, drop it from the header and keep it on overlays.

## Selection and active states

Two contexts, two geometries. The colors are the same; only the shape differs.

- Sidebar nav items — Material-style pill: the list container carries `px-2` so rows inset from both edges, the row is `rounded-lg` with `accent` background, `accent-foreground` text at weight 600, and its icon in `primary` (set explicitly — it must not inherit the row's text color). No left border.
- File table rows (task 3) — full-bleed: radius 0, `accent` background + 2px left border in `primary`, running edge to edge.
- Hover in both contexts is `muted`.
- Every enabled interactive control (buttons, menu items, breadcrumb links, navigable rows) shows `cursor: pointer`. Tailwind v4 preflight leaves buttons at `cursor: default`, so this is restored once with a base-layer rule in `index.css` — not by sprinkling `cursor-pointer` per component.

## Sidebar

A left sidebar holds the folder tree. It is navigation only — the tree is its entire content. No settings, no filters, no placeholder entries: nothing appears there until it works.

- Surface: `bg-muted/40` with `border-r border-border`. Width `w-64`, fixed; the content area takes the remaining width and stays full-bleed per the responsive rules.
- Structure: a top row labelled "Data Rooms" (lucide `House`) linking to the rooms list, then the rooms themselves (lucide `Vault`, the same mark as the app logo), then folders nested inside each room. Each level indents by 16px; a room or folder containing no subfolders shows no expand chevron, so the control is never a dud.
- Rooms are visually distinct from folders by icon alone — `Vault` against `Folder`. No second colour, no badge. A room that looked like a folder would be a folder.
- Icons at 16px, stroke 1.75: `ChevronRight` for the expand toggle (rotated 90° when open), `Folder` / `FolderOpen` for the node itself.
- Rows: `rounded-lg`, `text-sm md:text-base`, min height 32px on mobile and 40px from `md:` (the mobile drawer also uses 40px for touch), name truncated with the full name in `title`.
- Current folder: the sidebar pill from "Selection and active states" — `rounded-lg`, `accent` background, `accent-foreground` text at weight 600, folder icon in `primary`, no left border. The tree container carries `px-2` so pills inset from both sidebar edges.
- The tree follows the URL: the current folder is highlighted and its ancestors are expanded on load, including a deep link opened cold.
- Expansion state is UI state, not persisted; the folder id stays in the URL, never duplicated into a store.

### Mobile drawer chrome

- The drawer carries a visible header: `h-14` (matching the mobile app header), `px-4`, `border-b border-border`, with the title "Folders" at `text-base` weight 500. This is the real `SheetTitle`, not a screen-reader-only one. The tree scrolls beneath it.
- The close button sits **outside** the panel, over the scrim, vertically centred against that header (`absolute top-2 -right-12`): `size-10`, `rounded-lg`, `border border-border`, solid `bg-background`, lucide `X` at 20px stroke 1.75. It is not glass — the scrim behind it is.
- It must remain a DOM descendant of the sheet content so the focus trap and Escape handling still cover it; only its position is outside. The panel therefore must not clip overflow — scrolling belongs to an inner container, never the panel itself.
- This placement assumes the fixed `w-64` drawer. A full-width drawer would leave it nowhere to sit, so the width and this offset change together or not at all.

## Header

Left to right: the app logo and title, a divider, the sidebar toggle (mobile only), then search, then the theme toggle pushed to the right edge. The logo comes first and the toggle second, separated by the divider — flush against each other they read as one control rather than two. The divider belongs to the toggle: when the toggle is hidden from `md:` up, the divider goes with it. A separator with a control on only one side is a bug, the same rule the breadcrumbs follow.

Search sits between the navigation controls and the theme toggle.

- From `md:`: a persistent input, `rounded-lg`, lucide `Search` at 20px stroke 1.75 inside the leading edge. It takes the free space between the toggle and the theme control rather than a fixed width, and caps at a comfortable reading measure instead of stretching across a wide viewport.
- Below `md:`: a `Search` icon button at `size-10`. Tapping it expands the field across the header, temporarily displacing the logo and title; a control to collapse back is always visible while expanded. There is no state where the field is open and cannot be closed.
- A clear control (lucide `X`, 16px, stroke 1.75) appears inside the field only when there is a query. It never occupies space while the field is empty.
- The field is a real input at every width — never a button that opens a search dialog.

While a search is active, the page beneath the header belongs to the results, not to the folder that happens to be open behind them:

- The breadcrumb trail is replaced by a "Search results" label naming the query. Search spans the whole data room, so leaving the browsed folder's path on screen tells the user results are scoped to that folder when they are not.
- Actions that target the browsed folder — New folder, Upload — are hidden for the same reason. They return when the query is cleared.
- Each result row carries its own location line, which is what orients the user instead.

## Responsive (mobile-first)

- Base layout targets 375px; widen with `md:` / `lg:`.
- Sidebar from `md:` up. Below that it is hidden and reached from a header toggle (lucide `PanelLeft`) that opens it as a left drawer; selecting a folder navigates and closes the drawer.
- Full-width app, like Drive/Dropbox: header and content span the entire viewport width. No max-width container anywhere in the shell; horizontal padding only — `px-4` base, `px-6` from `md:`.
- Header height: `h-14` base, `h-16` from `md:`.
- File table becomes a list on mobile: name on top, metadata below, overflow menu on the right.
- Breadcrumbs collapse to "… / current" on narrow screens.
- The root crumb is a house icon (lucide `House`, 16px base / 20px from `md:`, stroke 1.75) with the label "Data Rooms", linking to the rooms list. The room is the crumb after it, then folders. The root crumb must read as a clickable link, never as plain text, and carries that one name everywhere it appears (breadcrumb and sidebar) — never "Root" in one place and "Data Rooms" in another.

## Rooms list

The entry screen is the list of data rooms, not a folder. It reuses the contents view's row and table components rather than a parallel implementation — a room row shows name and created date, with the same overflow menu for rename and delete.

- Room deletion warns that it removes everything in the room, in the same wording shape as folder deletion. It is the most destructive action in the app and must not read as lighter than deleting a folder.
- Empty state: no rooms yet, with a create action. Worded for someone who has never seen the app, since it is the first thing a new visitor sees.
- Upload and New folder do not appear here. There is nowhere to put a file until a room exists, and a control that cannot work must not be shown.
- Dialogs: full-width bottom-sheet feel on mobile, centered modal from `md:`.
- Touch targets at least 40px.
- Nothing may make the page scroll horizontally. File names are user data and arrive long and unbroken — no spaces, no hyphens — so anywhere a name is displayed in full rather than truncated, it must wrap mid-word rather than widen its container. Dialogs are the trap: their content is a grid, and a grid item's default `min-width: auto` lets one unbreakable string push the whole dialog past the viewport, taking its buttons off-screen with it. Rows truncate with the full name in `title`; dialogs wrap.
- PDF viewer on mobile: do not render the iframe at all. Show an explicit "preview is not available here" panel naming the file, with "Download" and "Open in new tab" as the actions. Verified on Chrome for Android: an iframe over a blob URL renders Chrome's own placeholder with a dead "Open" button and the blob UUID in place of the filename — a broken control we did not write and cannot style. Attempting the embed and falling back is worse than not attempting it. Desktop keeps the iframe.

## Hard don'ts

- No second chromatic color, no color-cycling for file types
- No hardcoded colors in components (semantic tokens only)
- No gradients, glow, or decorative shadows
- No emoji as icons
- No visible but unimplemented controls
