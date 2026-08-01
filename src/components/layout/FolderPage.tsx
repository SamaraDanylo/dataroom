import type { ReactNode } from 'react';

import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ErrorState } from '@/components/layout/ErrorState';
import { NotFoundState } from '@/components/layout/NotFoundState';
import { FolderToolbar } from '@/components/nodes/FolderToolbar';
import { NodeList } from '@/components/nodes/NodeList';
import { Skeleton } from '@/components/ui/skeleton';
import { useNode, usePath } from '@/lib/queries';
import type { NodeRecord } from '@/lib/types';

interface FolderPageProps {
  // null renders the data room root; a string is a folder id from the /folder/$folderId route.
  folderId: string | null;
}

export function FolderPage({ folderId }: FolderPageProps) {
  if (folderId === null) {
    return (
      <PageContainer>
        <PageToolbar path={[]} parentId={null} />
        <div className="mt-6">
          <NodeList parentId={null} />
        </div>
      </PageContainer>
    );
  }

  return <ExistingFolderPage folderId={folderId} />;
}

function ExistingFolderPage({ folderId }: { folderId: string }) {
  const nodeQuery = useNode(folderId);
  const pathQuery = usePath(folderId);

  if (nodeQuery.isLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-5 w-48" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </PageContainer>
    );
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
      <PageToolbar path={path} parentId={folderId} />
      <div className="mt-6">
        <NodeList parentId={folderId} />
      </div>
    </PageContainer>
  );
}

function PageToolbar({ path, parentId }: { path: NodeRecord[]; parentId: string | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Breadcrumbs path={path} />
      <FolderToolbar parentId={parentId} />
    </div>
  );
}

function PageContainer({ children }: { children: ReactNode }) {
  return <div className="px-4 py-6 md:px-6">{children}</div>;
}
