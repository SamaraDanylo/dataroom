import type { ReactNode } from 'react';

import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ErrorState } from '@/components/layout/ErrorState';
import { NotFoundState } from '@/components/layout/NotFoundState';
import { FolderToolbar } from '@/components/nodes/FolderToolbar';
import { NodeList } from '@/components/nodes/NodeList';
import { SearchResults } from '@/components/search/SearchResults';
import { Skeleton } from '@/components/ui/skeleton';
import { useDelayedLoading, useNode, usePath } from '@/lib/queries';
import type { NodeRecord } from '@/lib/types';

interface FolderPageProps {
  // null renders the data room root; a string is a folder id from the /folder/$folderId route.
  folderId: string | null;
  // The `q` search param from the route. A blank/whitespace value is treated
  // as "no search" here too, so this is the single place that decides
  // whether the folder listing or search results are on screen.
  query?: string;
}

export function FolderPage({ folderId, query }: FolderPageProps) {
  const trimmedQuery = (query ?? '').trim();
  const isSearching = trimmedQuery.length > 0;

  if (folderId === null) {
    return (
      <PageContainer>
        <PageToolbar path={[]} parentId={null} query={isSearching ? trimmedQuery : null} />
        <div className="mt-6">
          {isSearching ? <SearchResults query={trimmedQuery} /> : <NodeList parentId={null} />}
        </div>
      </PageContainer>
    );
  }

  return <ExistingFolderPage folderId={folderId} query={isSearching ? trimmedQuery : null} />;
}

function ExistingFolderPage({ folderId, query }: { folderId: string; query: string | null }) {
  const nodeQuery = useNode(folderId);
  const pathQuery = usePath(folderId);
  const showSkeleton = useDelayedLoading(nodeQuery.isLoading);

  if (nodeQuery.isLoading) {
    return showSkeleton ? (
      <PageContainer>
        <Skeleton className="h-5 w-48" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </PageContainer>
    ) : null;
  }

  if (nodeQuery.isError) {
    return (
      <PageContainer>
        <ErrorState
          title="Could not load this folder"
          message={
            nodeQuery.error instanceof Error ? nodeQuery.error.message : 'Something went wrong.'
          }
          onRetry={() => void nodeQuery.refetch()}
          retrying={nodeQuery.isFetching}
        />
      </PageContainer>
    );
  }

  const node = nodeQuery.data;
  if (!node || node.type !== 'folder') {
    return (
      <PageContainer>
        <NotFoundState />
      </PageContainer>
    );
  }

  // The full ancestor chain arrives from a separate query; fall back to just the
  // current folder so the breadcrumb has something to show while it is in flight.
  const path: NodeRecord[] = pathQuery.data ?? [node];

  return (
    <PageContainer>
      <PageToolbar path={path} parentId={folderId} query={query} />
      <div className="mt-6">
        {query !== null ? <SearchResults query={query} /> : <NodeList parentId={folderId} />}
      </div>
    </PageContainer>
  );
}

function PageToolbar({
  path,
  parentId,
  query,
}: {
  path: NodeRecord[];
  parentId: string | null;
  // Non-null while a search is active. Search spans the whole data room, so
  // the browsed folder's breadcrumb trail would misstate the scope of what's
  // on screen — it's replaced by a label naming the query instead. Each
  // result row's own location line is what orients the user in this state.
  query: string | null;
}) {
  const isSearching = query !== null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {isSearching ? (
        <p className="min-w-0 truncate text-sm font-medium md:text-base">
          Search results for &ldquo;{query}&rdquo;
        </p>
      ) : (
        <Breadcrumbs path={path} />
      )}
      {/* New folder / upload act on this folder's contents, which aren't
          what's on screen while global search results are showing — hiding
          them avoids implying they apply to the search results instead. */}
      {!isSearching && <FolderToolbar parentId={parentId} />}
    </div>
  );
}

function PageContainer({ children }: { children: ReactNode }) {
  return <div className="px-4 py-6 md:px-6">{children}</div>;
}
