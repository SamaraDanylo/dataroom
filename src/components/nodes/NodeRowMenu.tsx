import { Download, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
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
  const downloadNodeFile = useDownloadNodeFile();

  const handleDownload = async () => {
    try {
      await downloadNodeFile(node);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not download file');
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
            <DropdownMenuItem onSelect={() => void handleDownload()}>
              <Download className="size-4" strokeWidth={1.75} />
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
