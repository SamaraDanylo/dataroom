import { useNavigate } from '@tanstack/react-router';
import { File, Folder } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

import { useOpenFile } from '@/components/nodes/file-actions';
import { formatFileSize, formatModifiedDate } from '@/components/nodes/format';
import { NodeRowMenu } from '@/components/nodes/NodeRowMenu';
import { cn } from '@/lib/utils';
import type { NodeRecord } from '@/lib/types';

interface NodeRowProps {
  node: NodeRecord;
}

export function NodeRow({ node }: NodeRowProps) {
  const navigate = useNavigate();
  const openFile = useOpenFile();
  const [menuOpen, setMenuOpen] = useState(false);
  const isFolder = node.type === 'folder';
  const Icon = isFolder ? Folder : File;
  const modified = formatModifiedDate(node.updatedAt);
  const size = !isFolder && typeof node.size === 'number' ? formatFileSize(node.size) : null;

  const activate = () => {
    if (isFolder) {
      void navigate({ to: '/folder/$folderId', params: { folderId: node.id } });
    } else {
      openFile(node);
    }
  };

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
        'flex items-start gap-3 border-l-2 border-l-transparent px-4 py-3 transition-colors md:items-center md:gap-4 md:py-0 md:min-h-12',
        menuOpen ? 'border-l-primary bg-accent' : 'hover:bg-muted',
      )}
    >
      {/* Clickable name/navigation region — a sibling of NodeRowMenu below,
          never a parent of it, so menu and dialog clicks can't bubble into activate(). */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Open ${isFolder ? 'folder' : 'file'} ${node.name}`}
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
          {isFolder ? 'Folder' : 'File'}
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
