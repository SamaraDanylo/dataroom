import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createFolder,
  deleteNode,
  getFileBlob,
  getNode,
  getPath,
  listChildren,
  renameNode,
  uploadFile,
} from './storage';

// Query keys are centralized so invalidation targets stay in sync with the keys queries register under.
export const queryKeys = {
  children: (parentId: string | null) => ['children', parentId] as const,
  node: (id: string) => ['node', id] as const,
  path: (id: string) => ['path', id] as const,
  blob: (blobId: string) => ['blob', blobId] as const,
};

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

export function useCreateFolder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, name }: { parentId: string | null; name: string }) =>
      createFolder(parentId, name),
    onSuccess: (_node, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
    },
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ parentId, file }: { parentId: string | null; file: File }) =>
      uploadFile(parentId, file),
    onSuccess: (_node, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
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
    },
  });
}

export function useDeleteNode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; parentId: string | null }) => deleteNode(variables.id),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.children(variables.parentId) });
    },
  });
}
