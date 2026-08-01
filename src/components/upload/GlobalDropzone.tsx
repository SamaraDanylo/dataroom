import { useLocation, useParams } from '@tanstack/react-router';
import { UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useUploadFiles } from '@/components/upload/useUploadFiles';

// Whole-window drag-and-drop for the currently open folder. Mounted once at
// the app shell so it works no matter where on the page the drop lands.
export function GlobalDropzone() {
  const params = useParams({ strict: false }) as { folderId?: string };
  const parentId = params.folderId ?? null;
  const { uploadFiles } = useUploadFiles(parentId);

  // The file viewer has no folder to target: `folderId` isn't part of that
  // route, so falling back to it would silently upload to the data room
  // root with no indication of where the file went. Disable the dropzone
  // outright instead of guessing a destination the user never chose.
  const location = useLocation();
  const isViewerRoute = location.pathname.startsWith('/file/');

  const [isDragActive, setIsDragActive] = useState(false);
  // The browser fires dragenter/dragleave on every child element the pointer
  // crosses, not just when the drag enters/leaves the window, so a single
  // dragleave handler flickers the overlay. Track nesting depth instead.
  const dragDepthRef = useRef(0);

  useEffect(() => {
    // No listeners attached at all while the viewer is open — the render
    // below also gates on `isViewerRoute` directly, so a drag that was
    // somehow already active when the route changed is hidden immediately
    // rather than waiting on a setState here.
    if (isViewerRoute) {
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
  }, [uploadFiles, isViewerRoute]);

  if (!isDragActive || isViewerRoute) return null;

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
