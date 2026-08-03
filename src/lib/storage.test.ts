// jsdom's structuredClone polyfill cannot clone Blob/File (jsdom issue
// #3363), which fake-indexeddb relies on internally when persisting
// records — stored blobs would come back empty under the default jsdom
// environment. This suite needs no DOM, so it runs under plain Node instead,
// where the native structuredClone handles Blob/File correctly.
// @vitest-environment node
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import {
  createFolder,
  createRoom,
  deleteNode,
  DuplicateNameError,
  getFileBlob,
  getNode,
  getPath,
  InvalidNameError,
  InvalidParentError,
  NodeNotFoundError,
  renameNode,
  uploadFile,
  listChildren,
  searchNodes,
} from './storage';

function makePdfFile(name: string, content = 'pdf-bytes'): File {
  return new File([content], name, { type: 'application/pdf' });
}

beforeEach(async () => {
  await db.nodes.clear();
  await db.blobs.clear();
});

describe('createRoom', () => {
  it('creates a room at the top level', async () => {
    const room = await createRoom('Project Falcon');
    expect(room.type).toBe('room');
    expect(room.parentId).toBeNull();
    expect(room.name).toBe('Project Falcon');
    const stored = await getNode(room.id);
    expect(stored).toEqual(room);
  });

  it('rejects empty and whitespace-only names', async () => {
    await expect(createRoom('')).rejects.toBeInstanceOf(InvalidNameError);
    await expect(createRoom('   ')).rejects.toBeInstanceOf(InvalidNameError);
  });

  it('rejects a duplicate room name, case-insensitively', async () => {
    await createRoom('Diligence');
    await expect(createRoom('diligence')).rejects.toBeInstanceOf(DuplicateNameError);
  });

  it('always creates at the top level: there is no parentId argument to nest one under another', async () => {
    const first = await createRoom('First');
    const second = await createRoom('Second');
    expect(first.parentId).toBeNull();
    expect(second.parentId).toBeNull();
  });
});

describe('createFolder', () => {
  it('rejects a null parent: only a room may sit at the top level', async () => {
    await expect(createFolder(null as unknown as string, 'Contracts')).rejects.toBeInstanceOf(
      InvalidParentError,
    );
  });

  it('creates a folder inside a room', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Contracts');
    expect(folder.type).toBe('folder');
    expect(folder.parentId).toBe(room.id);
    expect(folder.name).toBe('Contracts');
    const stored = await getNode(folder.id);
    expect(stored).toEqual(folder);
  });

  it('rejects empty and whitespace-only names', async () => {
    const room = await createRoom('Project Falcon');
    await expect(createFolder(room.id, '')).rejects.toBeInstanceOf(InvalidNameError);
    await expect(createFolder(room.id, '   ')).rejects.toBeInstanceOf(InvalidNameError);
  });

  it('rejects a duplicate name within the same parent, case-insensitively', async () => {
    const room = await createRoom('Project Falcon');
    await createFolder(room.id, 'Diligence');
    await expect(createFolder(room.id, 'diligence')).rejects.toBeInstanceOf(DuplicateNameError);
  });

  it('allows the same name across different parents', async () => {
    const room = await createRoom('Project Falcon');
    const a = await createFolder(room.id, 'Parent A');
    const b = await createFolder(room.id, 'Parent B');
    const childA = await createFolder(a.id, 'Reports');
    const childB = await createFolder(b.id, 'Reports');
    expect(childA.name).toBe('Reports');
    expect(childB.name).toBe('Reports');
  });

  it('allows the same folder name in different rooms', async () => {
    const roomA = await createRoom('Room A');
    const roomB = await createRoom('Room B');
    const folderA = await createFolder(roomA.id, 'Financials');
    const folderB = await createFolder(roomB.id, 'Financials');
    expect(folderA.name).toBe('Financials');
    expect(folderB.name).toBe('Financials');
  });
});

describe('uploadFile', () => {
  it('rejects a null parent: only a room may sit at the top level', async () => {
    await expect(
      uploadFile(null as unknown as string, makePdfFile('memo.pdf')),
    ).rejects.toBeInstanceOf(InvalidParentError);
  });

  it('stores a file node and its blob inside a room', async () => {
    const room = await createRoom('Project Falcon');
    const file = makePdfFile('memo.pdf');
    const node = await uploadFile(room.id, file);
    expect(node.type).toBe('file');
    expect(node.parentId).toBe(room.id);
    expect(node.size).toBe(file.size);
    expect(node.blobId).toBeDefined();
    const blob = await getFileBlob(node.blobId!);
    expect(blob).toBeDefined();
    expect(blob!.size).toBe(file.size);
  });

  it('auto-suffixes on name collision, incrementing the counter', async () => {
    const room = await createRoom('Project Falcon');
    const first = await uploadFile(room.id, makePdfFile('report.pdf'));
    const second = await uploadFile(room.id, makePdfFile('report.pdf'));
    const third = await uploadFile(room.id, makePdfFile('report.pdf'));
    expect(first.name).toBe('report.pdf');
    expect(second.name).toBe('report (1).pdf');
    expect(third.name).toBe('report (2).pdf');
  });

  it('preserves original casing while comparing case-insensitively for collisions', async () => {
    const room = await createRoom('Project Falcon');
    await uploadFile(room.id, makePdfFile('Report.PDF'));
    const second = await uploadFile(room.id, makePdfFile('report.pdf'));
    expect(second.name).toBe('report (1).pdf');
  });
});

describe('renameNode', () => {
  it('renames a node', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Old Name');
    await renameNode(folder.id, 'New Name');
    const updated = await getNode(folder.id);
    expect(updated!.name).toBe('New Name');
    expect(updated!.updatedAt).toBeGreaterThanOrEqual(folder.updatedAt);
  });

  it('rejects renaming into a name already taken in the same parent', async () => {
    const room = await createRoom('Project Falcon');
    const a = await createFolder(room.id, 'Alpha');
    const b = await createFolder(room.id, 'Beta');
    await expect(renameNode(b.id, 'alpha')).rejects.toBeInstanceOf(DuplicateNameError);
    void a;
  });

  it('allows renaming a node to its own current name', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Same');
    await expect(renameNode(folder.id, 'Same')).resolves.toBeUndefined();
  });

  it('allows renaming a node to its own name with different casing', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Reports');
    await renameNode(folder.id, 'REPORTS');
    const updated = await getNode(folder.id);
    expect(updated!.name).toBe('REPORTS');
  });

  it('rejects an empty name', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Keep');
    await expect(renameNode(folder.id, '  ')).rejects.toBeInstanceOf(InvalidNameError);
  });

  it('rejects renaming a node that does not exist', async () => {
    await expect(renameNode('missing-id', 'Whatever')).rejects.toBeInstanceOf(NodeNotFoundError);
  });

  it('rejects renaming a room into a name already taken by a sibling room, case-insensitively', async () => {
    const a = await createRoom('Alpha Room');
    const b = await createRoom('Beta Room');
    await expect(renameNode(b.id, 'alpha room')).rejects.toBeInstanceOf(DuplicateNameError);
    void a;
  });
});

describe('deleteNode', () => {
  it('deletes a leaf file node and its blob', async () => {
    const room = await createRoom('Project Falcon');
    const file = await uploadFile(room.id, makePdfFile('solo.pdf'));
    await deleteNode(file.id);
    expect(await getNode(file.id)).toBeUndefined();
    expect(await getFileBlob(file.blobId!)).toBeUndefined();
  });

  it('cascades delete through nested folders, leaving no orphan nodes or blobs', async () => {
    const room = await createRoom('Deal Room');
    const sub = await createFolder(room.id, 'Financials');
    const file1 = await uploadFile(sub.id, makePdfFile('a.pdf'));
    const file2 = await uploadFile(room.id, makePdfFile('b.pdf'));

    await deleteNode(room.id);

    expect(await getNode(room.id)).toBeUndefined();
    expect(await getNode(sub.id)).toBeUndefined();
    expect(await getNode(file1.id)).toBeUndefined();
    expect(await getNode(file2.id)).toBeUndefined();
    expect(await getFileBlob(file1.blobId!)).toBeUndefined();
    expect(await getFileBlob(file2.blobId!)).toBeUndefined();

    const remainingNodes = await db.nodes.count();
    const remainingBlobs = await db.blobs.count();
    expect(remainingNodes).toBe(0);
    expect(remainingBlobs).toBe(0);
  });

  it('deletes a whole room, cascading through its folders and files, without touching a sibling room', async () => {
    const room = await createRoom('Deal Room');
    const sibling = await createRoom('Other Deal');
    const sub = await createFolder(room.id, 'Financials');
    const file = await uploadFile(sub.id, makePdfFile('a.pdf'));
    const siblingFile = await uploadFile(sibling.id, makePdfFile('kept.pdf'));

    await deleteNode(room.id);

    expect(await getNode(room.id)).toBeUndefined();
    expect(await getNode(sub.id)).toBeUndefined();
    expect(await getNode(file.id)).toBeUndefined();
    expect(await getFileBlob(file.blobId!)).toBeUndefined();

    expect(await getNode(sibling.id)).toEqual(sibling);
    expect(await getNode(siblingFile.id)).toEqual(siblingFile);
    expect(await getFileBlob(siblingFile.blobId!)).toBeDefined();

    const remainingNodes = await db.nodes.count();
    const remainingBlobs = await db.blobs.count();
    expect(remainingNodes).toBe(2);
    expect(remainingBlobs).toBe(1);
  });

  it('rejects deleting a node that does not exist', async () => {
    await expect(deleteNode('missing-id')).rejects.toBeInstanceOf(NodeNotFoundError);
  });
});

describe('listChildren', () => {
  it('lists rooms as the top-level children, sentinel translated back to null', async () => {
    const room = await createRoom('Project Falcon');
    const rootChildren = await listChildren(null);
    expect(rootChildren.map((n) => n.id)).toEqual([room.id]);
    expect(rootChildren[0].type).toBe('room');
    expect(rootChildren[0].parentId).toBeNull();
  });

  it('lists only direct children of a room', async () => {
    const room = await createRoom('Project Falcon');
    const a = await createFolder(room.id, 'A');
    const b = await createFolder(room.id, 'B');
    await createFolder(a.id, 'Nested');
    const children = await listChildren(room.id);
    expect(children.map((n) => n.id).sort()).toEqual([a.id, b.id].sort());
  });

  it('returns an empty array for a folder with no children', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Empty');
    expect(await listChildren(folder.id)).toEqual([]);
  });
});

describe('getNode', () => {
  it('returns undefined for an id that does not exist', async () => {
    expect(await getNode('missing-id')).toBeUndefined();
  });
});

describe('getFileBlob', () => {
  it('returns undefined for an unknown blobId', async () => {
    expect(await getFileBlob('missing-blob-id')).toBeUndefined();
  });
});

describe('getPath', () => {
  it('returns a root-first chain of ancestors starting at the room', async () => {
    const room = await createRoom('Top');
    const mid = await createFolder(room.id, 'Mid');
    const leaf = await createFolder(mid.id, 'Leaf');

    const path = await getPath(leaf.id);
    expect(path.map((n) => n.name)).toEqual(['Top', 'Mid', 'Leaf']);
    expect(path[0].parentId).toBeNull();
    expect(path[0].type).toBe('room');
  });

  it('returns a single-element path for a room', async () => {
    const room = await createRoom('Solo');
    const path = await getPath(room.id);
    expect(path).toHaveLength(1);
    expect(path[0].id).toBe(room.id);
  });
});

describe('searchNodes', () => {
  it('matches case-insensitively inside its room', async () => {
    const room = await createRoom('Project Falcon');
    await createFolder(room.id, 'Financials');
    const results = await searchNodes('FINANCIALS', room.id);
    expect(results.map((n) => n.name)).toEqual(['Financials']);
  });

  it('matches a partial substring anywhere in the name', async () => {
    const room = await createRoom('Project Falcon');
    await createFolder(room.id, 'Signed Contracts');
    const results = await searchNodes('contract', room.id);
    expect(results.map((n) => n.name)).toEqual(['Signed Contracts']);
  });

  it('returns an empty array when nothing matches', async () => {
    const room = await createRoom('Project Falcon');
    await createFolder(room.id, 'Financials');
    expect(await searchNodes('nonexistent', room.id)).toEqual([]);
  });

  it('returns an empty array for a blank or whitespace-only query', async () => {
    const room = await createRoom('Project Falcon');
    await createFolder(room.id, 'Financials');
    expect(await searchNodes('', room.id)).toEqual([]);
    expect(await searchNodes('   ', room.id)).toEqual([]);
  });

  it('returns both folders and files nested anywhere in the room', async () => {
    const room = await createRoom('Project Falcon');
    const folder = await createFolder(room.id, 'Deal Docs');
    await createFolder(folder.id, 'Deal Notes');
    await uploadFile(folder.id, makePdfFile('deal-summary.pdf'));

    const results = await searchNodes('deal', room.id);
    expect(results.map((n) => n.name).sort()).toEqual(
      ['Deal Notes', 'Deal Docs', 'deal-summary.pdf'].sort(),
    );
    expect(results.some((n) => n.type === 'folder')).toBe(true);
    expect(results.some((n) => n.type === 'file')).toBe(true);
  });

  it('finds a match inside its room but not the same name in a sibling room', async () => {
    const roomA = await createRoom('Room Alpha');
    const roomB = await createRoom('Room Beta');
    const folderA = await createFolder(roomA.id, 'Shared Name Docs');
    const folderB = await createFolder(roomB.id, 'Shared Name Docs');

    const resultsA = await searchNodes('shared name', roomA.id);
    expect(resultsA.map((n) => n.id)).toEqual([folderA.id]);
    expect(resultsA.some((n) => n.id === folderB.id)).toBe(false);
  });

  it('never includes the room node itself, even when the query matches its own name', async () => {
    const room = await createRoom('Findable Room Name');
    await createFolder(room.id, 'Unrelated');

    const results = await searchNodes('findable', room.id);
    expect(results).toEqual([]);
  });

  it('never leaks the root sentinel into a result parentId', async () => {
    const room = await createRoom('Top Level Room');
    const folder = await createFolder(room.id, 'Top Level Match');
    const results = await searchNodes('top level match', room.id);
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(folder.id);
    expect(results[0].parentId).toBe(room.id);
    expect(results.some((n) => (n.parentId as unknown) === '__root__')).toBe(false);
  });
});
