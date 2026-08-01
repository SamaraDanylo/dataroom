import { FolderPlus } from 'lucide-react';

import { CreateFolderDialog } from '@/components/nodes/CreateFolderDialog';
import { UploadButton } from '@/components/upload/UploadButton';
import { Button } from '@/components/ui/button';

interface FolderToolbarProps {
  parentId: string | null;
}

export function FolderToolbar({ parentId }: FolderToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <CreateFolderDialog
        parentId={parentId}
        trigger={
          <Button className="h-10 shrink-0 md:h-9 md:text-base">
            <FolderPlus className="size-5" strokeWidth={1.75} />
            New folder
          </Button>
        }
      />
      <UploadButton parentId={parentId} />
    </div>
  );
}
