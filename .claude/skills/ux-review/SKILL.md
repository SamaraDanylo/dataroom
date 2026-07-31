---
name: ux-review
description: UX polish checklist for the data room UI. Run on every task that adds or changes UI, and across all screens during the polish pass.
---

# UX review checklist

States

- Empty folder shows an inviting empty state with create/upload actions, not a blank area.
- Loading uses skeletons matching the final layout, not centered spinners.
- Errors are human-readable and say what to do next; no raw exception text ever reaches the UI.
- Long file names truncate with ellipsis and expose the full name via `title`; layout never breaks.

Dialogs

- Enter submits, Escape closes.
- Focus moves into the dialog on open and returns to the trigger on close.
- Destructive actions require explicit confirm; folder delete warns that nested content will be removed.
- Submit disables while pending; double-submit is impossible.

Navigation

- Browser back/forward works from any folder.
- F5 in a deep folder restores the same view.
- Breadcrumbs reflect the real path and collapse on mobile.
- Unknown folder id in the URL shows not-found with a way back to root.

Input validation

- Empty and whitespace-only names rejected with a message.
- Duplicate name in the same folder: rename blocked with a message; upload auto-suffixed.
- Non-PDF upload rejected with a clear message naming the constraint.

Responsive and themes

- Verified at 375px and desktop width.
- Verified in both themes; check for unreadable text and white flashes.
- Touch targets at least 40px on mobile.

Never ship a visible control that does nothing.
