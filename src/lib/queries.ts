import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  createFolder,
  createRoom,
  deleteNode,
  getFileBlob,
  getNode,
  getPath,
  listChildren,
  renameNode,
  searchNodes,
  uploadFile,
} from './storage';

// Query keys are centralized so invalidation targets stay in sync with the keys queries register under.
export const queryKeys = {
  children: (parentId: string | null) => ['children', parentId] as const,
  node: (id: string) => ['node', id] as const,
  path: (id: string) => ['path', id] as const,
  blob: (blobId: string) => ['blob', blobId] as const,
  search: (roomId: string, query: string) => ['search', roomId, query] as const,
};

// Every mutation invalidates this too, so search results (a whole-data-room
// scan) don't go stale after a create/rename/delete while a query is active.
const searchQueryKeyPrefix = ['search'] as const;

export function useChildren(parentId: string | null) {
  return useQuery({
    queryKey: queryKeys.children(parentId),
    queryFn: () => listChildren(parentId),
  });
}

// React Query treats a queryFn resolving to `undefined` as an error ("no
// data"), but the storage contract legitimately returns `undefined` for a
// missing node/blob. Coerce to `null` here so a missing record is a normal,
// successful "not found" result instead of a query error.
export function useNode(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.node(id ?? ''),
    queryFn: async () => (await getNode(id!)) ?? null,
    enabled: id !== undefined,
  });
}

export function usePath(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.path(id ?? ''),
    queryFn: () => getPath(id!),
    enabled: id !== undefined,
  });
}

export function useFileBlob(blobId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.blob(blobId ?? ''),
    queryFn: async () => (await getFileBlob(blobId!)) ?? null,
    enabled: blobId !== undefined,
  });
}

export function useCreateRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createRoom(name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(null) });
      void queryClient.invalidateQueries({ queryKey: searchQueryKeyPrefix });
    },
  });
}

export function useCreateFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, name }: { parentId: string; name: string }) =>
      createFolder(parentId, name),
    onSuccess: (_node, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
      void queryClient.invalidateQueries({ queryKey: searchQueryKeyPrefix });
    },
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, file }: { parentId: string; file: File }) =>
      uploadFile(parentId, file),
    onSuccess: (_node, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
      void queryClient.invalidateQueries({ queryKey: searchQueryKeyPrefix });
    },
  });
}

export function useRenameNode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string; parentId: string | null }) =>
      renameNode(id, name),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.node(variables.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
      void queryClient.invalidateQueries({ queryKey: searchQueryKeyPrefix });
    },
  });
}

export function useDeleteNode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; parentId: string | null }) => deleteNode(variables.id),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
      void queryClient.invalidateQueries({ queryKey: searchQueryKeyPrefix });
    },
  });
}

// Disabled for a blank/whitespace query, matching searchNodes' own contract
// so an empty search never issues a full-table-scan request.
export function useSearchNodes(query: string, roomId: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: queryKeys.search(roomId, trimmed),
    queryFn: () => searchNodes(trimmed, roomId),
    enabled: trimmed.length > 0,
  });
}

// Below ~100ms a loading indicator reads as a glitch rather than a signal;
// above ~150ms the wait starts to read as slow. This sits at the low end of
// that range: a query against IndexedDB normally settles well inside it, so
// the skeleton never mounts and there is nothing to flash. A query that is
// still pending past the delay shows the skeleton exactly as before, so a
// genuinely slow load is never hidden.
const LOADING_DISPLAY_DELAY_MS = 150;

export function useDelayedLoading(isLoading: boolean, delayMs = LOADING_DISPLAY_DELAY_MS): boolean {
  const [showLoading, setShowLoading] = useState(false);
  // Tracks the previous isLoading so a transition back to "not loading" can
  // reset showLoading synchronously during render (React's documented
  // pattern for adjusting state on a prop change), rather than as a
  // setState call inside the effect body below.
  const [prevIsLoading, setPrevIsLoading] = useState(isLoading);

  if (isLoading !== prevIsLoading) {
    setPrevIsLoading(isLoading);
    if (!isLoading) {
      setShowLoading(false);
    }
  }

  useEffect(() => {
    if (!isLoading) return;
    const timeoutId = setTimeout(() => setShowLoading(true), delayMs);
    return () => clearTimeout(timeoutId);
  }, [isLoading, delayMs]);

  return showLoading;
}
