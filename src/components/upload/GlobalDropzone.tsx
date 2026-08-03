import { useLocation, useParams } from '@tanstack/react-router';
import { UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useUploadFiles } from '@/components/upload/useUploadFiles';

// Whole-window drag-and-drop for the currently open folder. Mounted once at
// the app shell so it works no matter where on the page the drop lands.
export function GlobalDropzone() {
  const params = useParams({ strict: false }) as { folderId?: string; roomId?: string };
  const parentId = params.folderId ?? params.roomId ?? null;
  // useUploadFiles requires a real parent (only a room or folder can hold a
  // file); the placeholder string is never exercised because the guards
  // below keep the dropzone fully inert whenever parentId is null.
  const { uploadFiles } = useUploadFiles(parentId ?? '');

  // The file viewer and the rooms list have no room or folder to target:
  // neither `folderId` nor `roomId` is part of those routes, so falling back
  // would silently upload somewhere the user never chose, or fail outright
  // against the fixed contract (a file can no longer sit at the top level).
  // Disable the dropzone outright instead of guessing a destination.
  const location = useLocation();
  const isViewerRoute = location.pathname.startsWith('/file/');
  const hasTarget = parentId !== null;
  const isDisabled = isViewerRoute || !hasTarget;

  const [isDragActive, setIsDragActive] = useState(false);
  // The browser fires dragenter/dragleave on every child element the pointer
  // crosses, not just when the drag enters/leaves the window, so a single
  // dragleave handler flickers the overlay. Track nesting depth instead.
  const dragDepthRef = useRef(0);

  useEffect(() => {
    // No listeners attached at all while the viewer is open, or while there
    // is no room/folder to upload into (the rooms list) — the render below
    // also gates on `isDisabled` directly, so a drag that was somehow
    // already active when the route changed is hidden immediately rather
    // than waiting on a setState here.
    if (isDisabled) {
      dragDepthRef.current = 0;
      return;
    }

    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes('Files');

    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsDragActive(true);
    };

    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      // Required so the browser allows a drop here at all.
      event.preventDefault();
    };

    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      // relatedTarget is null once the pointer leaves the browser window
      // entirely (as opposed to moving between child elements), which is
      // the only reliable signal for that case if the depth count ever
      // drifts — e.g. the drag ending outside the window without a final
      // matching dragleave.
      if (dragDepthRef.current === 0 || event.relatedTarget === null) {
        dragDepthRef.current = 0;
        setIsDragActive(false);
      }
    };

    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragActive(false);
      if (event.dataTransfer?.files.length) {
        uploadFiles(event.dataTransfer.files);
      }
    };

    const onWindowBlur = () => {
      // A drag that ends outside the window (e.g. dropped on another
      // application) never reaches us as a `drop`, so treat losing window
      // focus as a safety-net reset too.
      dragDepthRef.current = 0;
      setIsDragActive(false);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [uploadFiles, isDisabled]);

  if (!isDragActive || isDisabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-primary bg-card px-8 py-10 text-center shadow-lg">
        <UploadCloud className="size-10 text-primary md:size-12" strokeWidth={1.75} />
        <div className="space-y-1">
          <p className="text-lg font-medium md:text-xl">Drop PDF files to upload</p>
          <p className="text-sm text-muted-foreground md:text-base">Up to 50 MB per file</p>
        </div>
      </div>
    </div>
  );
}
