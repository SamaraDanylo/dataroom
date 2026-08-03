import { useState } from 'react';

import { useActivateNode } from '@/components/nodes/file-actions';
import { NodeRow } from '@/components/nodes/NodeRow';
import { Skeleton } from '@/components/ui/skeleton';
import { useDelayedLoading, usePath } from '@/lib/queries';
import { cn } from '@/lib/utils';
import type { NodeRecord } from '@/lib/types';

interface SearchResultRowProps {
  node: NodeRecord;
}

// Reuses NodeRow rather than a parallel row implementation, adding a locator
// line beneath it. That line sits outside NodeRow's own aria-labelled
// button region, so it stays separate, independently readable text instead
// of folding into (and diluting) the row's accessible name. This wrapper is
// what owns the hover/active background for the whole group — NodeRow only
// paints its own background when it's the entire row (the plain folder
// listing) — so the highlight covers the locator line too instead of
// stopping where NodeRow's own markup ends. `:hover` on this element is
// already true whenever any descendant (including the locator line) is
// hovered, so no extra JS is needed for that half; only the "menu open"
// active state needs to be mirrored down from NodeRow via state.
export function SearchResultRow({ node }: SearchResultRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const activateNode = useActivateNode();

  return (
    <div
      className={cn(
        'border-l-2 border-l-transparent transition-colors',
        menuOpen ? 'border-l-primary bg-accent' : 'hover:bg-muted',
      )}
    >
      <NodeRow node={node} ownsSurface={false} onMenuOpenChange={setMenuOpen} />
      {/* Mouse-only activation: the row's real, keyboard-reachable control is
          NodeRow's labelled button. This just extends its click target so the
          locator line isn't dead space, without adding a second tab stop or
          folding path text into the row's accessible name. */}
      <ParentLocation parentId={node.parentId} onActivate={() => activateNode(node)} />
    </div>
  );
}

function ParentLocation({
  parentId,
  onActivate,
}: {
  parentId: string | null;
  onActivate: () => void;
}) {
  // A search result is always a file or folder inside a room's subtree
  // (searchNodes never returns the room itself), so its parentId is never
  // null in practice — a room is the only node type that can have a null
  // parentId. The null branch below is a defensive fallback, not a real path.
  const pathQuery = usePath(parentId ?? undefined);
  // Called unconditionally ahead of the null early-return below to satisfy
  // the rules of hooks; isLoading is already false for a disabled query.
  const showSkeleton = useDelayedLoading(pathQuery.isLoading);

  if (parentId === null) {
    return <LocationLine label="Data Rooms" onActivate={onActivate} />;
  }

  if (pathQuery.isLoading) {
    return showSkeleton ? (
      <div className="-mt-1 pb-2 pl-11 pr-4">
        <Skeleton className="h-3 w-40" />
      </div>
    ) : null;
  }

  // The chain returned here ends with the parent itself (root-first), and
  // starts with the room — search is scoped to one room, so naming it here
  // (rather than a generic "Data Room" prefix) is what actually orients the
  // user, the same way the folders after it do.
  const ancestors = pathQuery.data ?? [];
  const label = ancestors.map((node) => node.name).join(' / ');
  return <LocationLine label={label || 'this room'} onActivate={onActivate} />;
}

function LocationLine({ label, onActivate }: { label: string; onActivate: () => void }) {
  return (
    <div
      onClick={onActivate}
      className="-mt-1 cursor-pointer truncate pb-2 pl-11 pr-4 text-xs text-muted-foreground/80"
      title={label}
    >
      In {label}
    </div>
  );
}
