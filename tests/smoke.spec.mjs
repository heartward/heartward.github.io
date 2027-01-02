// Smoke test for the ask to give the app CI/CD with a public deploy: the app starts, draws each main tab and a
// lesson with no errors. With BASE_URL=https://rcia.app it also proves the deployed site opens for anyone,
// with no sign-in in front of it.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { sessions } = JSON.parse(readFileSync(new URL('../content/en/sessions.json', import.meta.url), 'utf8'));

test('the app opens without a sign-in and draws its main tabs and a lesson', async ({ page, baseURL }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  const answer = await page.goto('/');
  expect(answer.status()).toBe(200);
  expect(new URL(page.url()).origin).toBe(new URL(baseURL).origin);
  await expect(page.locator('#view .loading')).toHaveCount(0);
  // First start asks for a name and email before anything else.
  await page.locator('#prof input[name="name"]').fill('Sam');
  await page.locator('#prof input[name="email"]').fill('sam@example.com');
  await page.locator('#prof button[type="submit"]').click();
  await expect(page.locator('#tabbar a')).toHaveCount(5);
  await expect(page.locator('#tabbar a[aria-current="page"]')).toHaveAttribute('data-tab', 'today');
  await expect(page.locator('#view h1, #view h2').first()).toBeVisible();

  for (const [tab, title] of [['journey', 'Journey'], ['prayers', 'Prayers'], ['sacraments', 'Sacraments'], ['me', 'Me']]) {
    await page.locator(`#tabbar a[data-tab="${tab}"]`).click();
    await expect(page).toHaveTitle(`${title} · RCIA Companion`);
    await expect(page.locator('#tabbar a[aria-current="page"]')).toHaveAttribute('data-tab', tab);
    await expect(page.locator('#view h1, #view h2').first()).toBeVisible();
  }

  const first = sessions[0];
  await page.goto('/#/session/' + first.id);
  await expect(page.locator('#view h1')).toHaveText(first.title);

  expect(errors).toEqual([]);
});
