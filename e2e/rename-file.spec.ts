import { buildMinimalPdf } from './pdf-fixture';
import { expect, test } from './fixtures';

test('renaming a file updates its name in the listing', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('#main-content');
  // See create-upload-view.spec.ts: wait for the root's own first fetch to
  // settle before uploading, so that fetch can't race the post-upload
  // refetch for the same query key.
  await expect(main.getByText('This folder is empty')).toBeVisible();

  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'cap-table.pdf',
    mimeType: 'application/pdf',
    buffer: buildMinimalPdf(),
  });
  await expect(main.getByText('cap-table.pdf', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Actions for cap-table.pdf' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();

  // exact: true — a non-exact match also picks up the dialog itself, whose
  // accessible name ("Rename file") contains "name" as a substring.
  const nameInput = page.getByLabel('Name', { exact: true });
  await expect(nameInput).toHaveValue('cap-table.pdf');
  await nameInput.fill('cap-table-final.pdf');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(main.getByText('cap-table-final.pdf', { exact: true })).toBeVisible();
  await expect(main.getByText('cap-table.pdf', { exact: true })).toHaveCount(0);
});
