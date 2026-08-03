import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useDeleteNode } from '@/lib/queries';
import type { NodeRecord } from '@/lib/types';

interface DeleteNodeDialogProps {
  node: NodeRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteNodeDialog({ node, open, onOpenChange }: DeleteNodeDialogProps) {
  const deleteNode = useDeleteNode();

  const handleConfirm = (event: React.MouseEvent) => {
    event.preventDefault();
    deleteNode.mutate(
      { id: node.id, parentId: node.parentId },
      {
        onSuccess: () => {
          toast.success(`"${node.name}" deleted`);
          onOpenChange(false);
        },
        onError: (mutationError) => {
          toast.error(mutationError instanceof Error ? mutationError.message : 'Could not delete');
        },
      },
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{node.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            {node.type === 'room'
              ? 'This permanently deletes this room and everything inside it, including all folders and files. This cannot be undone.'
              : node.type === 'folder'
                ? 'This permanently deletes this folder and everything inside it, including nested folders and files. This cannot be undone.'
                : 'This permanently deletes this file. This cannot be undone.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" disabled={deleteNode.isPending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="lg"
            onClick={handleConfirm}
            disabled={deleteNode.isPending}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
