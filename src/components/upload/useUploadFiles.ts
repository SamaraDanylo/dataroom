import { useCallback, useState } from 'react';
import { toast } from 'sonner';

import { validatePdfFile } from '@/components/upload/validate';
import { useUploadFile } from '@/lib/queries';

// Shared by the toolbar Upload button and the window-level drop overlay so
// validation, progress and error reporting behave identically no matter how
// the files arrived.
export function useUploadFiles(parentId: string | null) {
  const uploadFile = useUploadFile();
  const [pendingCount, setPendingCount] = useState(0);

  const uploadOne = useCallback(
    async (file: File) => {
      const problem = await validatePdfFile(file);
      if (problem) {
        toast.error(problem);
        return;
      }

      const toastId = toast.loading(`Uploading "${file.name}"…`);
      setPendingCount((count) => count + 1);
      try {
        const node = await uploadFile.mutateAsync({ parentId, file });
        // Storage auto-suffixes on a name collision; surface the final name
        // so the rename is never silent.
        toast.success(
          node.name === file.name ? `"${node.name}" uploaded` : `Uploaded as "${node.name}"`,
          { id: toastId },
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Could not upload "${file.name}"`, {
          id: toastId,
        });
      } finally {
        setPendingCount((count) => count - 1);
      }
    },
    [parentId, uploadFile],
  );

  const uploadFiles = useCallback(
    (files: FileList | File[]) => {
      // Each file gets its own toast lifecycle, so one rejection never
      // blocks or hides the others succeeding.
      Array.from(files).forEach((file) => void uploadOne(file));
    },
    [uploadOne],
  );

  return { uploadFiles, isUploading: pendingCount > 0 };
}
