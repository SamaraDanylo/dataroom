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

- **Flat node model over a nested tree.** Every folder and file is one row in a `nodes` table holding a `parentId`; hierarchy is derived, not stored.
  - _Why:_ the frequent operations stay cheap and index-backed — listing a folder is one query on the `parentId` index, rename touches one row.
  - _Cost:_ cascade delete has to collect descendants explicitly. That lives in one function, runs in a single transaction, and is unit-tested for orphaned nodes and blobs.
  - _Alternative rejected:_ a nested document gives cascade delete for free, but turns every other operation into a recursive search and every small edit into a rewrite of the whole tree.

- **No `[parentId+name]` compound index.** Duplicate-name checks compare siblings in memory instead.
  - _Why:_ uniqueness is case-insensitive, and an exact-match index cannot answer a case-insensitive lookup. One indexed fetch plus a linear scan over human-scale folder contents.

- **Metadata separated from binary data.** PDF bytes live in a `blobs` table keyed from the node record.
  - _Why:_ folder listings never load file contents, and it mirrors how production splits a database from object storage — swapping in a real API and blob store changes the storage module, not the UI.

- **IndexedDB as the mock backend, behind a contract.** The UI never touches Dexie directly; all access goes through a typed storage module wrapped in TanStack Query hooks.
  - _Why:_ state survives reloads and the app behaves like a real client-server app — loading states, invalidation — rather than an in-memory demo.

- **Folder id in the URL.** The current folder is a route param.
  - _Why:_ back/forward, refresh in a deep folder and shareable links all work. For a data room, sending someone a link to a folder is the core use case, not a nice-to-have.

- **Name collisions handled per context.** Uploading a duplicate auto-suffixes (`report (1).pdf`); renaming into a taken name is rejected with a message.
  - _Why:_ an upload is a bulk action where a suffix matches file-manager convention, while a rename is an explicit choice that deserves an explicit error. Uniqueness is case-insensitive within a folder; the same name is fine in different folders.

- **Search matches names only, not document contents.** Case-insensitive substring match across the whole data room, as an in-memory scan with no added index.
  - _Why:_ a deliberate scope limit. Content search means extracting text from every PDF and maintaining an inverted index — a different feature with its own storage and staleness problems, not a bigger version of this one. Drawing the line at names keeps what ships honest.
  - _Why no index:_ at the scale IndexedDB is standing in for, a scan is simpler and fast enough; an index here would be structure without benefit.
  - The query is a URL param, so a result set is shareable and survives reload, and searching then pressing Back returns to the folder you started from.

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
