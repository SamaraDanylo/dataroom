import { test as base, expect } from '@playwright/test';

// Playwright already gives every test its own browser context (and thus its
// own IndexedDB origin), but the suite clears storage explicitly anyway so
// isolation does not silently depend on that default staying unchanged.
//
// The clear only happens once per test, on the first document load: the
// script drops a session-scoped flag so a later same-test `page.goto` (used
// by the delete-cascade scenario to verify a node is really gone from
// storage, not just unreachable through the UI) does not wipe out data the
// test itself just created.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      const flag = '__e2e_storage_cleared__';
      if (!window.sessionStorage.getItem(flag)) {
        window.indexedDB.deleteDatabase('dataroom');
        window.sessionStorage.setItem(flag, '1');
      }
    });
    await use(page);
  },
});

export { expect };
