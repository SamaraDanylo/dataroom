import { expect, test } from './fixtures';

test('deleting a folder with nested content removes it and its descendants', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('#main-content');

  // The app now opens on the rooms list — there is nowhere to put a folder
  // until a room exists, so create one first.
  await page.getByRole('button', { name: 'New room' }).first().click();
  await page.getByLabel('Room name').fill('Acme Deal');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(main.getByText('Acme Deal', { exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Open room Acme Deal', exact: true }).click();
  await expect(page).toHaveURL(/\/room\//);
  await expect(main.getByText('This folder is empty')).toBeVisible();

  // Build Parent Folder > Nested Sub.
  await page.getByRole('button', { name: 'New folder' }).first().click();
  await page.getByLabel('Folder name').fill('Parent Folder');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(main.getByText('Parent Folder', { exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Open folder Parent Folder', exact: true }).click();
  await expect(page).toHaveURL(/\/folder\//);
  // See create-upload-view.spec.ts: wait for the folder's own first fetch to
  // settle before mutating it, so that fetch can't race the post-mutation
  // refetch for the same query key.
  await expect(main.getByText('This folder is empty')).toBeVisible();

  await page.getByRole('button', { name: 'New folder' }).first().click();
  await page.getByLabel('Folder name').fill('Nested Sub');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(main.getByText('Nested Sub', { exact: true })).toBeVisible();

  // Descend once more to capture the nested folder's own URL, so its
  // removal can be verified at the storage level afterwards — not only
  // through the UI, which would unmount either way once the parent is gone.
  await main.getByRole('button', { name: 'Open folder Nested Sub', exact: true }).click();
  await expect(page).toHaveURL(/\/folder\//);
  const nestedSubUrl = page.url();

  await page.getByRole('link', { name: 'Up one level' }).click();
  await expect(main.getByText('Nested Sub', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Up one level' }).click();
  await expect(main.getByText('Parent Folder', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Actions for Parent Folder' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();

  const confirmDialog = page.getByRole('alertdialog');
  await expect(confirmDialog).toBeVisible();
  await expect(confirmDialog.getByText(/nested folders and files/)).toBeVisible();
  await confirmDialog.getByRole('button', { name: 'Delete' }).click();

  await expect(main.getByText('Parent Folder', { exact: true })).toHaveCount(0);

  // The nested folder must be gone from storage, not just unreachable
  // through the UI it was deleted from: navigating straight to its old URL
  // should now 404 rather than resolve.
  await page.goto(nestedSubUrl);
  await expect(page.getByRole('heading', { name: 'Folder not found' })).toBeVisible();
});
