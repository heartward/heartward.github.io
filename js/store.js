// All personal data lives in this browser only (localStorage). Nothing is ever sent anywhere.
const KEY = 'heartward:v1'; // the app's former name; renaming the key would lose everyone's saved progress
// Languages offered in Settings. Persian (fa) is right to left and covers the whole app.
// Spanish is switched off for now; set SPANISH to true to bring it back (js/i18n-es.js, content/es/).
export const SPANISH = false;
export const LANGS = SPANISH ? ['en', 'fa', 'es'] : ['en', 'fa'];
export const RTL = ['fa'];
// Accent colors offered in Settings, the first being the default; css/styles.css defines each one.
export const ACCENTS = ['blue', 'wine', 'violet', 'gold', 'green'];

const defaults = () => ({
  done: {},          // sessionId -> 'YYYY-MM-DD'
  learned: {},       // prayerId -> true
  journal: {},       // sessionId -> { notes, questions, updated }
  habits: {},        // weekKey -> { habitId: true }
  firstYear: {},     // monthId -> true
  welcomeBack: {},   // stepId -> true
  involved: {},      // ministryId -> true
  dates: {},         // baptism, confirmation, communion, reception -> 'YYYY-MM-DD'
  saint: '',         // chosen patron saint id
  friends: [],       // { name, role, phone, email }
  parish: { name: '', meets: '' },
  study: {},         // study id (session id, or a plan day like 'mark-01') -> { notes } for Bible study
  bible: {},         // study id -> 'YYYY-MM-DD' when marked as studied (whole-Bible days: 'year-12', 'year-12-a')
  bibleYear: { pace: 1 }, // whole Bible: 1 = one year, 2 = two years
  quiz: {},          // sessionId -> best score
  verses: {},        // sessionId -> true when the memory verse is known
  challenges: {},    // weekKey -> true when the weekly challenge is done
  lectio: {},        // Sunday 'YYYY-MM-DD' -> [notes for each step]
  sponsor: { asks: '', notes: '' }, // questions and notes for talks with the sponsor
  rites: {},
  daily: {},         // sessionId -> { 1..7: { done: 'YYYY-MM-DD', note, prompt } } for the days between classes
  seasons: {},       // 'advent-2026' -> { dayKey: { done: 'YYYY-MM-DD', note } } for the seasonal companions
  reason: {},        // Faith and reason topic id -> { done: 'YYYY-MM-DD', note }
  intentions: [],    // { text, added, answered?, note? }
  keepsake: { name: '', verse: '' },         // acceptance -> 'YYYY-MM-DD' (set by the parish)
  profile: { name: '', email: '' }, // asked for on first start; the name is how the app addresses the person
  settings: { theme: 'system', accent: ACCENTS[0], size: 'normal', lang: 'en', reminder: '08:00', rate: 'normal', classDay: '' },
  updated: null
});

function merge(base, obj) {
  const out = defaults();
  for (const k of Object.keys(out)) if (obj && obj[k] !== undefined) out[k] = obj[k];
  out.settings = Object.assign(defaults().settings, obj && obj.settings);
  out.parish = Object.assign(defaults().parish, obj && obj.parish);
  out.sponsor = Object.assign(defaults().sponsor, obj && obj.sponsor);
  out.bibleYear = Object.assign(defaults().bibleYear, obj && obj.bibleYear);
  out.keepsake = Object.assign(defaults().keepsake, obj && obj.keepsake);
  out.profile = Object.assign(defaults().profile, obj && obj.profile);
  if (!LANGS.includes(out.settings.lang)) out.settings.lang = 'en';
  if (!ACCENTS.includes(out.settings.accent)) out.settings.accent = ACCENTS[0];
  return out;
}

export let state = load();

function load() {
  try { return merge(defaults(), JSON.parse(localStorage.getItem(KEY) || 'null')); }
  catch (e) { return defaults(); }
}

export function save() {
  state.updated = new Date().toISOString();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable (private mode) */ }
}

export function replaceState(obj) { state = merge(defaults(), obj); save(); }

// Moving saved data between addresses. A browser keeps data per address, so the old address (OLD_HOST) hands its
// data to HOME in the link's fragment, which no server receives. The fragment is compressed when the browser can.
export const HOME = 'https://rcia.app';
export const OLD_HOST = 'heartward.github.io';
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pipe = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(b => new Uint8Array(b));
// 'deflate' rather than 'deflate-raw': Chromium 80 to 102 has CompressionStream without the raw format.
// String.fromCharCode takes its arguments on the stack, so long payloads are turned into text in slices.
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export async function moveLink() {
  const raw = new TextEncoder().encode(JSON.stringify({ app: 'heartward', state }));
  const packed = typeof CompressionStream === 'function' ? await pipe(raw, new CompressionStream('deflate')) : null;
  return HOME + '/#move=' + (packed ? 'z.' + b64(packed) : 'p.' + b64(raw));
}
// The saved data in a #move= fragment, or null when the fragment is not one.
export async function readMove(hash) {
  const m = /^#move=([zp])\.([\w-]+)$/.exec(hash || '');
  if (!m) return null;
  try {
    let bytes = unb64(m[2]);
    if (m[1] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate'));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    return o && o.app === 'heartward' && o.state && typeof o.state === 'object' ? merge(defaults(), o.state) : null;
  } catch (e) { return null; }
}
// True when this browser already holds something a person wrote or did, not only settings.
export function hasSavedData(s = state) {
  const blank = defaults();
  return Object.keys(blank).some(k => !['settings', 'updated'].includes(k) && JSON.stringify(s[k]) !== JSON.stringify(blank[k]));
}
// Keep everything from both sides. Where both hold the same entry, the entry already here stays, except the text a
// person wrote (TEXT_KEYS, Lectio notes, which are stored by step, and the Lenten promises), which is joined so neither side's words are
// lost, and a quiz score, where the better one is kept.
const TEXT_KEYS = ['notes', 'questions', 'note', 'asks'];
export function mergeStates(mine, incoming) {
  const join = (a, b) => (a && b && a !== b ? a + '\n\n' + b : a || b || '');
  const walk = (a, b, path, key) => {
    if (path.startsWith('.lectio.') && Array.isArray(a) && Array.isArray(b)) return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => join(a[i], b[i]));
    if (Array.isArray(a) && Array.isArray(b)) { const seen = new Set(a.map(x => JSON.stringify(x))); return a.concat(b.filter(x => !seen.has(JSON.stringify(x)))); }
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
      const out = Object.assign({}, a);
      for (const k of Object.keys(b)) out[k] = k in a ? walk(a[k], b[k], path + '.' + k, k) : b[k];
      return out;
    }
    if (typeof a === 'string' && typeof b === 'string' && (TEXT_KEYS.includes(key) || path.includes('._promises.'))) return join(a, b);
    if (path.startsWith('.quiz.') && typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    return a === '' || a === null || a === undefined || a === false ? b : a;
  };
  const out = walk(mine, incoming, '', '');
  out.settings = mine.settings;
  return out;
}

export function today() { return localISO(new Date()); }
export function localISO(d) {
  const z = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
}
// Week key: the Sunday that starts the week, so habits line up with Sunday Mass.
export function weekKey(d = new Date()) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  return localISO(s);
}
