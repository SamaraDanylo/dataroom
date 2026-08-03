export interface NodeRecord {
  id: string; // nanoid
  parentId: string | null; // null = top level, which only rooms may occupy
  type: 'room' | 'folder' | 'file';
  name: string;
  size?: number; // files only, bytes
  blobId?: string; // files only, key into blobs table
  createdAt: number;
  updatedAt: number;
}
