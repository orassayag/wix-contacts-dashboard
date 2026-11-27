import { expect, test, type Page } from '@playwright/test';

const rows = (page: Page) => page.locator('#contact-rows tr');
const rowFor = (page: Page, text: string) => rows(page).filter({ hasText: text });
const status = (page: Page) => page.locator('#status');

async function search(page: Page, text: string) {
  await page.getByPlaceholder('Search by name, email or phone').fill(text);
}

async function openDashboard(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('mode-badge')).toHaveText('Demo — sample data');
  await expect(rows(page).first()).toBeVisible();
}

test('pages forward to the last page and back to the first', async ({ page }) => {
  await openDashboard(page);
  const firstPageNames = await rows(page).locator('.name').allTextContents();
  const previous = page.getByRole('button', { name: 'Previous' });
  const next = page.getByRole('button', { name: 'Next' });
  await expect(previous).toBeDisabled();

  let pagesVisited = 1;
  while (await next.isEnabled()) {
    await next.click();
    await expect(status(page)).toHaveText('');
    pagesVisited += 1;
  }
  expect(pagesVisited).toBeGreaterThanOrEqual(3);
  await expect(next).toBeDisabled();

  while (await previous.isEnabled()) {
    await previous.click();
    await expect(status(page)).toHaveText('');
  }
  await expect(rows(page).locator('.name')).toHaveText(firstPageNames);
});

test('adds a contact, edits its surname twice, finds it and deletes it', async ({ page }) => {
  await openDashboard(page);
  await page.getByRole('button', { name: 'Add contact' }).click();
  await page.getByLabel('First name').fill('Rina');
  await page.getByLabel('Last name').fill('Shalev');
  await page.getByLabel('Email').fill('rina.shalev@example.com');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(status(page)).toHaveText('Contact added');
  await expect(rowFor(page, 'Rina Shalev')).toBeVisible();

  for (const surname of ['Shalevi', 'Shalevy']) {
    await rowFor(page, 'Rina').getByRole('button', { name: 'Edit' }).click();
    await page.getByLabel('Last name').fill(surname);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(status(page)).toHaveText('Contact updated');
  }
  await expect(rowFor(page, 'rina.shalev@example.com').locator('.name')).toHaveText('Rina Shalevy');

  await search(page, 'Shalevy');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Rina Shalevy');

  await rowFor(page, 'Rina Shalevy').getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('#delete-question')).toHaveText('Delete Rina Shalevy?');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(rowFor(page, 'Rina Shalevy')).toBeVisible();

  await rowFor(page, 'Rina Shalevy').getByRole('button', { name: 'Delete' }).click();
  await page.locator('#confirm-delete').click();
  await expect(status(page)).toHaveText('Contact deleted');
  await expect(rowFor(page, 'Rina Shalevy')).toHaveCount(0);
});

test('says when no contact matches the search', async ({ page }) => {
  await openDashboard(page);
  await search(page, 'zzzz-nobody');
  await expect(page.getByText('No contacts match')).toBeVisible();
});

test('flags a bad email next to the field and sends nothing', async ({ page }) => {
  await openDashboard(page);
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') {
      writes.push(request.url());
    }
  });
  await page.getByRole('button', { name: 'Add contact' }).click();
  await page.getByLabel('First name').fill('Bad');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Phone').fill('12');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('[data-error-for="email"]')).toHaveText('Enter a valid email, like name@example.com');
  await expect(page.locator('[data-error-for="phone"]')).toContainText('7 to 15 digits');
  expect(writes).toEqual([]);
});

test('disables Save while the request runs', async ({ page }) => {
  await openDashboard(page);
  await page.route('**/api/contacts', async (route) => {
    if (route.request().method() === 'POST') {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    await route.continue();
  });
  await page.getByRole('button', { name: 'Add contact' }).click();
  await page.getByLabel('First name').fill('Slow');
  await page.getByLabel('Last name').fill('Saver');
  const save = page.getByRole('button', { name: 'Save' });
  await save.click();
  await expect(status(page)).toHaveText('Saving…');
  await expect(save).toBeDisabled();
  await expect(status(page)).toHaveText('Contact added');
  await expect(page.getByRole('button', { name: 'Add contact' })).toBeEnabled();
});

test('recovers from an out-of-date edit with one reload and one save', async ({ page }) => {
  await openDashboard(page);
  await search(page, 'Noam');
  await expect(rows(page)).toHaveCount(1);
  await rowFor(page, 'Noam').getByRole('button', { name: 'Edit' }).click();

  const listing = await page.request.get('/api/contacts?search=Noam');
  const [noam] = (await listing.json()).items;
  const elsewhere = await page.request.patch(`/api/contacts/${noam.id}`, {
    data: { revision: noam.revision, phone: '050-765-4321' },
  });
  expect(elsewhere.ok()).toBe(true);

  await page.getByLabel('Last name').fill('Mizrahi-Levi');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('reload it and save again');
  await page.getByRole('button', { name: 'Reload this contact' }).click();
  await expect(page.getByLabel('Last name')).toHaveValue('Mizrahi-Levi');
  await expect(page.getByLabel('Phone')).toHaveValue('050-765-4321');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(status(page)).toHaveText('Contact updated');
  await expect(rowFor(page, 'Noam Mizrahi-Levi')).toContainText('050-765-4321');
});

test('marks site members and sends member changes to Members', async ({ page }) => {
  await openDashboard(page);
  await search(page, 'Yael');
  const member = rowFor(page, 'Yael Ben-David');
  await expect(member.locator('.tag')).toHaveText('Member');

  await member.getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByLabel('Email')).toBeDisabled();
  await expect(page.getByText('Change this in Members')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();

  await member.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('#delete-question')).toHaveText('Yael Ben-David is a site member — delete them in Members');
  await expect(page.locator('#confirm-delete')).toBeHidden();
  await page.getByRole('button', { name: 'Close' }).click();
});

test('shows a name that looks like page code as plain text', async ({ page }) => {
  const hostileName = '<img src=x onerror=window.pwned=1>';
  const created = await page.request.post('/api/contacts', { data: { firstName: hostileName, lastName: 'Test' } });
  expect(created.status()).toBe(201);
  await openDashboard(page);
  await expect(rowFor(page, hostileName)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined();
  await page.request.delete(`/api/contacts/${(await created.json()).id}`);
});

test('keeps the list matching the search box when an older answer arrives late', async ({ page }) => {
  await openDashboard(page);
  await page.route('**/api/contacts?search=Co', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  const box = page.getByPlaceholder('Search by name, email or phone');
  await box.pressSequentially('Co');
  await page.waitForRequest((request) => request.url().endsWith('search=Co'));
  await box.pressSequentially('hen');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Dana Cohen');
  await page.waitForTimeout(1800);
  await expect(rows(page)).toHaveCount(1);
  await expect(rowFor(page, 'Coral Levi')).toHaveCount(0);
});

test('never exposes the API key to the page', async ({ page }) => {
  const bodies: string[] = [];
  page.on('response', async (response) => {
    bodies.push(await response.text().catch(() => ''));
  });
  await openDashboard(page);
  await page.waitForLoadState('networkidle');
  const key = 'e2e-made-up-key-IST.must-never-appear';
  expect(await page.content()).not.toContain(key);
  for (const body of bodies) {
    expect(body).not.toContain(key);
  }
});
