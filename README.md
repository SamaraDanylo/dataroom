# Data Room MVP

A virtual data room for due diligence: nested folders, PDF upload and in-browser viewing, full CRUD, persisted locally. Built as a static SPA with the backend mocked at the storage layer, so the UI is ready to point at a real API without changes.

Hosted: https://dataroom-opal-eta.vercel.app/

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

- **Flat node model over a nested tree.** Each folder/file is a row with a `parentId`; keeps listing and rename cheap (single indexed query), at the cost of an explicit cascade-delete step (one transaction, unit-tested for orphaned nodes/blobs).
- **No compound name index.** Duplicate-name checks are an in-memory comparison against siblings, since uniqueness is case-insensitive and an exact-match index can't do that lookup anyway.
- **Metadata separated from binary data.** PDF bytes live in a separate `blobs` table keyed from the node record, so folder listings never load file contents — mirrors a real DB/object-storage split.
- **IndexedDB behind a typed storage module**, accessed only via TanStack Query hooks — state survives reloads and the app behaves like a real client-server app (loading/invalidation), not an in-memory demo.
- **Folder id in the URL.** Back/forward, refresh, and shareable folder links all work — core to how a data room is actually used.
- **Name collisions handled per context.** Uploads auto-suffix (`report (1).pdf`); renames into a taken name are rejected with a message — uniqueness is case-insensitive per folder, reused across folders.
- **Search matches names only, no content indexing.** Case-insensitive substring scan, query kept as a URL param for shareability. Content search is a different feature (text extraction, inverted index, staleness) — out of scope by design, not by time.

## Edge cases

| Case                                           | Handling                                                                                          | Coverage                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Upload with a name that exists in the folder   | Auto-suffix ` (1)`, ` (2)`, …; the final name is shown in the toast, never silent                 | Unit test                                           |
| Rename into a taken name                       | Rejected with an inline message                                                                   | Unit test                                           |
| Same name in different folders                 | Allowed                                                                                           | Unit test                                           |
| Empty or whitespace-only name                  | Rejected with a message                                                                           | Unit test                                           |
| Delete a folder with nested content            | Confirm dialog warns about nested content; cascade runs in one transaction                        | Unit test (no orphaned nodes or blobs) + smoke test |
| Non-PDF upload                                 | Rejected with a message naming the constraint                                                     | Manual                                              |
| Non-PDF renamed to `.pdf`                      | Rejected: the leading bytes are checked, not just the extension and MIME type                     | Manual                                              |
| File over the 50 MB limit                      | Rejected with a message naming both the file's size and the limit                                 | Manual                                              |
| Several files dropped at once, some invalid    | Each reports its own outcome; the valid ones still upload                                         | Manual                                              |
| Files dropped while the viewer is open         | Ignored — with a document open there is no folder to drop into                                    | Manual                                              |
| Refresh in a deep folder                       | State restored from IndexedDB and URL                                                             | Manual                                              |
| Unknown folder id in URL                       | Not-found state with a link back to root                                                          | Manual                                              |
| Unknown file id, or a file URL naming a folder | Not-found inside the viewer, closing to the containing folder where it is known                   | Manual                                              |
| Long file names                                | Truncated with ellipsis, full name on hover                                                       | Manual                                              |
| Search with no matches                         | Empty state worded distinctly from the empty-folder state                                         | Manual                                              |
| Blank or whitespace-only search                | Returns nothing rather than every node; the folder view stays                                     | Unit test                                           |
| Search result in another folder                | Each row shows its parent path; the breadcrumb is replaced so results never read as folder-scoped | Manual                                              |

## AI workflow

The project is built AI-centric with a deliberate structure rather than ad-hoc prompting:

- An orchestrator session owns architecture and sequencing. All load-bearing decisions — data model, storage contract, design tokens, task decomposition — were made and frozen before any implementation, and live in [CLAUDE.md](CLAUDE.md), [DESIGN.md](DESIGN.md) and [TASKS.md](TASKS.md).
- Implementation is delegated to an [implementer subagent](.claude/agents/implementer.md) that works against fixed contracts in an isolated context; verification runs through a [reviewer subagent](.claude/agents/reviewer.md) checking tests, contract compliance, and conventions.
- The subagents run a lighter model than the orchestrator — Sonnet against Opus, set in each agent's front matter. Architecture and review judgement are where the stronger model earns its cost; scoped implementation against a fixed contract does not, and the split keeps token usage proportionate to the decision being made.
- Two skills back the process: a custom [ux-review checklist](.claude/skills/ux-review/SKILL.md) enforcing states, keyboard behavior, and responsive checks, and Anthropic's public frontend-design skill for visual consistency.
- Progress is tracked as checkboxes in TASKS.md with one commit per task, so the git history doubles as the project log.

The original assignment is kept verbatim in [Requirements.md](Requirements.md) as the source of truth for scope.

## Possible improvements

- Move and drag-and-drop for nodes (the flat model makes it a single `parentId` update plus a cycle check)
- Real backend: the storage contract maps directly onto a REST API with database metadata and blob storage
- Authentication and per-folder access control
- Sharing: link sharing and per-recipient permissions. Deliberately not built here — without a backend or an access-control model a share control would be a button that does nothing, and shipping visible controls that do not work is worse than leaving the feature out
- Full-text search over document contents, extending the existing name search — PDF text extraction plus an index, with the staleness handling that implies
- Deeper mobile PDF viewing (embedded viewers are inconsistent across mobile browsers; currently a download/open-in-new-tab fallback is always offered)
