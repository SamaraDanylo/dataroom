import { NodeRow } from '@/components/nodes/NodeRow';
import { Skeleton } from '@/components/ui/skeleton';
import { usePath } from '@/lib/queries';
import type { NodeRecord } from '@/lib/types';

interface SearchResultRowProps {
  node: NodeRecord;
}

// Reuses NodeRow rather than a parallel row implementation, adding a locator
// line beneath it. That line sits outside NodeRow's own aria-labelled
// button region, so it stays separate, independently readable text instead
// of folding into (and diluting) the row's accessible name.
export function SearchResultRow({ node }: SearchResultRowProps) {
  return (
    <div>
      <NodeRow node={node} />
      <ParentLocation parentId={node.parentId} />
    </div>
  );
}

function ParentLocation({ parentId }: { parentId: string | null }) {
  // Disabled (not undefined-guarded away entirely) when the result is
  // already at the data room root, since there is no ancestor chain to fetch.
  const pathQuery = usePath(parentId ?? undefined);

  if (parentId === null) {
    return <LocationLine label="Data Room" />;
  }

  if (pathQuery.isLoading) {
    return (
      <div className="-mt-1 pb-2 pl-11 pr-4">
        <Skeleton className="h-3 w-40" />
      </div>
    );
  }

  const ancestors = pathQuery.data ?? [];
  const label = ['Data Room', ...ancestors.map((node) => node.name)].join(' / ');
  return <LocationLine label={label} />;
}

function LocationLine({ label }: { label: string }) {
  return (
    <div className="-mt-1 truncate pb-2 pl-11 pr-4 text-xs text-muted-foreground/80" title={label}>
      In {label}
    </div>
  );
}
