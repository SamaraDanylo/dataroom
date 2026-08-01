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
  deleteNode,
  DuplicateNameError,
  getFileBlob,
  getNode,
  getPath,
  InvalidNameError,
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

describe('createFolder', () => {
  it('creates a folder at the root', async () => {
    const folder = await createFolder(null, 'Contracts');
    expect(folder.type).toBe('folder');
    expect(folder.parentId).toBeNull();
    expect(folder.name).toBe('Contracts');
    const stored = await getNode(folder.id);
    expect(stored).toEqual(folder);
  });

  it('rejects empty and whitespace-only names', async () => {
    await expect(createFolder(null, '')).rejects.toBeInstanceOf(InvalidNameError);
    await expect(createFolder(null, '   ')).rejects.toBeInstanceOf(InvalidNameError);
  });

  it('rejects a duplicate name within the same parent, case-insensitively', async () => {
    await createFolder(null, 'Diligence');
    await expect(createFolder(null, 'diligence')).rejects.toBeInstanceOf(DuplicateNameError);
  });

  it('allows the same name across different parents', async () => {
    const a = await createFolder(null, 'Parent A');
    const b = await createFolder(null, 'Parent B');
    const childA = await createFolder(a.id, 'Reports');
    const childB = await createFolder(b.id, 'Reports');
    expect(childA.name).toBe('Reports');
    expect(childB.name).toBe('Reports');
  });
});

describe('uploadFile', () => {
  it('stores a file node and its blob', async () => {
    const file = makePdfFile('memo.pdf');
    const node = await uploadFile(null, file);
    expect(node.type).toBe('file');
    expect(node.size).toBe(file.size);
    expect(node.blobId).toBeDefined();
    const blob = await getFileBlob(node.blobId!);
    expect(blob).toBeDefined();
    expect(blob!.size).toBe(file.size);
  });

  it('auto-suffixes on name collision, incrementing the counter', async () => {
    const first = await uploadFile(null, makePdfFile('report.pdf'));
    const second = await uploadFile(null, makePdfFile('report.pdf'));
    const third = await uploadFile(null, makePdfFile('report.pdf'));
    expect(first.name).toBe('report.pdf');
    expect(second.name).toBe('report (1).pdf');
    expect(third.name).toBe('report (2).pdf');
  });

  it('preserves original casing while comparing case-insensitively for collisions', async () => {
    await uploadFile(null, makePdfFile('Report.PDF'));
    const second = await uploadFile(null, makePdfFile('report.pdf'));
    expect(second.name).toBe('report (1).pdf');
  });
});

describe('renameNode', () => {
  it('renames a node', async () => {
    const folder = await createFolder(null, 'Old Name');
    await renameNode(folder.id, 'New Name');
    const updated = await getNode(folder.id);
    expect(updated!.name).toBe('New Name');
    expect(updated!.updatedAt).toBeGreaterThanOrEqual(folder.updatedAt);
  });

  it('rejects renaming into a name already taken in the same parent', async () => {
    const a = await createFolder(null, 'Alpha');
    const b = await createFolder(null, 'Beta');
    await expect(renameNode(b.id, 'alpha')).rejects.toBeInstanceOf(DuplicateNameError);
    void a;
  });

  it('allows renaming a node to its own current name', async () => {
    const folder = await createFolder(null, 'Same');
    await expect(renameNode(folder.id, 'Same')).resolves.toBeUndefined();
  });

  it('allows renaming a node to its own name with different casing', async () => {
    const folder = await createFolder(null, 'Reports');
    await renameNode(folder.id, 'REPORTS');
    const updated = await getNode(folder.id);
    expect(updated!.name).toBe('REPORTS');
  });

  it('rejects an empty name', async () => {
    const folder = await createFolder(null, 'Keep');
    await expect(renameNode(folder.id, '  ')).rejects.toBeInstanceOf(InvalidNameError);
  });

  it('rejects renaming a node that does not exist', async () => {
    await expect(renameNode('missing-id', 'Whatever')).rejects.toBeInstanceOf(NodeNotFoundError);
  });
});

describe('deleteNode', () => {
  it('deletes a leaf file node and its blob', async () => {
    const file = await uploadFile(null, makePdfFile('solo.pdf'));
    await deleteNode(file.id);
    expect(await getNode(file.id)).toBeUndefined();
    expect(await getFileBlob(file.blobId!)).toBeUndefined();
  });

  it('cascades delete through nested folders, leaving no orphan nodes or blobs', async () => {
    const root = await createFolder(null, 'Deal Room');
    const sub = await createFolder(root.id, 'Financials');
    const file1 = await uploadFile(sub.id, makePdfFile('a.pdf'));
    const file2 = await uploadFile(root.id, makePdfFile('b.pdf'));

    await deleteNode(root.id);

    expect(await getNode(root.id)).toBeUndefined();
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

  it('rejects deleting a node that does not exist', async () => {
    await expect(deleteNode('missing-id')).rejects.toBeInstanceOf(NodeNotFoundError);
  });
});

describe('listChildren', () => {
  it('lists only direct children of the root', async () => {
    const a = await createFolder(null, 'A');
    const b = await createFolder(null, 'B');
    await createFolder(a.id, 'Nested');
    const rootChildren = await listChildren(null);
    expect(rootChildren.map((n) => n.id).sort()).toEqual([a.id, b.id].sort());
  });

  it('returns an empty array for a folder with no children', async () => {
    const folder = await createFolder(null, 'Empty');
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
  it('returns a root-first chain of ancestors including the node itself', async () => {
    const top = await createFolder(null, 'Top');
    const mid = await createFolder(top.id, 'Mid');
    const leaf = await createFolder(mid.id, 'Leaf');

    const path = await getPath(leaf.id);
    expect(path.map((n) => n.name)).toEqual(['Top', 'Mid', 'Leaf']);
    expect(path[0].parentId).toBeNull();
  });

  it('returns a single-element path for a root-level node', async () => {
    const top = await createFolder(null, 'Solo');
    const path = await getPath(top.id);
    expect(path).toHaveLength(1);
    expect(path[0].id).toBe(top.id);
  });
});

describe('searchNodes', () => {
  it('matches case-insensitively', async () => {
    await createFolder(null, 'Financials');
    const results = await searchNodes('FINANCIALS');
    expect(results.map((n) => n.name)).toEqual(['Financials']);
  });

  it('matches a partial substring anywhere in the name', async () => {
    await createFolder(null, 'Signed Contracts');
    const results = await searchNodes('contract');
    expect(results.map((n) => n.name)).toEqual(['Signed Contracts']);
  });

  it('returns an empty array when nothing matches', async () => {
    await createFolder(null, 'Financials');
    expect(await searchNodes('nonexistent')).toEqual([]);
  });

  it('returns an empty array for a blank or whitespace-only query', async () => {
    await createFolder(null, 'Financials');
    expect(await searchNodes('')).toEqual([]);
    expect(await searchNodes('   ')).toEqual([]);
  });

  it('returns both folders and files across the whole data room', async () => {
    const folder = await createFolder(null, 'Deal Room');
    await createFolder(folder.id, 'Deal Notes');
    await uploadFile(folder.id, makePdfFile('deal-summary.pdf'));

    const results = await searchNodes('deal');
    expect(results.map((n) => n.name).sort()).toEqual(
      ['Deal Notes', 'Deal Room', 'deal-summary.pdf'].sort(),
    );
    expect(results.some((n) => n.type === 'folder')).toBe(true);
    expect(results.some((n) => n.type === 'file')).toBe(true);
  });

  it('never leaks the root sentinel into a result parentId', async () => {
    await createFolder(null, 'Top Level Match');
    const results = await searchNodes('top level');
    expect(results).toHaveLength(1);
    expect(results[0].parentId).toBeNull();
    expect(results.some((n) => (n.parentId as unknown) === '__root__')).toBe(false);
  });
});
