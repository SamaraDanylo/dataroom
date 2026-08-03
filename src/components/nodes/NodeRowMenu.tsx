import { Download, Loader2, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DeleteNodeDialog } from '@/components/nodes/DeleteNodeDialog';
import { useDownloadNodeFile } from '@/components/nodes/file-actions';
import { RenameNodeDialog } from '@/components/nodes/RenameNodeDialog';
import type { NodeRecord } from '@/lib/types';

interface NodeRowMenuProps {
  node: NodeRecord;
  onMenuOpenChange?: (open: boolean) => void;
}

// Rendered as a sibling of the row's clickable name/navigation area (never
// nested inside it), so clicks inside this menu or its dialogs never bubble
// into the row's navigate handler even though Radix portals them elsewhere
// in the DOM.
export function NodeRowMenu({ node, onMenuOpenChange }: NodeRowMenuProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  // Mirrors isDownloading synchronously so the guard below doesn't depend on
  // a render having committed yet — state alone can still read stale inside
  // the same tick (e.g. two selects arriving before React re-renders).
  const isDownloadingRef = useRef(false);
  const downloadNodeFile = useDownloadNodeFile();

  // Guards against repeat activation: this state lives on the row (not the
  // menu, which Radix unmounts/remounts on every open), so a user who
  // reopens the menu and taps Download again while the first download is
  // still in flight sees it disabled rather than firing a second one.
  const handleDownload = async () => {
    if (isDownloadingRef.current) return;
    isDownloadingRef.current = true;
    setIsDownloading(true);
    try {
      await downloadNodeFile(node);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not download file');
    } finally {
      isDownloadingRef.current = false;
      setIsDownloading(false);
    }
  };

  return (
    <>
      <DropdownMenu onOpenChange={onMenuOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 shrink-0 md:size-9"
            aria-label={`Actions for ${node.name}`}
          >
            <MoreVertical className="size-4" strokeWidth={1.75} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {node.type === 'file' && (
            <DropdownMenuItem
              onSelect={() => void handleDownload()}
              disabled={isDownloading}
              aria-label={isDownloading ? `Downloading ${node.name}` : undefined}
            >
              {isDownloading ? (
                <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="size-4" strokeWidth={1.75} />
              )}
              Download
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              setRenameOpen(true);
            }}
          >
            <Pencil className="size-4" strokeWidth={1.75} />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={(event) => {
              event.preventDefault();
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="size-4" strokeWidth={1.75} />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RenameNodeDialog node={node} open={renameOpen} onOpenChange={setRenameOpen} />
      <DeleteNodeDialog node={node} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  );
}
