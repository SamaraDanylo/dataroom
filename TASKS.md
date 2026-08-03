# Tasks

Rules

- One commit per completed task, conventional commits.
- `[ ]` in a heading = pending, `[x]` = done. Tick the box inside the task's own commit. This file plus `git log` is the full project state — no separate log.
- `[P:n]` — may run in parallel with task n; file sets must not overlap.
- Contracts (types, storage signatures, design tokens) are fixed in task 0 and never change afterwards.
- Sync points require a human look at the running UI before proceeding.

## Working notes

Findings from completed tasks that later tasks must respect. Not a backlog — these are constraints, not work items.

- shadcn ships React 19 templates. Any added component that uses `asChild`/Slot must be converted to `React.forwardRef` for React 18, or refs fail silently — the theme dropdown never opened and the drawer warned about function components until `Button`, `SheetOverlay` and `SheetContent` were converted.
- The shadcn CLI mis-resolves the `@/` alias and writes into a literal `./@/components/ui/` directory. After every `shadcn add`, move the files into `src/components/ui/` and delete the stray directory.
- Never run `shadcn add sidebar`: it injects its own `--sidebar-*` variables that collide with the DESIGN.md token set.
- shadcn menu primitives default to stroke width 2. Indicator icons in `dropdown-menu.tsx` are pinned to 1.75; do the same for any new primitive.
- TanStack Query v5 throws when a `queryFn` resolves `undefined`. Hooks over storage functions that can return undefined (`getNode`, `getFileBlob`) coerce it to `null`. Keep that pattern rather than changing the storage contract.
- `storage.test.ts` runs under `// @vitest-environment node`: jsdom's `structuredClone` cannot clone `Blob`/`File` (jsdom#3363), which breaks every Dexie blob test. New storage tests belong in that file or must repeat the pragma.
- The dev browser's IndexedDB holds demo folders seeded while verifying the sidebar (Financials, Contracts with nested Signed/Drafts). Clear it before the task 5 polish pass so empty states are exercised honestly.
- Closing the viewer while it is still loading returns to the data room root, not the folder the file came from — the node query has not resolved yet, so `parentId` is unknown at that point. The window is one IndexedDB read, and root is a valid destination, so this was left for the polish pass rather than another task 4 round.
- The pill-button rule is gone. DESIGN.md originally gave primary buttons `rounded-full`, which no code ever implemented (`button.tsx` shipped `rounded-md`). Resolved by the human at the task 5 polish pass in favour of the code's direction, not the doc's: every button is `rounded-lg` regardless of variant, and DESIGN.md's shape section now says so. Chips and badges keep `rounded-full` if any are ever added. The `rounded-full` on the sidebar's loading dot is a circle, not a control — leave it.

## [x] 0 — Setup (orchestrator, with human)

- Scaffold: Vite + React + TS strict, Tailwind, shadcn init, TanStack Router + Query, Dexie, Vitest, ESLint + Prettier.
- Wire DESIGN.md tokens as CSS variables, Sora via Fontsource, class-based dark mode, ThemeProvider with system preference + persisted toggle.
- Create `src/lib/types.ts` (NodeRecord) and `src/lib/storage.ts` with full typed signatures throwing `NotImplemented`.
- Commit: `chore: scaffold project, design tokens, storage contract`

## [x] 1 — Storage layer + unit tests [P:2] (implementer)

Files: `src/lib/db.ts`, `src/lib/storage.ts`, `src/lib/storage.test.ts`

- Dexie schema: `nodes` (index `parentId`), `blobs`. No `[parentId+name]` compound index — uniqueness is case-insensitive and an exact-match index cannot answer that, so siblings are compared in memory.
- Implement the full contract from CLAUDE.md. Cascade delete in a single transaction; upload collision suffix ` (1)`, ` (2)`, …; rename rejects duplicates (case-insensitive); name validation (empty/whitespace).
- 10–15 Vitest cases: CRUD; cascade leaves no orphan nodes or blobs; duplicates blocked within a folder and allowed across folders; rename into a taken name; invalid names; suffix increments correctly.

## [x] 2 — App shell + routing [P:1] (implementer)

Files: `src/routes/*`, `src/components/layout/*`, `src/lib/queries.ts`

- Routes: `/` (root) and `/folder/$folderId`; unknown id shows a not-found state with a link to root.
- Glass sticky header with app name and theme toggle; breadcrumbs from `getPath` (collapse on mobile).
- TanStack Query hooks over the storage contract (written against signatures, so parallel with task 1 is safe).
- Content area placeholder awaiting task 3.

## [x] 2b — Sidebar folder tree (implementer)

Files: `src/components/layout/Sidebar*.tsx`, `src/routes/__root.tsx`, `src/components/ui/sheet.tsx` (shadcn add)

- Left sidebar per the DESIGN.md Sidebar section: root "Data Room" row plus nested folders, expandable, current folder highlighted and in sync with the URL, click navigates.
- Tree data comes from the existing contract: one `useChildren` query per rendered folder (cached by TanStack Query, filtered to folders), ancestors expanded via `usePath`. No new storage functions — task 3's mutations already invalidate `['children', parentId]`, which keeps the tree fresh for free.
- Visible from `md:` up; below that, a header toggle opens it as a drawer.
- Navigation only — no placeholder or unimplemented entries.

### [x] Sync point A — merge 1+2+2b, human pass, commit

Shell reviewed and committed. Design decisions taken during the review and now
binding in DESIGN.md: full-width layout, one type scale with no dense-UI
exception, the two active-state geometries, the lifted light `--accent`
(`#EDF2EF` had 1.04:1 against the sidebar surface and was effectively
invisible), and the drawer close button placed outside the panel.

## [x] 3 — Folder contents + CRUD dialogs [P:4] (implementer)

Files: `src/components/nodes/*`

- Contents view: table (name, type, modified, size) on desktop, list rows on mobile; mono for size/date.
- Click folder navigates; click file opens viewer (route exists after task 4; until merged, wire the intent behind a single handler).
- Create-folder dialog with validation; row overflow menu: rename dialog, delete with confirm — folder delete warns it removes nested content.
- Empty folder state with create/upload actions; toasts for create/rename/delete.

## [x] 4 — Upload + PDF viewer [P:3] (implementer)

Files: `src/components/upload/*`, `src/components/viewer/*`

- Upload button + drag-and-drop onto the page; PDF-only validation and a size limit, both with human-readable errors; progress/loading state while reading.
- Viewer: overlay route, iframe over `URL.createObjectURL`, revoke on close; mobile fallback: download / open in new tab.

### Sync point B — merge 3+4, full human pass, commit

Needs a human at the keyboard — neither the implementer nor the reviewer could
drive a native OS file picker from the browser automation tool. Every upload
scenario was verified through synthetic `File`/`DataTransfer` injection, which
exercises the same `useUploadFiles` code path, but nobody has confirmed the
"Browse" button actually opens a picker and returns a file. Check that by hand,
along with Enter-to-submit in the three dialogs (same tooling limitation, see
the task 3 review).

## [x] 5 — Polish pass (orchestrator + human)

Findings from the sync point B human pass, plus the deferred items above.

- Breadcrumbs: up-one-level button (arrow, left of the trail), disabled at root.
- Breadcrumbs: the collapsed `…` becomes a dropdown of the hidden ancestors, each navigating to that folder.
- Breadcrumbs: one separator character in every position — mobile currently mixes a slash and a chevron — and no separator ever renders without an item on both sides.
- Header: logo first, then the sidebar toggle, with clear separation so the two stop reading as a single cluster of squares.
- Modified column: today's timestamps show `HH:mm`; anything older keeps the full date.
- Download action for files, in the viewer and in the row overflow menu. Deliberately no sharing — with no backend or access control it would be a non-functional control, which Requirements.md forbids; it goes in the README's "What I'd do next" instead.
- Every button `rounded-lg` per the revised DESIGN.md shape section.
- Viewer closed mid-load returns to the source folder, not root.
- Run the ux-review skill checklist on every screen; fix findings.
- Skeletons, focus-visible states, long-name truncation, 375px pass, both themes, F5 on a deep folder.
- Remove or finish anything visible but unimplemented.

## [x] 6 — Playwright smoke (implementer) — cut first if out of time

Files: `e2e/*`

- Scenario 1: create folder, open it, upload a PDF, see it in the viewer.
- Scenario 2: rename a file, name updates in the listing.
- Scenario 3: delete a folder with nested content via confirm; contents are gone.

## [x] 7 — README + deploy (orchestrator + human)

- [x] README.md exists from day one and describes the plan; this task turns it into a statement of fact. Verify every claim against the actual code (edge-case table, test coverage, commands), rewrite anything that drifted, remove anything not shipped.
- [x] Deploy to Vercel, verify the hosted URL end to end, replace the placeholder in the README.

README audit done against the shipped code. Three coverage claims were wrong and
were corrected: non-PDF upload and deep-folder refresh both claimed smoke-test
coverage that no spec provides, and cascade delete understated its coverage now
that scenario 3 exercises it. Five shipped edge cases were missing from the
table and were added. The Playwright browser install step was missing from
Setup — a fresh clone could not run `npm run e2e` by following the README.

`vercel.json` adds the SPA rewrite. Every folder and file URL is a client-side
route, so without it a shared deep link or a refresh on `/folder/<id>` returns
404 on Vercel — which would falsify two claims the README makes. `vite preview`
does SPA fallback on its own, so this cannot be caught locally.

Deployed by the human at https://dataroom-opal-eta.vercel.app/ (the login is a
credential step the orchestrator cannot perform), who also filled in the
`Hosted:` line. Verified against the live site afterwards:

- The SPA rewrite works, which was the only failure mode that could not be
  caught locally: `/folder/<id>` and `/file/<id>` both return 200 serving the
  app shell rather than a Vercel 404, and a bogus id renders the in-app
  not-found state.
- Create folder, upload through the real file input, viewer over a blob URL
  with the download control, Escape closing back to the containing folder,
  search with locator lines, and clearing search returning to the folder view.
- A cold reload on a deep folder URL restores the breadcrumb, the sidebar
  ancestor expansion and highlight, and the listing.
- Timestamps from today render as `HH:mm` on the live build.

## [x] 8 — Search (implementer)

Bonus scope from Requirements.md ("search and filtering ... based on contents or file names"). File and folder names only — no content search. That is a deliberate limit, not an omission, and the README says so.

Files: `src/lib/storage.ts` (one addition), `src/lib/storage.test.ts`, `src/components/search/*`, `src/components/layout/AppHeader.tsx`, the route carrying the query param.

- `searchNodes(query: string): Promise<NodeRecord[]>` — the one approved addition to the storage contract, now in CLAUDE.md. Case-insensitive substring match on name, scoped to the whole data room. In-memory filter over all nodes; no new indexes.
- Unit tests: case-insensitive match, partial match anywhere in the name, no results, folders and files both returned, and that the `'__root__'` sentinel never leaks into a result's `parentId`. A full-table scan bypasses the read boundary where that translation normally happens, so this is a real risk, not a formality.
- Header input per the DESIGN.md Header section: persistent from `md:`, collapsing to an icon that expands below it. Debounced, clearable.
- Results replace the folder listing, reusing the existing row components, each row additionally showing its parent path so a result is locatable. Folder rows navigate; file rows open the viewer.
- The query lives in the URL as a search param, so results are shareable and survive a reload. Clearing it returns to the current folder view.
- A no-matches empty state, distinct in wording from the empty-folder state.

## [x] 9 — Pre-deploy fixes (implementer)

Found by the human reviewing the running UI before deploy.

- The breadcrumb up-one-level button is hidden at the data room root, not
  rendered disabled. This reverses the task 5 decision: keeping a permanently
  dead control on the root screen reads as broken rather than as stable
  chrome, and root is where a first-time visitor lands. Below root it behaves
  exactly as it does now.
- Rows flash sage-green while navigating between folders. `skeleton.tsx` uses
  `bg-accent`, and `--accent` is the sage selection surface, so every loading
  skeleton pulses in the brand accent. DESIGN.md is explicit that accent is the
  selection/hover surface, not a general-purpose one. Confirm this is the whole
  cause before fixing — a skeleton that appears and vanishes within a frame is
  its own problem even in the right colour.
- Search result rows: hover highlights only the `NodeRow` portion and the
  locator line beneath it is neither highlighted nor clickable, because
  `SearchResultRow` renders the two as siblings and `NodeRow` owns both the
  hover surface and the click target. The whole result row must hover and
  activate as one unit — without folding the locator line back into the row's
  accessible name, which is why it was placed outside to begin with. Check the
  hover token too: DESIGN.md gives `muted` for hover in both contexts, and
  `accent` with a primary left border is the selected state, not hover.

## [x] 10 — Favicon and format tests (implementer)

Added after the backlog closed, prompted by the human.

- Favicon matching the header's lucide `Vault` mark: SVG plus a 32px PNG
  fallback and a 180px apple-touch-icon, with `theme-color` metas for the light
  and dark backgrounds. An opaque sage tile with the mark knocked out in white,
  so it stays legible against light and dark browser chrome without depending on
  `prefers-color-scheme`, which favicons support inconsistently. The first cut
  fused into a blob at 16px and was retuned after inspecting an upscaled 16px
  raster — the mark is checked at the size it is actually used, not just at
  full size.
- Unit tests for `formatModifiedDate` and `formatFileSize`, which had none. The
  today-versus-older branch is covered at the midnight boundary — 23:59 against
  00:00:01, seconds apart but different days, which an elapsed-time
  implementation would get wrong. Fake timers keep the tests from passing today
  and failing tomorrow.

## [x] 11 — Mobile viewer and download guards (implementer)

Found by the human on a Pixel 8 against the deployed site.

- The mobile viewer renders an iframe that Chrome for Android cannot fill, so it
  shows Chrome's own placeholder: a dead blue "Open" button and the blob UUID
  where the filename should be. DESIGN.md's mobile viewer rule has been changed
  accordingly — no iframe on mobile, an explicit unavailable-preview panel
  instead.
- The download control has no in-flight guard. Ten taps produced ten
  downloaded files. It is also slow enough on a real device that the user has
  time to tap repeatedly, which is exactly why the guard is needed rather than
  optional.

## [x] 12 — Long names overflow dialogs on mobile (implementer)

Found by the human on a Pixel 8 against the deployed site, with a real
document name roughly 90 characters long and containing no spaces.

- The rename and delete dialogs widen past the viewport, pushing their title,
  body text, input and buttons off the right edge and giving the page a
  horizontal scrollbar. `DialogTitle`, `DialogDescription` and their
  alert-dialog equivalents have no wrapping or `min-w-0` constraint, and
  `DialogContent` is a grid, so one unbreakable string sets the track width.
- The mobile viewer fix from task 11 is confirmed working on the device.

## [x] 13 — Data rooms: model and storage (implementer)

Requirements.md asks for creating data rooms in the plural. A single implicit
root satisfied that only by leaning on the intro's "the Data Room is the
top-level folder or drive" and ignoring the technical bullet. Decided with the
human: add a real room level. See CLAUDE.md for the revised type and contract —
this is the one approved change to `NodeRecord`.

Files: `src/lib/types.ts`, `src/lib/storage.ts`, `src/lib/storage.test.ts`,
`src/lib/queries.ts`.

- `type` gains `'room'`. Two invariants, enforced in storage, not just in the UI:
  only a room may have a `null` parent, and rooms never nest.
- `createRoom(name)` added; `createFolder` and `uploadFile` reject a `null`
  parent. `renameNode`, `deleteNode` and `getPath` treat a room as an ordinary
  node — cascade delete already removes a whole room correctly.
- `searchNodes(query, roomId)` is scoped to that room's subtree, and never
  returns the room itself. A room is the boundary around one deal; results from
  another deal are what a data room exists to prevent.
- Tests: the two invariants rejected at the storage layer, room name uniqueness,
  cascade delete of a room leaving no orphan nodes or blobs, and search
  returning nothing from a sibling room.

## [x] 14 — Data rooms: UI (implementer)

Depends on 13. See the DESIGN.md "Rooms list" section and the revised Sidebar
and breadcrumb rules.

- `/` becomes the rooms list; `/room/$roomId` opens a room. Folder URLs stay
  `/folder/$folderId` — ids are globally unique and `getPath` yields the room,
  so no nested route params.
- Rooms list reuses the contents view components; create/rename/delete rooms;
  empty state for no rooms; no Upload or New folder there.
- Sidebar top level lists rooms under a "Data Rooms" row; breadcrumbs start at
  "Data Rooms", then the room.
- Search scopes to the current room and is unavailable on the rooms list, where
  there is no room to scope to.
- The Playwright specs start at the rooms list now, so all three need a room
  created first.

Both landed in one commit: task 13 alone leaves three UI call sites failing
typecheck, and committing a tree that does not compile breaks the definition of
done. Task 14 also fixed sidebar ordering, which had never sorted since task 2b
— `NodeList` sorted, the tree did not, and with one demo room nobody saw it. The
comparator now lives in `src/lib/sortNodes.ts` so the two cannot drift again.
