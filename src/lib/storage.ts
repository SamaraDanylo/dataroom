import type { NodeRecord } from './types';

// Contract fixed in CLAUDE.md. Implemented in task 1; signatures never change.

class NotImplementedError extends Error {
  constructor(fn: string) {
    super(`storage.${fn} is not implemented yet`);
    this.name = 'NotImplementedError';
  }
}

export function createFolder(_parentId: string | null, _name: string): Promise<NodeRecord> {
  throw new NotImplementedError('createFolder');
}

export function uploadFile(_parentId: string | null, _file: File): Promise<NodeRecord> {
  throw new NotImplementedError('uploadFile');
}

export function renameNode(_id: string, _name: string): Promise<void> {
  throw new NotImplementedError('renameNode');
}

export function deleteNode(_id: string): Promise<void> {
  throw new NotImplementedError('deleteNode');
}

export function listChildren(_parentId: string | null): Promise<NodeRecord[]> {
  throw new NotImplementedError('listChildren');
}

export function getNode(_id: string): Promise<NodeRecord | undefined> {
  throw new NotImplementedError('getNode');
}

export function getPath(_id: string): Promise<NodeRecord[]> {
  throw new NotImplementedError('getPath');
}

export function getFileBlob(_blobId: string): Promise<Blob | undefined> {
  throw new NotImplementedError('getFileBlob');
}
