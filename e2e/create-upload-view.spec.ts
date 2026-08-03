import { buildMinimalPdf } from './pdf-fixture';
import { expect, test } from './fixtures';

test('create a folder, open it, upload a PDF, and see it in the viewer', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('#main-content');

  // The app now opens on the rooms list — there is nowhere to put a folder
  // until a room exists, so create one first.
  await page.getByRole('button', { name: 'New room' }).first().click();
  const roomNameInput = page.getByLabel('Room name');
  await roomNameInput.fill('Acme Deal');
  await roomNameInput.press('Enter');
  await expect(main.getByText('Acme Deal', { exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Open room Acme Deal', exact: true }).click();
  await expect(page).toHaveURL(/\/room\//);
  await expect(main.getByText('This folder is empty')).toBeVisible();

  // The room's own empty state and the toolbar each render their own "New
  // folder" trigger, so scope to the first — both open the same dialog.
  await page.getByRole('button', { name: 'New folder' }).first().click();
  const folderNameInput = page.getByLabel('Folder name');
  await folderNameInput.fill('Diligence');
  // Real Enter keypress instead of clicking "Create" — exercises the
  // dialog's native form-submit path end to end.
  await folderNameInput.press('Enter');

  await expect(main.getByText('Diligence', { exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Open folder Diligence', exact: true }).click();
  await expect(page).toHaveURL(/\/folder\//);
  // Wait for the folder's own (first) contents fetch to settle before
  // uploading: firing the upload while that initial fetch is still in
  // flight lets it race the post-upload refetch for the same query key,
  // and an out-of-order response can flash the list back to "empty".
  await expect(main.getByText('This folder is empty')).toBeVisible();

  // setInputFiles against the actual <input type="file"> control — the
  // native upload path, not a synthetic File/DataTransfer injected into a
  // handler directly.
  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'board-minutes.pdf',
    mimeType: 'application/pdf',
    buffer: buildMinimalPdf(),
  });

  await expect(main.getByText('board-minutes.pdf', { exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Open file board-minutes.pdf', exact: true }).click();

  const viewer = page.getByRole('dialog');
  await expect(viewer).toBeVisible();
  await expect(viewer.getByText('board-minutes.pdf', { exact: true })).toBeVisible();
  await expect(page.locator('iframe[title="board-minutes.pdf"]')).toBeVisible();
});
