import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Download, ExternalLink, FileWarning, Loader2, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

import { ErrorState } from '@/components/layout/ErrorState';
import { NotFoundState } from '@/components/layout/NotFoundState';
import { Button } from '@/components/ui/button';
import { triggerDownload } from '@/components/nodes/file-actions';
import { queryKeys, useFileBlob, useNode } from '@/lib/queries';
import { getNode } from '@/lib/storage';
import { cn } from '@/lib/utils';
import type { NodeRecord } from '@/lib/types';

interface FileViewerOverlayProps {
  fileId: string;
  // Id of the room or folder the file was opened from (the route's `from`
  // search param). Used as the close destination while the node query is
  // still resolving and the file's real parentId isn't known yet; null when
  // the route was reached without that context (e.g. a bare URL or a
  // refresh), in which case the rooms list is the best available fallback.
  fromFolderId: string | null;
}

// Route-driven overlay: open for as long as `/file/$fileId` is the matched
// route, closing means navigating back to the file's containing room or folder.
export function FileViewerOverlay({ fileId, fromFolderId }: FileViewerOverlayProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const nodeQuery = useNode(fileId);

  // A file can sit directly inside a room now, not only a folder, so
  // `parentId` here may be either kind of id. Its route depends on which:
  // `/room/$roomId` for a room, `/folder/$folderId` for a folder. The type
  // isn't known from the id alone, so it's looked up (through the query
  // cache — cheap and already warm in the common case of closing back to
  // the room/folder the file was just opened from) before navigating.
  const resolveCloseNavigation = async (parentId: string | null) => {
    if (!parentId) {
      return navigate({ to: '/' });
    }
    const parentNode = await queryClient.fetchQuery({
      queryKey: queryKeys.node(parentId),
      queryFn: async () => (await getNode(parentId)) ?? null,
    });
    return parentNode?.type === 'room'
      ? navigate({ to: '/room/$roomId', params: { roomId: parentId } })
      : navigate({ to: '/folder/$folderId', params: { folderId: parentId } });
  };

  const close = (parentId: string | null) => {
    const navigation = resolveCloseNavigation(parentId);
    // The route swap unmounts this overlay (and whatever was focused inside
    // it), so focus would otherwise fall back to <body>. Wait for the
    // navigation to actually settle before moving focus — doing it eagerly
    // (e.g. on the next animation frame) can race Radix's own focus trap,
    // which is still mounted at that point and yanks focus straight back
    // into the dialog it's about to lose.
    void navigation.then(() => {
      document.getElementById('main-content')?.focus();
    });
  };

  if (nodeQuery.isLoading) {
    return (
      <ViewerDialog title="Loading…" onOpenChange={(open) => !open && close(fromFolderId)}>
        <ViewerMessage icon={Loader2} spinning text="Loading file…" />
      </ViewerDialog>
    );
  }

  if (nodeQuery.isError) {
    return (
      <ViewerDialog
        title="Could not open this file"
        onOpenChange={(open) => !open && close(fromFolderId)}
      >
        <div className="flex h-full items-center justify-center p-6">
          <ErrorState
            title="Could not open this file"
            message={
              nodeQuery.error instanceof Error ? nodeQuery.error.message : 'Something went wrong.'
            }
            onRetry={() => void nodeQuery.refetch()}
            retrying={nodeQuery.isFetching}
          />
        </div>
      </ViewerDialog>
    );
  }

  const node = nodeQuery.data;
  if (!node || node.type !== 'file') {
    // A folder id opened as a file still has a real parent to return to;
    // an id that doesn't exist at all falls back to where the viewer was
    // opened from, or root if even that is unknown.
    const closeParentId = node ? node.parentId : fromFolderId;
    return (
      <ViewerDialog title="File not found" onOpenChange={(open) => !open && close(closeParentId)}>
        <div className="flex h-full items-center justify-center p-6">
          <NotFoundState
            title="File not found"
            description="This file does not exist, or it may have been deleted."
          />
        </div>
      </ViewerDialog>
    );
  }

  return <FileViewer node={node} onClose={() => close(node.parentId)} />;
}

function FileViewer({ node, onClose }: { node: NodeRecord; onClose: () => void }) {
  const blobQuery = useFileBlob(node.blobId);
  const objectUrl = useObjectUrl(blobQuery.data ?? null);
  const isDesktopViewer = useIsDesktopViewer();
  const [isDownloading, setIsDownloading] = useState(false);
  // Mirrors isDownloading synchronously: state updates only commit on the
  // next render, so two clicks arriving before that render (a fast repeat
  // tap, or a held Enter/Space key) would both still read the old `false`
  // from the closure. The ref is read-and-set in the same tick, so the
  // second activation is rejected regardless of render timing.
  const isDownloadingRef = useRef(false);

  // Guards against repeat activation of the (synchronous) download click:
  // disable and spin for a short, deliberate window so a second tap in the
  // gap before the browser's own download UI reacts is a no-op rather than a
  // second file, and re-enable unconditionally afterwards.
  const handleDownload = async (url: string) => {
    if (isDownloadingRef.current) return;
    isDownloadingRef.current = true;
    setIsDownloading(true);
    try {
      triggerDownload(url, node.name);
      await new Promise((resolve) => setTimeout(resolve, 600));
    } finally {
      isDownloadingRef.current = false;
      setIsDownloading(false);
    }
  };

  const headerActions = objectUrl ? (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="size-10 md:size-9"
        onClick={() => void handleDownload(objectUrl)}
        disabled={isDownloading}
        aria-label={`Download ${node.name}`}
      >
        {isDownloading ? (
          <Loader2 className="size-5 animate-spin" strokeWidth={1.75} />
        ) : (
          <Download className="size-5" strokeWidth={1.75} />
        )}
      </Button>
      <Button variant="ghost" size="icon" className="size-10 md:size-9" asChild>
        <a
          href={objectUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${node.name} in a new tab`}
        >
          <ExternalLink className="size-5" strokeWidth={1.75} />
        </a>
      </Button>
    </>
  ) : null;

  return (
    <ViewerDialog
      title={node.name}
      headerActions={headerActions}
      onOpenChange={(open) => !open && onClose()}
    >
      {!node.blobId && (
        <ViewerMessage icon={FileWarning} text="This file has no data to display." />
      )}
      {node.blobId && blobQuery.isLoading && (
        <ViewerMessage icon={Loader2} spinning text="Loading file…" />
      )}
      {node.blobId && blobQuery.isError && (
        <div className="flex h-full items-center justify-center p-6">
          <ErrorState
            title="Could not load file"
            message={
              blobQuery.error instanceof Error ? blobQuery.error.message : 'Something went wrong.'
            }
            onRetry={() => void blobQuery.refetch()}
            retrying={blobQuery.isFetching}
          />
        </div>
      )}
      {node.blobId && !blobQuery.isLoading && !blobQuery.isError && blobQuery.data === null && (
        <ViewerMessage
          icon={FileWarning}
          text="This file's data could not be found. It may have been corrupted or removed."
        />
      )}
      {objectUrl && isDesktopViewer && (
        <iframe src={objectUrl} title={node.name} className="h-full w-full border-0" />
      )}
      {objectUrl && !isDesktopViewer && (
        <MobilePreviewUnavailable
          name={node.name}
          objectUrl={objectUrl}
          isDownloading={isDownloading}
          onDownload={() => void handleDownload(objectUrl)}
        />
      )}
    </ViewerDialog>
  );
}

// Chrome for Android cannot fill an iframe pointed at a blob URL: it falls
// back to its own placeholder, a dead "Open" button showing the blob UUID
// instead of the filename. That reads as our broken control, so below the
// desktop breakpoint the iframe must not exist in the DOM at all rather than
// be attempted and hidden — a CSS-hidden iframe still loads its src.
function MobilePreviewUnavailable({
  name,
  objectUrl,
  isDownloading,
  onDownload,
}: {
  name: string;
  objectUrl: string;
  isDownloading: boolean;
  onDownload: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <FileWarning className="size-10 text-muted-foreground md:size-12" strokeWidth={1.75} />
      <div className="space-y-1">
        <h2 className="text-lg font-medium md:text-xl">Preview not available on this device</h2>
        <p className="wrap-anywhere max-w-xs text-sm text-muted-foreground md:text-base" title={name}>
          {name}
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Button variant="outline" className="h-10" onClick={onDownload} disabled={isDownloading}>
          {isDownloading ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <Download className="size-4" strokeWidth={1.75} />
          )}
          Download
        </Button>
        <Button variant="outline" className="h-10" asChild>
          <a href={objectUrl} target="_blank" rel="noreferrer">
            <ExternalLink className="size-4" strokeWidth={1.75} />
            Open in new tab
          </a>
        </Button>
      </div>
    </div>
  );
}

// Mirrors Tailwind's `md:` breakpoint (768px), which every other responsive
// class in this file already keys off. A JS-driven check is required here
// (not a CSS hidden class) because the iframe itself must not be created
// below this width — see MobilePreviewUnavailable above.
const DESKTOP_VIEWER_QUERY = '(min-width: 768px)';

function useIsDesktopViewer(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mql = window.matchMedia(DESKTOP_VIEWER_QUERY);
      mql.addEventListener('change', onStoreChange);
      return () => mql.removeEventListener('change', onStoreChange);
    },
    () => window.matchMedia(DESKTOP_VIEWER_QUERY).matches,
    () => false,
  );
}

function ViewerDialog({
  title,
  headerActions,
  onOpenChange,
  children,
}: {
  title: string;
  headerActions?: ReactNode;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed inset-0 z-50 flex flex-col bg-card outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 md:inset-6 md:rounded-xl md:border md:border-border md:shadow-lg lg:inset-10">
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 md:h-16 md:px-6">
            <DialogPrimitive.Title
              className="min-w-0 flex-1 truncate text-sm font-medium md:text-base"
              title={title}
            >
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              PDF file viewer
            </DialogPrimitive.Description>
            <div className="flex shrink-0 items-center gap-1">
              {headerActions}
              <Button
                variant="ghost"
                size="icon"
                className="size-10 md:size-9"
                onClick={() => onOpenChange(false)}
                aria-label="Close viewer"
              >
                <X className="size-5" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
          <div className="min-h-0 flex-1">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function ViewerMessage({
  icon: Icon,
  text,
  spinning,
}: {
  icon: LucideIcon;
  text: string;
  spinning?: boolean;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <Icon
        className={cn('size-10 text-muted-foreground md:size-12', spinning && 'animate-spin')}
        strokeWidth={1.75}
      />
      <p className="text-sm text-muted-foreground md:text-base">{text}</p>
    </div>
  );
}

// Creates an object URL for the blob and revokes it whenever the blob
// changes or this unmounts — an un-revoked URL keeps the blob alive in
// memory for the rest of the document's lifetime. Create and revoke must
// happen in the same effect so they stay paired under StrictMode's
// double-invoke (a useMemo factory can run twice, orphaning the first URL
// since only the second one would ever be tracked for cleanup).
function useObjectUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- object-URL lifecycle: must be paired with the create below for StrictMode-safe cleanup, not a derived-state antipattern.
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);

  return url;
}
