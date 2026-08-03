import { FolderPlus, Vault } from 'lucide-react';

import { CreateFolderDialog } from '@/components/nodes/CreateFolderDialog';
import { NodeRow } from '@/components/nodes/NodeRow';
import { UploadButton } from '@/components/upload/UploadButton';
import { CreateRoomDialog } from '@/components/rooms/CreateRoomDialog';
import { ErrorState } from '@/components/layout/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useChildren, useDelayedLoading } from '@/lib/queries';
import { sortNodes } from '@/lib/sortNodes';

interface NodeListProps {
  // null is the rooms list — the only node type that can have a null parent
  // is a room, so this doubles as "which listing is this" without a
  // separate flag.
  parentId: string | null;
}

const headerCellClasses = 'text-sm font-medium text-muted-foreground md:text-base';

export function NodeList({ parentId }: NodeListProps) {
  const { data, isLoading, isError, error, refetch, isFetching } = useChildren(parentId);
  const showSkeleton = useDelayedLoading(isLoading);
  const isRoomsList = parentId === null;

  if (isLoading) {
    return showSkeleton ? <NodeListSkeleton /> : null;
  }

  if (isError) {
    return (
      <ErrorState
        title={isRoomsList ? 'Could not load data rooms' : 'Could not load this folder'}
        message={error instanceof Error ? error.message : 'Something went wrong.'}
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }

  const children = data ?? [];

  if (children.length === 0) {
    return isRoomsList ? <RoomsEmptyState /> : <FolderEmptyState parentId={parentId} />;
  }

  const sorted = sortNodes(children);

  return (
    <div>
      <div
        className={`hidden items-center gap-4 border-b border-border px-4 py-2 md:flex ${headerCellClasses}`}
      >
        <span className="flex-1">Name</span>
        <span className="w-20">Type</span>
        <span className="w-36">{isRoomsList ? 'Created' : 'Modified'}</span>
        <span className="w-20 text-right">Size</span>
        <span className="w-9" aria-hidden="true" />
      </div>
      <div className="divide-y divide-border">
        {sorted.map((node) => (
          <NodeRow key={node.id} node={node} />
        ))}
      </div>
    </div>
  );
}

function FolderEmptyState({ parentId }: { parentId: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <FolderPlus className="size-10 text-muted-foreground md:size-12" strokeWidth={1.75} />
      <div className="space-y-1">
        <h2 className="text-lg font-medium md:text-xl">This folder is empty</h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Create a folder to start organizing this data room.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <CreateFolderDialog parentId={parentId} trigger={<Button>New folder</Button>} />
        <UploadButton parentId={parentId} />
      </div>
    </div>
  );
}

// Worded for a first-time visitor: this is the first screen anyone lands on.
// Deliberately no Upload or New folder trigger here — there is nowhere to put
// a file until a room exists.
function RoomsEmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <Vault className="size-10 text-muted-foreground md:size-12" strokeWidth={1.75} />
      <div className="space-y-1">
        <h2 className="text-lg font-medium md:text-xl">No data rooms yet</h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Create a data room to start sharing folders and files securely.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <CreateRoomDialog trigger={<Button>New room</Button>} />
      </div>
    </div>
  );
}

function NodeListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading contents">
      <div className="hidden items-center gap-4 border-b border-border px-4 py-2 md:flex">
        <Skeleton className="h-4 flex-1 max-w-24" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-4 w-20" />
        <span className="w-9" aria-hidden="true" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-3 md:min-h-12 md:py-0">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="h-4 w-32 md:w-48" />
            <Skeleton className="ml-auto h-4 w-16 md:hidden" />
            <Skeleton className="hidden h-4 w-20 md:ml-auto md:block" />
            <Skeleton className="hidden h-4 w-24 md:block" />
            <Skeleton className="hidden h-4 w-16 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
