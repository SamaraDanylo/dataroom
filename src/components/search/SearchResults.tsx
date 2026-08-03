import { SearchX } from 'lucide-react';

import { ErrorState } from '@/components/layout/ErrorState';
import { SearchResultRow } from '@/components/search/SearchResultRow';
import { Skeleton } from '@/components/ui/skeleton';
import { useDelayedLoading, useSearchNodes } from '@/lib/queries';

interface SearchResultsProps {
  // Trimmed, non-blank query — FolderPage only renders this component once
  // that holds, matching searchNodes' own "blank query, no scan" contract.
  query: string;
  // The room this search is scoped to — search never spans across rooms.
  roomId: string;
}

export function SearchResults({ query, roomId }: SearchResultsProps) {
  const { data, isLoading, isError, error, refetch, isFetching } = useSearchNodes(query, roomId);
  const showSkeleton = useDelayedLoading(isLoading);

  if (isLoading) {
    return showSkeleton ? <SearchResultsSkeleton /> : null;
  }

  if (isError) {
    return (
      <ErrorState
        title="Could not run this search"
        message={error instanceof Error ? error.message : 'Something went wrong.'}
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }

  const results = data ?? [];

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
        <SearchX className="size-10 text-muted-foreground md:size-12" strokeWidth={1.75} />
        <div className="space-y-1">
          <h2 className="text-lg font-medium md:text-xl">No matches for &ldquo;{query}&rdquo;</h2>
          <p className="text-sm text-muted-foreground md:text-base">
            Search only looks at file and folder names — try a different name.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="px-4 pb-2 text-sm text-muted-foreground md:text-base">
        {results.length} {results.length === 1 ? 'result' : 'results'} for &ldquo;{query}&rdquo;
      </p>
      <div className="divide-y divide-border">
        {results.map((node) => (
          <SearchResultRow key={node.id} node={node} />
        ))}
      </div>
    </div>
  );
}

// Mirrors SearchResultRow's actual shape (NodeRow's columns plus the added
// location line) so results snap into a layout that's already the right
// height, the same approach NodeListSkeleton takes for the plain listing.
function SearchResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Searching">
      <div className="px-4 pb-2">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index}>
            <div className="flex items-center gap-4 px-4 py-3 md:min-h-12 md:py-0">
              <Skeleton className="size-4 shrink-0 rounded" />
              <Skeleton className="h-4 w-32 md:w-48" />
              <Skeleton className="ml-auto h-4 w-16 md:hidden" />
              <Skeleton className="hidden h-4 w-20 md:ml-auto md:block" />
              <Skeleton className="hidden h-4 w-24 md:block" />
              <Skeleton className="hidden h-4 w-16 md:block" />
            </div>
            <div className="-mt-1 pb-2 pl-11 pr-4">
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
