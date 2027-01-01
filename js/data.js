import { state } from './store.js';
// Loads bundled content. Content files live in content/<lang>/; English is the base and other languages overlay it.
export const data = {};
const FILES = ['sessions', 'prayers', 'faq', 'guides', 'glossary', 'saints', 'calendar', 'paths', 'study', 'extras', 'feasts', 'more', 'bible', 'scripture', 'year', 'books', 'reason', 'daily', 'advent', 'lent'];
const get = p => fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.json(); });

// Translations (content/fa/<file>.json) map each English text to its translation. Any text without one
// (for example something added to the English files later) simply shows in English.
// Fields that hold ids, links or codes are never translated.
const KEEP = new Set(['id', 'url', 'stage', 'status', 'prayers', 'color', 'date', 'feast', 'byWeekday', 'posture', 'tags', 'program', 'answer', 'figure', 'kind', 'related', 'who', 'prayer', 'seasons']);
function overlay(x, map, key) {
  if (typeof x === 'string') return KEEP.has(key) ? x : (map[x] || x);
  if (Array.isArray(x)) return x.map(v => overlay(v, map, key));
  if (x && typeof x === 'object') {
    const o = {};
    for (const k of Object.keys(x)) o[k] = overlay(x[k], map, KEEP.has(key) ? key : k);
    // A Bible reference is shown translated, but the English one still finds the passage and builds links.
    if (typeof x.ref === 'string') o.refEn = x.ref;
    return o;
  }
  return x;
}

export async function loadData() {
  const lang = state.settings.lang;
  const tr = lang === 'fa' ? FILES.map(f => get('content/fa/' + f + '.json').catch(() => ({}))) : [];
  const [base, es, parish, maps, passagesFa] = await Promise.all([
    Promise.all(FILES.map(f => get('content/en/' + f + '.json'))),
    get('content/es/prayers.json').catch(() => []),
    get('content/parish.json').catch(() => ({})),
    Promise.all(tr),
    lang === 'fa' ? get('content/fa/passages.json').catch(() => null) : null
  ]);
  data.glossaryEn = base[FILES.indexOf('glossary')];
  data.prayersEn = Object.fromEntries(base[FILES.indexOf('prayers')].map(p => [p.id, p]));
  FILES.forEach((f, i) => { data[f] = maps[i] ? overlay(base[i], maps[i], null) : base[i]; });
  data.stages = data.sessions.stages;
  data.sessionList = applyParishOrder(data.sessions.sessions, parish);
  data.prayersEs = Object.fromEntries(es.map(p => [p.id, p]));
  data.parish = parish || {};
  data.bibleEn = base[FILES.indexOf('bible')]; // English study titles stay searchable in Persian
  data.passagesFa = passagesFa; // study passages from the Old Persian Version
  // Bible names and words, and reading explainers: the Persian files have the same shape, keyed by id.
  const [words, explain, wordsFa, explainFa] = await Promise.all(['words', 'explain'].map(f => get('content/en/' + f + '.json').catch(() => null))
    .concat(['words', 'explain'].map(f => lang === 'fa' ? get('content/fa/' + f + '.json').catch(() => null) : null)));
  if (words && wordsFa) words.entries = words.entries.map(e => Object.assign({}, e, (wordsFa.entries || {})[e.id]));
  data.words = words && wordsFa ? Object.assign({}, words, { intro: wordsFa.intro || words.intro, kinds: Object.assign({}, words.kinds, wordsFa.kinds) }) : words;
  data.explain = explain && explainFa ? merge(explain, explainFa) : explain;
  return data;
}

// Lay a translation of the same shape over the English: objects by key, lists by position, ids and refs kept.
function merge(en, tr) {
  if (tr == null) return en;
  if (Array.isArray(en)) return en.map((v, i) => merge(v, Array.isArray(tr) ? tr[i] : undefined));
  if (en && typeof en === 'object') { const o = {}; for (const k of Object.keys(en)) o[k] = ['id', 'ref', 'read', 'v', 'names', 'see', 'kind'].includes(k) ? en[k] : merge(en[k], tr[k]); return o; }
  return typeof tr === 'string' && tr ? tr : en;
}

// A parish can reorder or hide sessions by listing ids in content/parish.json ("order": [...]).
function applyParishOrder(list, parish) {
  if (!parish || !Array.isArray(parish.order) || !parish.order.length) return list;
  const byId = Object.fromEntries(list.map(s => [s.id, s]));
  return parish.order.map(id => byId[id]).filter(Boolean);
}

// The chosen patron: either a saint with a page in the app (its id), or any saint from the calendar ('cal:MM-DD|Name').
export function mySaint() {
  const v = state.saint;
  if (!v) return null;
  if (v.startsWith('cal:')) { const [feast, name] = v.slice(4).split('|'); return { id: null, name, feast }; }
  const s = byId(data.saints.saints, v);
  return s ? { id: s.id, name: s.name, feast: s.feast } : null;
}

export const byId = (list, id) => list.find(x => x.id === id) || null;
