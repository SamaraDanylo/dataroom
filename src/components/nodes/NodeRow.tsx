import { File, Folder, Vault } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

import { useActivateNode } from '@/components/nodes/file-actions';
import { formatFileSize, formatModifiedDate } from '@/components/nodes/format';
import { NodeRowMenu } from '@/components/nodes/NodeRowMenu';
import { cn } from '@/lib/utils';
import type { NodeRecord } from '@/lib/types';

interface NodeRowProps {
  node: NodeRecord;
  // False when an ancestor (the search result row) owns the hover/active
  // background for a group that extends past this component's own markup
  // (it also renders a locator line below). NodeRow keeps painting its own
  // background whenever it is the whole row, which is the common case.
  ownsSurface?: boolean;
  // Lets an ancestor mirror the row action menu's open state so it can keep
  // its own background in sync with NodeRow's "active" (menu open) state.
  onMenuOpenChange?: (open: boolean) => void;
}

export function NodeRow({ node, ownsSurface = true, onMenuOpenChange }: NodeRowProps) {
  const activateNode = useActivateNode();
  const [menuOpen, setMenuOpenState] = useState(false);
  const isRoom = node.type === 'room';
  const isFolder = node.type === 'folder';
  const isFile = node.type === 'file';
  const Icon = isRoom ? Vault : isFolder ? Folder : File;
  const typeLabel = isRoom ? 'Room' : isFolder ? 'Folder' : 'File';
  // A room's own content never really gets "modified" the way a file's does
  // (rename aside) — the rooms list shows when it was created rather than
  // its rename timestamp.
  const modified = formatModifiedDate(isRoom ? node.createdAt : node.updatedAt);
  const size = isFile && typeof node.size === 'number' ? formatFileSize(node.size) : null;

  const setMenuOpen = (open: boolean) => {
    setMenuOpenState(open);
    onMenuOpenChange?.(open);
  };

  const activate = () => activateNode(node);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Ignore key events bubbling up from a focused descendant (e.g. the
    // overflow menu button) — only the row itself being focused should
    // activate navigation on Enter/Space.
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  };

  return (
    <div
      data-active={menuOpen || undefined}
      className={cn(
        'flex items-start gap-3 px-4 py-3 md:items-center md:gap-4 md:py-0 md:min-h-12',
        ownsSurface &&
          cn(
            'border-l-2 border-l-transparent transition-colors',
            menuOpen ? 'border-l-primary bg-accent' : 'hover:bg-muted',
          ),
      )}
    >
      {/* Clickable name/navigation region — a sibling of NodeRowMenu below,
          never a parent of it, so menu and dialog clicks can't bubble into activate(). */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Open ${isRoom ? 'room' : isFolder ? 'folder' : 'file'} ${node.name}`}
        onClick={activate}
        onKeyDown={handleKeyDown}
        className={cn(
          'flex min-w-0 flex-1 flex-col cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex-row md:items-center md:gap-4',
        )}
      >
        <div className="flex min-w-0 items-center gap-3 md:w-auto md:flex-1">
          <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span className="truncate text-sm md:text-base" title={node.name}>
            {node.name}
          </span>
        </div>

        <div className="mt-0.5 truncate text-sm text-muted-foreground md:hidden">
          <span className="font-mono">{modified}</span>
          {size && <span className="font-mono"> · {size}</span>}
        </div>

        <div className="hidden shrink-0 text-sm text-muted-foreground md:block md:w-20 md:text-base">
          {typeLabel}
        </div>
        <div className="hidden shrink-0 truncate font-mono text-sm text-muted-foreground md:block md:w-36 md:text-base">
          {modified}
        </div>
        <div className="hidden shrink-0 text-right font-mono text-sm whitespace-nowrap text-muted-foreground md:block md:w-20 md:text-base">
          {size ?? '—'}
        </div>
      </div>

      <NodeRowMenu node={node} onMenuOpenChange={setMenuOpen} />
    </div>
  );
}
