// Content checks, run in CI on every pull request and before every deploy (the ask: CI/CD for the app).
// Each check guards something the app needs but nothing else would catch before a visitor does:
// - every JSON file parses, or the app stops at "Could not load";
// - the ids content files point at exist, or links lead to "Not found";
// - sw.js lists every file the app runs on and each listed file exists, or the offline copy never installs;
// - deploy/site-files ships every file sw.js lists, or rcia.app cannot install its offline copy;
// - every script parses, or a page stays blank.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const problems = [];
const problem = msg => problems.push(msg);
const read = p => readFileSync(join(root, p), 'utf8');
const walk = dir => readdirSync(join(root, dir)).flatMap(name => {
  const p = dir + '/' + name;
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
});

// JSON
const json = {};
for (const p of [...walk('content').filter(p => p.endsWith('.json')), 'manifest.webmanifest']) {
  try { json[p] = JSON.parse(read(p)); } catch (e) { problem(`${p} is not valid JSON: ${e.message}`); }
}

// References between content files
const sessions = json['content/en/sessions.json'];
const prayers = json['content/en/prayers.json'];
const bible = json['content/en/bible.json'];
if (sessions && prayers) {
  const prayerIds = new Set(prayers.map(p => p.id));
  const stageIds = new Set(sessions.stages.map(s => s.id));
  const seen = new Set();
  for (const s of sessions.sessions) {
    if (seen.has(s.id)) problem(`content/en/sessions.json has session ${s.id} twice`);
    seen.add(s.id);
    if (!stageIds.has(s.stage)) problem(`session ${s.id} names stage ${s.stage}, which content/en/sessions.json does not have`);
    for (const id of s.prayers || []) if (!prayerIds.has(id)) problem(`session ${s.id} names prayer ${id}, which content/en/prayers.json does not have`);
  }
  if (bible) {
    const named = [
      ...Object.entries(bible.studies || {}).map(([id, study]) => [`Bible study ${id}`, study.prayer]),
      ...Object.entries(bible.plans || {}).flatMap(([plan, p]) => (p.days || []).map((d, i) => [`day ${i + 1} of Bible plan ${plan}`, d.prayer]))
    ];
    for (const [what, id] of named) if (id && !prayerIds.has(id)) problem(`${what} names prayer ${id}, which content/en/prayers.json does not have`);
  }
  if (prayerIds.size !== prayers.length) problem('content/en/prayers.json has a prayer id twice');
}

// The offline list in sw.js
const shellText = read('sw.js').match(/var SHELL = (\[[\s\S]*?\]);/);
if (!shellText) problem('sw.js has no SHELL list');
const shell = shellText ? JSON.parse(shellText[1].replace(/'/g, '"')) : [];
const listed = new Set(shell);
for (const p of shell) if (p !== './' && !existsSync(join(root, p))) problem(`sw.js lists ${p}, which does not exist`);
const runtime = [
  ...walk('js'), ...walk('lib'), ...walk('css'),
  ...walk('fonts').filter(p => p.endsWith('.woff2')),
  ...['en', 'fa', 'es'].flatMap(lang => walk('content/' + lang)),
  'content/parish.json'
].filter(p => /\.(js|css|woff2|json)$/.test(p));
for (const p of runtime) if (!listed.has(p)) problem(`sw.js does not list ${p}, so the app cannot use it offline`);

// What the deploy ships
const shipped = read('deploy/site-files').split('\n').filter(l => l && !l.startsWith('#'));
for (const p of shell) {
  if (p === './') continue;
  if (!shipped.some(s => p === s || p.startsWith(s + '/'))) problem(`deploy/site-files does not ship ${p}, which sw.js lists`);
}

// Scripts parse: the app's modules as modules, lib/ as classic scripts (index.html loads them that way).
for (const p of [...walk('js'), ...walk('lib')].filter(p => p.endsWith('.js'))) {
  const type = p.startsWith('lib/') ? 'commonjs' : 'module';
  const r = spawnSync(process.execPath, ['--input-type=' + type, '--check'], { input: read(p), encoding: 'utf8' });
  if (r.status !== 0) problem(`${p} does not parse: ${(r.stderr.match(/SyntaxError.*/) || [r.stderr.trim()])[0]}`);
}

const files = Object.keys(json).length;
if (problems.length) {
  for (const p of problems) console.error('FAIL ' + p);
  console.error(`${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`ok   ${files} JSON files parse, content references resolve, sw.js lists ${shell.length} files that exist and cover the app, deploy/site-files ships them, scripts parse`);
