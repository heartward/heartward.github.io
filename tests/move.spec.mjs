// The move of saved data from heartward.github.io to rcia.app: a browser keeps data per address, so the old
// address hands its data to the new one in the link's fragment and rcia.app asks before replacing or merging.
// Both real hostnames are served from this folder, so each is its own browser origin with its own localStorage.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const sessions = JSON.parse(readFileSync(join(root, 'content/en/sessions.json'), 'utf8')).sessions;
const prayers = JSON.parse(readFileSync(join(root, 'content/en/prayers.json'), 'utf8'));
const [s1, s2] = sessions, [p1, p2] = prayers;
test.skip(!!process.env.BASE_URL, 'serves both addresses from this checkout, so it does not run against a deployed copy');
const OLD = 'https://heartward.github.io', NEW = 'https://rcia.app', KEY = 'heartward:v1';

const oldData = { done: { [s1.id]: '2026-10-04' }, learned: { [p1.id]: true }, sponsor: { asks: 'Moved question', notes: '' }, seasons: { 'lent-2027': { _promises: { p: 'moved prayer promise', f: '', g: 'moved giving promise' } } }, lectio: { '2026-10-04': ['moved step one', 'moved step two'] }, quiz: { [s1.id]: 9 }, journal: { [s1.id]: { notes: 'The Lord meets me in the ordinary.', questions: '', updated: '2026-10-04' } } };
const phoneData = { done: { [s2.id]: '2026-10-11' }, learned: { [p2.id]: true }, sponsor: { asks: 'Phone question', notes: 'Phone note' }, seasons: { 'lent-2027': { _promises: { p: 'phone prayer promise', f: 'phone fasting promise', g: '' } } }, lectio: { '2026-10-04': ['phone step one'] }, quiz: { [s1.id]: 6 }, journal: { [s1.id]: { notes: 'Phone note for the same session.', questions: '', updated: '2026-10-11' } } };

async function browserFor(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route(/^https:\/\/(heartward\.github\.io|rcia\.app)\/.*/, route => {
    let path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (path.endsWith('/')) path += 'index.html';
    try { route.fulfill({ body: readFileSync(join(root, path)), contentType: types[extname(path)] || 'application/octet-stream' }); }
    catch { route.fulfill({ status: 404 }); }
  });
  return context;
}
const read = (page) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const seed = (page, data) => page.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [KEY, data]);

// Opens the old address with saved data, taps Move, and returns the link the tap opened.
async function tapMove(browser) {
  const context = await browserFor(browser);
  const old = await context.newPage();
  await old.goto(OLD + '/');
  await seed(old, oldData);
  await old.goto(OLD + '/#/me');
  await old.reload();
  const urls = [];
  old.on('framenavigated', f => { if (f === old.mainFrame()) urls.push(f.url()); });
  await old.locator('#move').click();
  await old.waitForURL(u => u.origin === NEW);
  await context.close();
  return urls.find(u => u.startsWith(NEW));
}

test('a tap on heartward.github.io carries progress to an empty rcia.app with no question', async ({ browser }) => {
  const link = await tapMove(browser);
  const context = await browserFor(browser);
  expect(link).toMatch(/^https:\/\/rcia\.app\/#move=/);
  const page = await context.newPage();
  await page.goto(link);
  await expect(page.locator('.sheet-wrap')).toHaveCount(0);
  await expect.poll(() => read(page).then(s => s && s.done)).toEqual(oldData.done);
  const saved = await read(page);
  expect(saved.learned).toEqual(oldData.learned);
  expect(saved.journal[s1.id].notes).toBe(oldData.journal[s1.id].notes);
  expect(page.url()).toBe(NEW + '/');
  await context.close();
});

test('rcia.app with data asks once; Merge keeps both, Replace keeps the moved data, Cancel changes nothing', async ({ browser }) => {
  const link = await tapMove(browser);
  const context = await browserFor(browser);
  const open = async () => {
    const page = await context.newPage();
    await page.goto(NEW + '/');
    await seed(page, phoneData);
    await page.reload();
    return page;
  };

  let page = await open();
  await page.goto(link);
  await expect(page.locator('.sheet button')).toHaveText(['Merge', 'Replace', 'Cancel']);
  await page.locator('[data-a="cancel"]').click();
  expect((await read(page)).done).toEqual(phoneData.done);
  expect(page.url()).toBe(NEW + '/');
  await page.reload();
  await expect(page.locator('.sheet-wrap')).toHaveCount(0);
  await page.close();

  page = await open();
  await page.goto(link);
  await page.locator('[data-a="merge"]').click();
  await expect.poll(() => read(page).then(s => Object.keys(s.done).sort())).toEqual([s1.id, s2.id].sort());
  const merged = await read(page);
  expect(Object.keys(merged.learned).sort()).toEqual([p1.id, p2.id].sort());
  expect(merged.journal[s1.id].notes).toBe(phoneData.journal[s1.id].notes + '\n\n' + oldData.journal[s1.id].notes);
  expect(merged.journal[s1.id].updated).toBe(phoneData.journal[s1.id].updated);
  expect(merged.sponsor).toEqual({ asks: 'Phone question\n\nMoved question', notes: 'Phone note' });
  expect(merged.lectio['2026-10-04']).toEqual(['phone step one\n\nmoved step one', 'moved step two']);
  expect(merged.quiz[s1.id]).toBe(9);
  expect(merged.seasons['lent-2027']._promises).toEqual({ p: 'phone prayer promise\n\nmoved prayer promise', f: 'phone fasting promise', g: 'moved giving promise' });
  await page.close();

  page = await open();
  await page.goto(link);
  await page.locator('[data-a="replace"]').click();
  await expect.poll(() => read(page).then(s => s.done)).toEqual(oldData.done);
  expect((await read(page)).learned).toEqual(oldData.learned);
  await context.close();
});

test('a damaged move link is ignored and leaves saved data alone', async ({ browser }) => {
  const context = await browserFor(browser);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(NEW + '/');
  await seed(page, phoneData);
  await page.goto(NEW + '/#move=z.not-a-real-payload');
  await expect(page.locator('#tabbar a')).toHaveCount(5);
  await expect(page.locator('.sheet-wrap')).toHaveCount(0);
  expect((await read(page)).done).toEqual(phoneData.done);
  expect(errors).toEqual([]);
  await context.close();
});

test('the share page points at rcia.app, and only the old address offers the move', async ({ browser }) => {
  const context = await browserFor(browser);
  const page = await context.newPage();
  // A name is asked for on first start, before any other page.
  await page.goto(NEW + '/');
  await seed(page, { profile: { name: 'Sam', email: 'sam@example.com' } });
  await page.goto(NEW + '/#/share');
  await page.reload();
  await expect(page.locator('#view')).toContainText('rcia.app');
  await expect(page.locator('#qr')).toHaveAttribute('aria-label', /https:\/\/rcia\.app\/#\/welcome$/);
  await page.goto(NEW + '/#/me');
  await expect(page.locator('#move')).toHaveCount(0);
  await page.goto(OLD + '/#/me');
  await expect(page.locator('#move')).toHaveCount(1);
  await page.goto(OLD + '/#/share');
  await expect(page.locator('#qr')).toHaveAttribute('aria-label', /https:\/\/rcia\.app\/#\/welcome$/);
  await context.close();
});

test('a moved Persian setting starts the app over so the content is Persian too', async ({ browser }) => {
  const persian = { ...oldData, settings: { lang: 'fa' } };
  const source = await browserFor(browser);
  const old = await source.newPage();
  await old.goto(OLD + '/');
  await seed(old, persian);
  await old.goto(OLD + '/#/me');
  await old.reload();
  const urls = [];
  old.on('framenavigated', f => { if (f === old.mainFrame()) urls.push(f.url()); });
  await old.locator('#move').click();
  await old.waitForURL(u => u.origin === NEW);
  const link = urls.find(u => u.startsWith(NEW));
  await source.close();

  const context = await browserFor(browser);
  const page = await context.newPage();
  const fetched = [];
  page.on('request', r => fetched.push(r.url()));
  await page.goto(link);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect.poll(() => fetched.some(u => u.includes('/content/fa/sessions.json'))).toBe(true);
  await context.close();
});
