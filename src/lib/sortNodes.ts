import type { NodeRecord } from './types';

// Shared by NodeList (the contents table) and SidebarTree (the folder tree)
// so both present the same set of siblings in the same order. Storage
// returns children in insertion order, not sorted, so this only matters
// once it's applied consistently everywhere children are rendered — two
// listings of the same nodes in two different orders reads as a bug.
//
// Rooms first (only relevant on the rooms list, where every row is a room
// anyway), then folders, then files, alphabetically within each group —
// matches the convention users expect from a file browser without needing a
// sortable column header (out of scope for this task).
const typeOrder: Record<NodeRecord['type'], number> = { room: 0, folder: 1, file: 2 };

export function sortNodes<T extends Pick<NodeRecord, 'type' | 'name'>>(nodes: T[]): T[] {
  return [...nodes].sort((a, b) => {
    if (a.type !== b.type) return typeOrder[a.type] - typeOrder[b.type];
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}
