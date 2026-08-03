import { Link } from '@tanstack/react-router';
import { ChevronRight, Folder, FolderOpen, House, Vault } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { useChildren, useDelayedLoading } from '@/lib/queries';
import { sortNodes } from '@/lib/sortNodes';
import type { NodeRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SidebarTreeProps {
  // Id of the currently open room or folder, from whichever route is active.
  // Ids are globally unique, so one value matches at most one row no matter
  // its depth or whether that row is a room or a folder.
  currentId: string | null;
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

export function SidebarTree({ currentId, isExpanded, onToggle, isMobile, onNavigate }: SidebarTreeProps) {
  return (
    <nav aria-label="Data rooms" className="flex flex-col px-2 py-2">
      <div
        className={cn(
          rowBase,
          isMobile ? 'min-h-10' : 'min-h-8 md:min-h-10',
          currentId === null ? currentRowClasses : idleRowClasses,
        )}
        style={{ paddingLeft: rowIndent }}
      >
        <span className="size-6 shrink-0" aria-hidden="true" />
        <Link to="/" onClick={onNavigate} className={linkClasses} title="Data Rooms">
          <House
            className={cn('size-4 shrink-0', currentId === null && 'text-primary')}
            strokeWidth={1.75}
          />
          <span className="truncate">Data Rooms</span>
        </Link>
      </div>
      <NodeChildren
        parentId={null}
        depth={1}
        currentId={currentId}
        isExpanded={isExpanded}
        onToggle={onToggle}
        isMobile={isMobile}
        onNavigate={onNavigate}
      />
    </nav>
  );
}

interface NodeChildrenProps {
  parentId: string | null;
  depth: number;
  currentId: string | null;
  isExpanded: (id: string) => boolean;
  onToggle: (id: string) => void;
  isMobile: boolean;
  onNavigate?: () => void;
}

// Renders one level of the tree: rooms directly under the "Data Rooms" row
// (`parentId === null`, the only place a room ever lives), or the folders
// nested inside a room/folder everywhere else. Files never appear here — the
// sidebar is a navigation tree, not a listing.
function NodeChildren({
  parentId,
  depth,
  currentId,
  isExpanded,
  onToggle,
  isMobile,
  onNavigate,
}: NodeChildrenProps) {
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

  // A failed lookup degrades to "no children here" instead of surfacing a
  // raw error inside the tree; the room/folder itself remains reachable elsewhere.
  if (childrenQuery.isError) {
    return null;
  }

  const wantedType = parentId === null ? 'room' : 'folder';
  const nodes = sortNodes(
    (childrenQuery.data ?? []).filter((node): node is NodeRecord => node.type === wantedType),
  );

  if (nodes.length === 0) return null;

  return (
    <>
      {nodes.map((node) => (
        <TreeRow
          key={node.id}
          node={node}
          depth={depth}
          currentId={currentId}
          isExpanded={isExpanded}
          onToggle={onToggle}
          isMobile={isMobile}
          onNavigate={onNavigate}
        />
      ))}
    </>
  );
}

interface TreeRowProps {
  node: NodeRecord;
  depth: number;
  currentId: string | null;
  isExpanded: (id: string) => boolean;
  onToggle: (id: string) => void;
  isMobile: boolean;
  onNavigate?: () => void;
}

function TreeRow({ node, depth, currentId, isExpanded, onToggle, isMobile, onNavigate }: TreeRowProps) {
  // Every rendered row queries its own children (cached by TanStack Query) so
  // it both knows whether to show the expand chevron and has the data ready
  // to render nested rows the moment it is expanded.
  const childrenQuery = useChildren(node.id);
  const isChecking = childrenQuery.isLoading;
  const hasChildren = (childrenQuery.data ?? []).some((child) => child.type === 'folder');
  const expanded = isExpanded(node.id);
  const isCurrent = currentId === node.id;
  const isRoom = node.type === 'room';
  // Rooms are distinguished from folders by icon alone (Vault vs Folder), no
  // second colour or badge. Rooms have no open/closed variant, unlike folders.
  const Icon = isRoom ? Vault : expanded ? FolderOpen : Folder;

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
        {isRoom ? (
          <Link
            to="/room/$roomId"
            params={{ roomId: node.id }}
            onClick={onNavigate}
            className={linkClasses}
            title={node.name}
          >
            <Icon className={cn('size-4 shrink-0', isCurrent && 'text-primary')} strokeWidth={1.75} />
            <span className="truncate">{node.name}</span>
          </Link>
        ) : (
          <Link
            to="/folder/$folderId"
            params={{ folderId: node.id }}
            onClick={onNavigate}
            className={linkClasses}
            title={node.name}
          >
            <Icon className={cn('size-4 shrink-0', isCurrent && 'text-primary')} strokeWidth={1.75} />
            <span className="truncate">{node.name}</span>
          </Link>
        )}
      </div>
      {expanded && hasChildren && (
        <NodeChildren
          parentId={node.id}
          depth={depth + 1}
          currentId={currentId}
          isExpanded={isExpanded}
          onToggle={onToggle}
          isMobile={isMobile}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}
