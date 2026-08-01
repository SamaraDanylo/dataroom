import { Link } from '@tanstack/react-router';
import { ChevronRight, Folder, FolderOpen, House } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { useChildren, useDelayedLoading } from '@/lib/queries';
import type { NodeRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SidebarTreeProps {
  currentFolderId: string | null;
  isExpanded: (id: string) => boolean;
  onToggle: (id: string) => void;
  isMobile: boolean;
  onNavigate?: () => void;
}

const rowBase = 'flex items-center rounded-lg pr-2 text-sm md:text-base transition-colors';
const rowIndent = 8;
const rowIndentStep = 16;

const currentRowClasses = 'bg-accent text-accent-foreground font-semibold';
const idleRowClasses = 'text-foreground hover:bg-muted';

const linkClasses =
  'flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-lg py-1 pl-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function SidebarTree({
  currentFolderId,
  isExpanded,
  onToggle,
  isMobile,
  onNavigate,
}: SidebarTreeProps) {
  return (
    <nav aria-label="Folders" className="flex flex-col px-2 py-2">
      <div
        className={cn(
          rowBase,
          isMobile ? 'min-h-10' : 'min-h-8 md:min-h-10',
          currentFolderId === null ? currentRowClasses : idleRowClasses,
        )}
        style={{ paddingLeft: rowIndent }}
      >
        <span className="size-6 shrink-0" aria-hidden="true" />
        <Link to="/" onClick={onNavigate} className={linkClasses} title="Data Room">
          <House
            className={cn('size-4 shrink-0', currentFolderId === null && 'text-primary')}
            strokeWidth={1.75}
          />
          <span className="truncate">Data Room</span>
        </Link>
      </div>
      <FolderChildren
        parentId={null}
        depth={1}
        currentFolderId={currentFolderId}
        isExpanded={isExpanded}
        onToggle={onToggle}
        isMobile={isMobile}
        onNavigate={onNavigate}
      />
    </nav>
  );
}

interface FolderChildrenProps {
  parentId: string | null;
  depth: number;
  currentFolderId: string | null;
  isExpanded: (id: string) => boolean;
  onToggle: (id: string) => void;
  isMobile: boolean;
  onNavigate?: () => void;
}

function FolderChildren({
  parentId,
  depth,
  currentFolderId,
  isExpanded,
  onToggle,
  isMobile,
  onNavigate,
}: FolderChildrenProps) {
  const childrenQuery = useChildren(parentId);
  const showSkeleton = useDelayedLoading(childrenQuery.isLoading);

  if (childrenQuery.isLoading) {
    return showSkeleton ? (
      <div
        className="flex flex-col gap-1 py-1 pr-2"
        style={{ paddingLeft: rowIndent + depth * rowIndentStep }}
      >
        <Skeleton className="h-6 w-3/4" />
      </div>
    ) : null;
  }

  // A failed lookup degrades to "no subfolders here" instead of surfacing a
  // raw error inside the tree; the folder itself remains reachable elsewhere.
  if (childrenQuery.isError) {
    return null;
  }

  const folders = (childrenQuery.data ?? []).filter(
    (node): node is NodeRecord => node.type === 'folder',
  );

  if (folders.length === 0) return null;

  return (
    <>
      {folders.map((folder) => (
        <FolderRow
          key={folder.id}
          node={folder}
          depth={depth}
          currentFolderId={currentFolderId}
          isExpanded={isExpanded}
          onToggle={onToggle}
          isMobile={isMobile}
          onNavigate={onNavigate}
        />
      ))}
    </>
  );
}

interface FolderRowProps {
  node: NodeRecord;
  depth: number;
  currentFolderId: string | null;
  isExpanded: (id: string) => boolean;
  onToggle: (id: string) => void;
  isMobile: boolean;
  onNavigate?: () => void;
}

function FolderRow({
  node,
  depth,
  currentFolderId,
  isExpanded,
  onToggle,
  isMobile,
  onNavigate,
}: FolderRowProps) {
  // Every rendered row queries its own children (cached by TanStack Query) so
  // it both knows whether to show the expand chevron and has the data ready
  // to render nested rows the moment it is expanded.
  const childrenQuery = useChildren(node.id);
  const isChecking = childrenQuery.isLoading;
  const hasChildren = (childrenQuery.data ?? []).some((child) => child.type === 'folder');
  const expanded = isExpanded(node.id);
  const isCurrent = currentFolderId === node.id;
  const FolderIcon = expanded ? FolderOpen : Folder;

  return (
    <div>
      <div
        className={cn(
          rowBase,
          isMobile ? 'min-h-10' : 'min-h-8 md:min-h-10',
          isCurrent ? currentRowClasses : idleRowClasses,
        )}
        style={{ paddingLeft: rowIndent + depth * rowIndentStep }}
      >
        {isChecking ? (
          <span className="flex size-6 shrink-0 items-center justify-center" aria-hidden="true">
            <span className="bg-muted-foreground/30 size-2 animate-pulse rounded-full" />
          </span>
        ) : hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            aria-expanded={expanded}
            aria-label={expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
            className="flex size-6 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight
              className={cn('size-4 shrink-0 transition-transform', expanded && 'rotate-90')}
              strokeWidth={1.75}
            />
          </button>
        ) : (
          <span className="size-6 shrink-0" aria-hidden="true" />
        )}
        <Link
          to="/folder/$folderId"
          params={{ folderId: node.id }}
          onClick={onNavigate}
          className={linkClasses}
          title={node.name}
        >
          <FolderIcon
            className={cn('size-4 shrink-0', isCurrent && 'text-primary')}
            strokeWidth={1.75}
          />
          <span className="truncate">{node.name}</span>
        </Link>
      </div>
      {expanded && hasChildren && (
        <FolderChildren
          parentId={node.id}
          depth={depth + 1}
          currentFolderId={currentFolderId}
          isExpanded={isExpanded}
          onToggle={onToggle}
          isMobile={isMobile}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}
