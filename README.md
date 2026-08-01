# Data Room MVP

A virtual data room for due diligence: nested folders, PDF upload and in-browser viewing, full CRUD, persisted locally. Built as a static SPA with the backend mocked at the storage layer, so the UI is ready to point at a real API without changes.

Hosted: _(Vercel URL, added on deploy)_

## Setup

```
npm install
npm run dev        # local dev server
npm test           # unit tests (storage layer)
npm run build      # production build
```

The smoke tests need a browser binary once, and run against a production build rather than the dev server:

```
npx playwright install chromium
npm run e2e
```

## Stack

React 18, TypeScript (strict), Vite, TanStack Router and Query, Tailwind CSS, shadcn/ui, Dexie (IndexedDB), Vitest, Playwright. Deployed to Vercel as a static SPA.

## Design decisions

**Flat node model over a nested tree.** Every folder and file is a row in a single `nodes` table holding a `parentId`; hierarchy is derived, not stored. This makes the frequent operations trivial and index-backed — listing a folder is one query on the `parentId` index and rename touches one row. Duplicate-name checks deliberately do not use a compound `[parentId+name]` index: uniqueness is case-insensitive, and an exact-match index cannot answer a case-insensitive lookup, so the check compares the folder's siblings in memory (folders hold human-scale file counts, so this is one indexed fetch plus a linear scan). The trade-off is that cascade delete needs explicit descendant collection; that logic lives in one function, runs in a single transaction, and is covered by unit tests that assert no orphaned nodes or blobs remain. A nested-document model would give cascade delete for free but make every other operation a recursive search and turn each small change into a rewrite of the whole tree.

**Metadata separated from binary data.** PDF bytes live in a `blobs` table keyed from the node record, so folder listings never load file contents. This mirrors how a production system splits a database from object storage, which keeps the mock honest: swapping IndexedDB for a real API and blob store changes the storage module, not the UI.

**IndexedDB as the mock backend, behind a contract.** The UI never touches Dexie directly — all access goes through a typed storage module wrapped in TanStack Query hooks. State survives reloads, and the app behaves like a real client-server app (loading states, invalidation) rather than an in-memory demo.

**Folder id in the URL.** The current folder is a route param, so browser back/forward, refresh in a deep folder, and shareable links all work — for a data room, sending someone a link to a folder is the core use case, not a nice-to-have.

**Name collisions handled per context.** Uploading a duplicate auto-suffixes the name (`report (1).pdf`), matching file-manager conventions; renaming into a taken name is rejected with a message, since that is an explicit user choice. Uniqueness is case-insensitive within a folder, and the same name is allowed in different folders.

## Edge cases

| Case                                           | Handling                                                                          | Coverage                                            |
| ---------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------- |
| Upload with a name that exists in the folder   | Auto-suffix ` (1)`, ` (2)`, …; the final name is shown in the toast, never silent | Unit test                                           |
| Rename into a taken name                       | Rejected with an inline message                                                   | Unit test                                           |
| Same name in different folders                 | Allowed                                                                           | Unit test                                           |
| Empty or whitespace-only name                  | Rejected with a message                                                           | Unit test                                           |
| Delete a folder with nested content            | Confirm dialog warns about nested content; cascade runs in one transaction        | Unit test (no orphaned nodes or blobs) + smoke test |
| Non-PDF upload                                 | Rejected with a message naming the constraint                                     | Manual                                              |
| Non-PDF renamed to `.pdf`                      | Rejected: the leading bytes are checked, not just the extension and MIME type     | Manual                                              |
| File over the 50 MB limit                      | Rejected with a message naming both the file's size and the limit                 | Manual                                              |
| Several files dropped at once, some invalid    | Each reports its own outcome; the valid ones still upload                         | Manual                                              |
| Files dropped while the viewer is open         | Ignored — with a document open there is no folder to drop into                    | Manual                                              |
| Refresh in a deep folder                       | State restored from IndexedDB and URL                                             | Manual                                              |
| Unknown folder id in URL                       | Not-found state with a link back to root                                          | Manual                                              |
| Unknown file id, or a file URL naming a folder | Not-found inside the viewer, closing to the containing folder where it is known   | Manual                                              |
| Long file names                                | Truncated with ellipsis, full name on hover                                       | Manual                                              |

## AI workflow

The project is built AI-centric with a deliberate structure rather than ad-hoc prompting:

- An orchestrator session owns architecture and sequencing. All load-bearing decisions — data model, storage contract, design tokens, task decomposition — were made and frozen before any implementation, and live in [CLAUDE.md](CLAUDE.md), [DESIGN.md](DESIGN.md) and [TASKS.md](TASKS.md).
- Implementation is delegated to an [implementer subagent](.claude/agents/implementer.md) that works against fixed contracts in an isolated context; verification runs through a [reviewer subagent](.claude/agents/reviewer.md) checking tests, contract compliance, and conventions.
- Two skills back the process: a custom [ux-review checklist](.claude/skills/ux-review/SKILL.md) enforcing states, keyboard behavior, and responsive checks, and Anthropic's public frontend-design skill for visual consistency.
- Progress is tracked as checkboxes in TASKS.md with one commit per task, so the git history doubles as the project log.

The original assignment is kept verbatim in [Requirements.md](Requirements.md) as the source of truth for scope.

## What I would do next

- Move and drag-and-drop for nodes (the flat model makes it a single `parentId` update plus a cycle check)
- Real backend: the storage contract maps directly onto a REST API with database metadata and blob storage
- Authentication and per-folder access control
- Sharing: link sharing and per-recipient permissions. Deliberately not built here — without a backend or an access-control model a share control would be a button that does nothing, and shipping visible controls that do not work is worse than leaving the feature out
- Search across file names, then content extraction for full-text search
- Deeper mobile PDF viewing (embedded viewers are inconsistent across mobile browsers; currently a download/open-in-new-tab fallback is always offered)
