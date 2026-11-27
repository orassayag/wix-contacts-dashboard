import { chromium, type Page } from '@playwright/test';
import { mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DASHBOARD_URL = process.env.DASHBOARD_URL ?? 'http://localhost:3000';
const OUTPUT_DIRECTORY = fileURLToPath(new URL('../docs/demo/', import.meta.url));
const SCREENSHOT_DIRECTORY = fileURLToPath(new URL('../docs/notes/screenshots/', import.meta.url));
const PAUSE_MS = 900;

async function pause(page: Page, milliseconds = PAUSE_MS) {
  await page.waitForTimeout(milliseconds);
}

async function capture(page: Page, name: string) {
  await page.screenshot({ path: `${SCREENSHOT_DIRECTORY}task4-${name}.png` });
}

async function typeSlowly(page: Page, label: string, text: string) {
  const field = page.getByLabel(label);
  await field.fill('');
  await field.pressSequentially(text, { delay: 40 });
}

async function searchUntilFound(page: Page, text: string) {
  const box = page.getByPlaceholder('Search by name, email or phone');
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await box.fill('');
    await box.pressSequentially(text, { delay: 50 });
    await pause(page, 1500);
    if ((await page.locator('#contact-rows tr').count()) > 0) {
      return;
    }
  }
  throw new Error(`search for ${text} found nothing`);
}

async function main() {
  mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
  mkdirSync(SCREENSHOT_DIRECTORY, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  const context = await browser.newContext({
    viewport: { width: 1100, height: 700 },
    recordVideo: { dir: OUTPUT_DIRECTORY, size: { width: 1100, height: 700 } },
  });
  const page = await context.newPage();
  const runNumber = Date.now().toString().slice(-5);
  const surname = `Demo${runNumber}`;

  await page.goto(DASHBOARD_URL);
  // The recording is published; blur site members' names and emails (the site owner is one).
  await page.addStyleTag({ content: '#contact-rows tr:has(.tag) td:nth-child(-n+2) { filter: blur(5px); }' });
  await page.getByText('Live — your test site').waitFor();
  await pause(page);
  await capture(page, '1-live-list');

  await page.getByRole('button', { name: 'Add contact' }).click();
  await typeSlowly(page, 'First name', 'Yotam');
  await typeSlowly(page, 'Last name', surname);
  await typeSlowly(page, 'Email', `yotam.${surname.toLowerCase()}@example.com`);
  await typeSlowly(page, 'Phone', `054-12${runNumber.slice(0, 1)}-${runNumber.slice(1)}`);
  await capture(page, '2-add-form');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByText('Contact added').waitFor();
  await pause(page);
  await capture(page, '3-added');

  for (const suffix of ['a', 'b']) {
    await page.locator('#contact-rows tr', { hasText: surname }).getByRole('button', { name: 'Edit' }).click();
    await typeSlowly(page, 'Last name', `${surname}${suffix}`);
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByText('Contact updated').waitFor();
    await pause(page);
  }
  await capture(page, '4-edited-twice');

  await searchUntilFound(page, `${surname}b`);
  await pause(page);
  await capture(page, '5-search');

  await page.locator('#contact-rows tr', { hasText: surname }).getByRole('button', { name: 'Delete' }).click();
  await pause(page);
  await capture(page, '6-delete-confirm');
  await page.locator('#confirm-delete').click();
  await page.getByText('Contact deleted').waitFor();
  await pause(page, 1500);
  await capture(page, '7-deleted');

  const video = page.video();
  await context.close();
  await browser.close();
  if (video) {
    renameSync(await video.path(), `${OUTPUT_DIRECTORY}task4-live-demo.webm`);
  }
  console.log(`Recorded docs/demo/task4-live-demo.webm and docs/notes/screenshots/task4-*.png (surname ${surname})`);
}

await main();
