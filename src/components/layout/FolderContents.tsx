import { File, Folder, FolderOpen } from 'lucide-react';

import { ErrorState } from '@/components/layout/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useChildren } from '@/lib/queries';

interface FolderContentsProps {
  parentId: string | null;
}

// Minimal read-only listing so the routing/data pipeline is verifiable end to end.
// Replaced by the full table/list UI (selection, actions, upload) in task 3.
export function FolderContents({ parentId }: FolderContentsProps) {
  const { data, isLoading, isError, error, refetch, isFetching } = useChildren(parentId);

  if (isLoading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading folder contents">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Could not load this folder"
        message={error instanceof Error ? error.message : 'Something went wrong.'}
        onRetry={() => void refetch()}
        retrying={isFetching}
      />
    );
  }

  const children = data ?? [];

  if (children.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
        <FolderOpen className="text-muted-foreground size-10 md:size-12" strokeWidth={1.75} />
        <div className="space-y-1">
          <h2 className="text-lg font-medium md:text-xl">This folder is empty</h2>
          <p className="text-muted-foreground text-sm md:text-base">
            Folders and files added here will show up in this list.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="divide-border divide-y">
      {children.map((node) => (
        <li key={node.id} className="flex items-center gap-3 px-2 py-3">
          {node.type === 'folder' ? (
            <Folder className="text-muted-foreground size-4 shrink-0" strokeWidth={1.75} />
          ) : (
            <File className="text-muted-foreground size-4 shrink-0" strokeWidth={1.75} />
          )}
          <span className="truncate text-sm md:text-base">{node.name}</span>
        </li>
      ))}
    </ul>
  );
}
