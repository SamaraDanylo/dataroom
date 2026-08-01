import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRenameNode } from '@/lib/queries';
import type { NodeRecord } from '@/lib/types';

interface RenameNodeDialogProps {
  node: NodeRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RenameNodeDialog({ node, open, onOpenChange }: RenameNodeDialogProps) {
  const [name, setName] = useState(node.name);
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  const inputRef = useRef<HTMLInputElement>(null);
  const renameNode = useRenameNode();

  // The dialog stays mounted between opens (controlled by the row's overflow
  // menu), so the field must be reseeded from the node's current name each
  // time it opens rather than only on first mount. Adjusted directly during
  // render (React's documented pattern for this) rather than in an effect,
  // so the reset is visible in the very first render after opening.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(node.name);
      setError(null);
    }
  }

  const close = () => onOpenChange(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    renameNode.mutate(
      { id: node.id, name, parentId: node.parentId },
      {
        onSuccess: () => {
          toast.success(`Renamed to "${name.trim()}"`);
          close();
        },
        onError: (mutationError) => {
          const message =
            mutationError instanceof Error ? mutationError.message : 'Could not rename';
          setError(message);
          toast.error(message);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.select();
        }}
      >
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Rename {node.type}</DialogTitle>
            <DialogDescription>Choose a new name for "{node.name}".</DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-2">
            <Label htmlFor="rename-node-name">Name</Label>
            <Input
              id="rename-node-name"
              ref={inputRef}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'rename-node-name-error' : undefined}
              autoComplete="off"
            />
            {error && (
              <p id="rename-node-name-error" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              className="h-10 md:h-9"
              onClick={close}
              disabled={renameNode.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" className="h-10 md:h-9" disabled={renameNode.isPending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
