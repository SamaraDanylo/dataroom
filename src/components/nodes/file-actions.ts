import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queries';
import { getFileBlob } from '@/lib/storage';
import type { NodeRecord } from '@/lib/types';

// Every file row funnels the "open this file" intent through this hook, so
// the single navigation to the PDF viewer route lives here instead of being
// duplicated across every row. The originating folder travels along as a
// `from` search param so the viewer knows where to return to even while its
// own node query (and thus the file's real parentId) is still loading.
export function useOpenFile() {
  const navigate = useNavigate();
  return (node: NodeRecord) => {
    void navigate({
      to: '/file/$fileId',
      params: { fileId: node.id },
      search: node.parentId ? { from: node.parentId } : {},
    });
  };
}

// Shared "activate this node" logic (navigate into a room or folder, open a
// file in the viewer) so NodeRow's own clickable region and any extra click
// target layered on top of it in a specific listing (e.g. the search result
// locator line, or a row on the rooms list) resolve to the exact same action
// instead of two hand-kept copies drifting apart.
export function useActivateNode() {
  const navigate = useNavigate();
  const openFile = useOpenFile();
  return (node: NodeRecord) => {
    if (node.type === 'room') {
      void navigate({ to: '/room/$roomId', params: { roomId: node.id } });
    } else if (node.type === 'folder') {
      void navigate({ to: '/folder/$folderId', params: { folderId: node.id } });
    } else {
      openFile(node);
    }
  };
}

// Shared anchor-click mechanics for triggering a browser download from an
// object URL. Callers own the URL's create/revoke lifecycle themselves,
// since that differs by context (the viewer keeps one alive for the iframe;
// a one-off row download creates and revokes a short-lived one below).
export function triggerDownload(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

// One-shot download for a file row, routed through the query client under
// the same ['blob', blobId] key useFileBlob registers — so downloading a
// file that's already open in the viewer reuses its cached blob instead of
// re-reading IndexedDB, and UI code never talks to storage.ts directly.
// Revoking is delayed rather than immediate: the blob is already fully in
// memory by the time we get here, so there's no streaming state to race and
// no browser event that signals "download consumed". A short delay is the
// standard middle ground between never revoking (a real leak) and revoking
// synchronously (real breakage on a slow machine).
export function useDownloadNodeFile() {
  const queryClient = useQueryClient();
  return async (node: NodeRecord): Promise<void> => {
    if (!node.blobId) {
      throw new Error('This file has no data to download.');
    }
    const blobId = node.blobId;
    // React Query v5 treats a queryFn resolving to `undefined` as an error;
    // coerce a missing blob to `null` the same way useFileBlob does.
    const blob = await queryClient.fetchQuery({
      queryKey: queryKeys.blob(blobId),
      queryFn: async () => (await getFileBlob(blobId)) ?? null,
    });
    if (!blob) {
      throw new Error("This file's data could not be found.");
    }
    const url = URL.createObjectURL(blob);
    triggerDownload(url, node.name);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}
