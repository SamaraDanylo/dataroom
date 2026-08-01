import Dexie, { type Table } from 'dexie';
import type { NodeRecord } from './types';

// Physical row shape: root-level nodes store a sentinel string in `parentId`
// (IndexedDB cannot index null), so on disk parentId is always a string.
// storage.ts owns the sentinel and translates to/from the public NodeRecord.
export type DbNodeRecord = Omit<NodeRecord, 'parentId'> & { parentId: string };

export interface BlobRecord {
  id: string;
  data: Blob;
}

// No [parentId+name] compound index: name uniqueness is case-insensitive,
// so candidates are compared in memory against the parentId index instead —
// an exact-match compound index cannot answer a case-insensitive lookup.
export class DataRoomDB extends Dexie {
  nodes!: Table<DbNodeRecord, string>;
  blobs!: Table<BlobRecord, string>;

  constructor() {
    super('dataroom');
    this.version(1).stores({
      nodes: 'id, parentId',
      blobs: 'id',
    });
  }
}

export const db = new DataRoomDB();
