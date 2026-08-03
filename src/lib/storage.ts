import { nanoid } from 'nanoid';
import { db, type DbNodeRecord } from './db';
import type { NodeRecord } from './types';

// Contract fixed in CLAUDE.md; changes only there, then here, by human decision.

export class InvalidNameError extends Error {
  constructor(message = 'Name cannot be empty') {
    super(message);
    this.name = 'InvalidNameError';
  }
}

export class DuplicateNameError extends Error {
  constructor(name: string) {
    super(`"${name}" already exists in this folder`);
    this.name = 'DuplicateNameError';
  }
}

export class NodeNotFoundError extends Error {
  constructor(id: string) {
    super(`Node "${id}" not found`);
    this.name = 'NodeNotFoundError';
  }
}

// Enforces the two room invariants: only a room may sit at the top level
// (createFolder/uploadFile reject a null parent), and rooms never nest
// (createRoom takes no parentId at all, so this error never fires there).
export class InvalidParentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidParentError';
  }
}

// IndexedDB cannot index `null` values (they are simply excluded from the
// index), so root-level nodes are stored with this sentinel in the
// `parentId` field and translated back to `null` at every read boundary.
// Callers of storage.ts never see the sentinel.
const ROOT_KEY = '__root__';

function toDbParentId(parentId: string | null): string {
  return parentId ?? ROOT_KEY;
}

function fromDbNode(node: DbNodeRecord): NodeRecord {
  return node.parentId === ROOT_KEY ? { ...node, parentId: null } : node;
}

function assertValidName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new InvalidNameError();
  }
  return trimmed;
}

async function getSiblings(parentId: string | null): Promise<DbNodeRecord[]> {
  return db.nodes.where('parentId').equals(toDbParentId(parentId)).toArray();
}

async function findByParentAndName(
  parentId: string | null,
  name: string,
): Promise<DbNodeRecord | undefined> {
  const lowerName = name.toLowerCase();
  const siblings = await getSiblings(parentId);
  return siblings.find((n) => n.name.toLowerCase() === lowerName);
}

export async function createRoom(name: string): Promise<NodeRecord> {
  const validName = assertValidName(name);
  const existing = await findByParentAndName(null, validName);
  if (existing) {
    throw new DuplicateNameError(validName);
  }
  const now = Date.now();
  const node: NodeRecord = {
    id: nanoid(),
    parentId: null,
    type: 'room',
    name: validName,
    createdAt: now,
    updatedAt: now,
  };
  await db.nodes.add({ ...node, parentId: toDbParentId(null) });
  return node;
}

export async function createFolder(parentId: string, name: string): Promise<NodeRecord> {
  if (!parentId) {
    throw new InvalidParentError('A folder must be created inside a room, not at the top level');
  }
  const validName = assertValidName(name);
  const existing = await findByParentAndName(parentId, validName);
  if (existing) {
    throw new DuplicateNameError(validName);
  }
  const now = Date.now();
  const node: NodeRecord = {
    id: nanoid(),
    parentId,
    type: 'folder',
    name: validName,
    createdAt: now,
    updatedAt: now,
  };
  await db.nodes.add({ ...node, parentId: toDbParentId(parentId) });
  return node;
}

// Auto-suffixes " (1)", " (2)", ... when a sibling already has the same
// name (case-insensitive), so uploads never silently overwrite or collide.
async function resolveUploadName(parentId: string | null, name: string): Promise<string> {
  const siblings = await getSiblings(parentId);
  const taken = new Set(siblings.map((n) => n.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) {
    return name;
  }

  const dotIndex = name.lastIndexOf('.');
  const hasExt = dotIndex > 0;
  const base = hasExt ? name.slice(0, dotIndex) : name;
  const ext = hasExt ? name.slice(dotIndex) : '';

  let counter = 1;
  let candidate = `${base} (${counter})${ext}`;
  while (taken.has(candidate.toLowerCase())) {
    counter += 1;
    candidate = `${base} (${counter})${ext}`;
  }
  return candidate;
}

export async function uploadFile(parentId: string, file: File): Promise<NodeRecord> {
  if (!parentId) {
    throw new InvalidParentError('A file must be uploaded inside a room, not at the top level');
  }
  const name = await resolveUploadName(parentId, file.name);
  const now = Date.now();
  const blobId = nanoid();
  const node: NodeRecord = {
    id: nanoid(),
    parentId,
    type: 'file',
    name,
    size: file.size,
    blobId,
    createdAt: now,
    updatedAt: now,
  };
  await db.transaction('rw', db.nodes, db.blobs, async () => {
    await db.blobs.add({ id: blobId, data: file });
    await db.nodes.add({ ...node, parentId: toDbParentId(parentId) });
  });
  return node;
}

export async function renameNode(id: string, name: string): Promise<void> {
  const validName = assertValidName(name);
  const raw = await db.nodes.get(id);
  if (!raw) {
    throw new NodeNotFoundError(id);
  }
  const node = fromDbNode(raw);
  const existing = await findByParentAndName(node.parentId, validName);
  if (existing && existing.id !== id) {
    throw new DuplicateNameError(validName);
  }
  await db.nodes.update(id, { name: validName, updatedAt: Date.now() });
}

// Cascades to every descendant (collected breadth-first) and their blobs
// inside a single transaction, so a delete never leaves orphan nodes or
// blobs behind even if it fails partway through.
export async function deleteNode(id: string): Promise<void> {
  await db.transaction('rw', db.nodes, db.blobs, async () => {
    const node = await db.nodes.get(id);
    if (!node) {
      throw new NodeNotFoundError(id);
    }

    const idsToDelete: string[] = [node.id];
    const blobIdsToDelete: string[] = [];
    if (node.blobId) blobIdsToDelete.push(node.blobId);

    let frontier = [node.id];
    while (frontier.length > 0) {
      const children = await db.nodes.where('parentId').anyOf(frontier).toArray();
      if (children.length === 0) break;
      for (const child of children) {
        idsToDelete.push(child.id);
        if (child.blobId) blobIdsToDelete.push(child.blobId);
      }
      frontier = children.map((c) => c.id);
    }

    await db.nodes.bulkDelete(idsToDelete);
    await db.blobs.bulkDelete(blobIdsToDelete);
  });
}

export async function listChildren(parentId: string | null): Promise<NodeRecord[]> {
  const children = await getSiblings(parentId);
  return children.map(fromDbNode);
}

export async function getNode(id: string): Promise<NodeRecord | undefined> {
  const raw = await db.nodes.get(id);
  return raw ? fromDbNode(raw) : undefined;
}

export async function getPath(id: string): Promise<NodeRecord[]> {
  const path: NodeRecord[] = [];
  let currentId: string | null = id;
  while (currentId) {
    const raw: DbNodeRecord | undefined = await db.nodes.get(currentId);
    if (!raw) break;
    const node = fromDbNode(raw);
    path.unshift(node);
    currentId = node.parentId;
  }
  return path;
}

export async function getFileBlob(blobId: string): Promise<Blob | undefined> {
  const record = await db.blobs.get(blobId);
  return record?.data;
}

// A blank or whitespace-only query returns no results rather than every node
// in the room — the UI never renders a full table scan by accident. This is
// an in-memory scan over the whole `nodes` table (no index backs it), so
// every row must go through `fromDbNode` here: skipping that would leak the
// `__root__` sentinel into a result's `parentId`, since a full-table scan
// does not pass through `listChildren`'s translation.
//
// Subtree membership (is this node inside roomId?) is computed with one
// parentId -> children map built from the same full-table scan, then a
// breadth-first walk from the room over that map. Each node is visited once,
// so this is O(n) total. Walking each node's own ancestor chain instead
// (repeated `getPath`-style lookups) would cost O(depth) per node and
// degrade toward O(n^2) on a deep, wide tree.
export async function searchNodes(query: string, roomId: string): Promise<NodeRecord[]> {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }
  const all = await db.nodes.toArray();

  const childrenByParent = new Map<string, DbNodeRecord[]>();
  for (const node of all) {
    const siblings = childrenByParent.get(node.parentId);
    if (siblings) {
      siblings.push(node);
    } else {
      childrenByParent.set(node.parentId, [node]);
    }
  }

  // Starts from the room's own children, so the room node itself is never
  // added to the set and can never appear in the results.
  const subtreeIds = new Set<string>();
  let frontier = childrenByParent.get(roomId) ?? [];
  while (frontier.length > 0) {
    const next: DbNodeRecord[] = [];
    for (const node of frontier) {
      subtreeIds.add(node.id);
      const children = childrenByParent.get(node.id);
      if (children) next.push(...children);
    }
    frontier = next;
  }

  return all
    .filter((node) => subtreeIds.has(node.id) && node.name.toLowerCase().includes(needle))
    .map(fromDbNode);
}
