# Data Room MVP

Take-home assignment: a virtual data room SPA — nested folders, PDF upload and viewing, client-side persistence. All decisions in this file, DESIGN.md and TASKS.md are final. Implement against them; do not revisit or re-litigate them. If a decision genuinely blocks work, stop and escalate to the human.

`Requirements.md` in the repo root is the original assignment text. This file and TASKS.md define how we build; Requirements.md defines what must exist. On any scope question, check Requirements.md first; if it conflicts with a decision here, escalate to the human instead of picking silently.

## Priorities (assignment order, keep it)

1. UX and functionality — intuitive flows, edge cases, error states
2. Design and polish — see DESIGN.md; never ship a visible control that does nothing
3. Code quality and readability

## Stack

- Vite + React 18 + TypeScript (strict)
- TanStack Router (current folder id lives in the URL) + TanStack Query
- Dexie (IndexedDB) as the mock backend
- Tailwind CSS + shadcn/ui — add components on demand per task, never in bulk
- lucide-react icons only
- Vitest for the storage layer, Playwright for 3 smoke scenarios
- Deploy: Vercel, static SPA

## Data model

Flat node table; hierarchy via `parentId`. Binary data lives in a separate table so folder listings never touch blobs.

```ts
// src/lib/types.ts — fixed contract, do not change without escalating
export interface NodeRecord {
  id: string; // nanoid
  parentId: string | null; // null = top level, which only rooms may occupy
  type: 'room' | 'folder' | 'file';
  name: string;
  size?: number; // files only, bytes
  blobId?: string; // files only, key into blobs table
  createdAt: number;
  updatedAt: number;
}
```

Rooms were added at task 13, the one approved change to this type. Requirements.md asks for creating data rooms in the plural, and a single implicit root satisfied that only by reading the intro's "the Data Room is the top-level folder or drive" and ignoring the technical bullet. Two invariants keep a room from being a folder with a different label, and the storage layer enforces both:

- Only a room may sit at the top level. `createFolder` and `uploadFile` reject a `null` parent.
- Rooms never nest. `createRoom` always creates at the top level; a room cannot be created inside anything.

A room is otherwise an ordinary node: rename, delete-with-cascade and `getPath` all treat it like any other row.

Dexie tables: `nodes` (index: `parentId`) and `blobs` (`{ id, data: Blob }`). No `[parentId+name]` compound index — uniqueness is case-insensitive, which an exact-match index cannot answer; sibling names are compared in memory (decision confirmed by the human at task 1 review).

Name uniqueness: enforced per `(parentId, name)`, case-insensitive comparison, original casing preserved for display.

## Storage contract

```ts
// src/lib/storage.ts — signatures are fixed
createRoom(name: string): Promise<NodeRecord>                          // always top level; rooms never nest
createFolder(parentId: string, name: string): Promise<NodeRecord>      // rejects a null parent: only rooms sit at top level
uploadFile(parentId: string, file: File): Promise<NodeRecord>          // auto-suffix " (1)" on name collision; rejects a null parent
renameNode(id: string, name: string): Promise<void>                    // rejects on duplicate within parent
deleteNode(id: string): Promise<void>                                  // cascades to all descendants and their blobs, single transaction
listChildren(parentId: string | null): Promise<NodeRecord[]>
getNode(id: string): Promise<NodeRecord | undefined>
getPath(id: string): Promise<NodeRecord[]>                             // root-first chain, for breadcrumbs
getFileBlob(blobId: string): Promise<Blob | undefined>
searchNodes(query: string, roomId: string): Promise<NodeRecord[]>      // name match, case-insensitive, substring, within one room
```

`searchNodes` was added for task 8. It is an in-memory filter over all nodes — no new indexes. IndexedDB cannot index `null`, so top-level rows carry a `'__root__'` sentinel in `parentId` on disk; a full-table scan bypasses the usual read boundary, so `searchNodes` must translate it back to `null` like every other read. The sentinel never leaves the storage module.

At task 13 it gained a `roomId` and is scoped to that room's subtree. A room is the boundary around one deal, and returning documents from another deal in the same result list is the thing a data room exists to prevent. The room itself is never a result — you cannot navigate to a room from inside it.

UI never talks to Dexie directly — only through this module, wrapped in TanStack Query hooks.

## Conventions

Language

- English everywhere: code, comments, commit messages, all markdown.

Comments

- Only where logic is non-obvious: the cascade-delete transaction, the collision-suffix logic, why blobs are separated. Nothing else.
- Forbidden: narrating comments (`// increment counter`), JSDoc on trivial functions, `TODO` in submitted code.

No AI artifacts

- No emoji anywhere — code, UI, commits, README.
- No marketing tone in README: no "blazingly fast", "seamless", "powerful", no "Built with" footers, no boilerplate feature lists.
- Commit messages: conventional commits, English, no emoji, no generated-with footers. One commit per completed task.

Styling

- Semantic tokens only: `bg-background`, `text-muted-foreground`, etc. Raw palette classes (`bg-white`, `text-stone-500`) and hex values in components are forbidden — the reviewer greps for them.
- Mobile-first: base classes target 375px, extend with `md:` / `lg:`.

## Definition of done (per task)

- `tsc --noEmit`, ESLint, and relevant tests pass
- UI tasks additionally: empty/loading/error states exist, keyboard works in dialogs, checked at 375px and desktop, checked in both themes

## Workflow

- The orchestrator owns architecture and task sequencing per TASKS.md; it delegates implementation to the `implementer` subagent and verification to the `reviewer` subagent.
- The orchestrator does not implement UI changes inline — all implementation goes to the implementer subagent.
- At most 2 subagents in parallel, and only on tasks whose file sets do not overlap.
- Subagents never change contracts (types, storage signatures, design tokens). A blocked contract is a report to the orchestrator, not a workaround.
- The human reviews the running UI at each sync point in TASKS.md before the next tasks start.
- Progress tracking: TASKS.md is the single backlog. When a task passes review, the orchestrator ticks its checkbox in TASKS.md inside that task's commit. There is no separate log file — a fresh session reorients from TASKS.md checkboxes and `git log`.
