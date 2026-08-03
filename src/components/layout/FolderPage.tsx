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
  // Id of the room or folder this route renders — both `/room/$roomId` and
  // `/folder/$folderId` share this component, since a room and a folder are
  // both just a node with children once you're inside them.
  nodeId: string;
  // The `q` search param from the route. A blank/whitespace value is treated
  // as "no search" here too, so this is the single place that decides
  // whether the folder listing or search results are on screen.
  query?: string;
  // Which route rendered this page, used only to pick the right wording for
  // the loading/error/not-found states and to validate the fetched node is
  // actually the kind of thing this route promised (a room id opened via
  // /folder/$folderId, or vice versa, is a mismatch, not a valid page).
  kind: 'room' | 'folder';
}

export function FolderPage({ nodeId, query, kind }: FolderPageProps) {
  const trimmedQuery = (query ?? '').trim();
  const isSearching = trimmedQuery.length > 0;
  return <ExistingFolderPage nodeId={nodeId} query={isSearching ? trimmedQuery : null} kind={kind} />;
}

function ExistingFolderPage({
  nodeId,
  query,
  kind,
}: {
  nodeId: string;
  query: string | null;
  kind: 'room' | 'folder';
}) {
  const nodeQuery = useNode(nodeId);
  const pathQuery = usePath(nodeId);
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
          title={kind === 'room' ? 'Could not load this room' : 'Could not load this folder'}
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
  if (!node || node.type !== kind) {
    return (
      <PageContainer>
        <NotFoundState
          title={kind === 'room' ? 'Room not found' : 'Folder not found'}
          description={
            kind === 'room'
              ? 'This room does not exist, or it may have been deleted.'
              : 'This folder does not exist, or it may have been deleted.'
          }
        />
      </PageContainer>
    );
  }

  // The full ancestor chain arrives from a separate query; fall back to just the
  // current node so the breadcrumb has something to show while it is in flight.
  const path: NodeRecord[] = pathQuery.data ?? [node];
  // A room never nests inside another room and every folder's ancestor chain
  // bottoms out at one, so the first entry of a fully-loaded path is always
  // the room this node lives in — including when the node is itself the room.
  const roomId = path[0]?.id ?? node.id;

  return (
    <PageContainer>
      <PageToolbar path={path} parentId={nodeId} query={query} />
      <div className="mt-6">
        {query !== null ? (
          <SearchResults query={query} roomId={roomId} />
        ) : (
          <NodeList parentId={nodeId} />
        )}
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
  parentId: string;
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
