// All personal data lives in this browser only (localStorage). Nothing is ever sent anywhere.
const KEY = 'heartward:v1'; // the app's former name; renaming the key would lose everyone's saved progress
// Languages offered in Settings. Persian (fa) is right to left and covers the whole app.
// Spanish is switched off for now; set SPANISH to true to bring it back (js/i18n-es.js, content/es/).
export const SPANISH = false;
export const LANGS = SPANISH ? ['en', 'fa', 'es'] : ['en', 'fa'];
export const RTL = ['fa'];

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
  introDone: false,  // the first-visit welcome on Today has been dismissed
  settings: { theme: 'system', size: 'normal', lang: 'en', reminder: '08:00', rate: 'normal', classDay: '' },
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
  if (!LANGS.includes(out.settings.lang)) out.settings.lang = 'en';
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
