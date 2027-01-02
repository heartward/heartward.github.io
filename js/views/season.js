// Seasonal companions: a short walk for every day of Advent, with the Advent wreath and the O Antiphons.
// The day's page follows the Church's own Advent calendar: weeks 1 to 3 go by week and weekday,
// and from December 17 every day has its own date, as in the Lectionary. Content: content/en/advent.json.
import { data, byId } from '../data.js';
import { state, save, localISO } from '../store.js';
import { icon } from '../icons.js';
import { esc, t, toast, back, head, fmtDate, parseISO, isRTL, acc } from '../ui.js';
import { moveable } from '../liturgy.js';
import { readingsUrl } from './week.js';
import { passage, nrsvUrl } from './bible.js';
import { listenButton, bindListen, sentences } from '../speech.js';
import { massReadings, reading, explainCard, bindExplain } from '../explain.js';

const rerender = () => document.dispatchEvent(new Event('heartward:render'));
const A = () => data.advent || { days: {}, antiphons: [], wreath: { candles: [] }, keep: [], feasts: {} };
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const md = d => localISO(d).slice(5);
const refShow = ref => { const m = /^(.+?)\s+(\d.*)$/.exec(ref || ''); if (!m) return ref; const b = m[1] === 'Psalm' ? 'Psalms' : m[1]; const tb = t(b); return (tb === b ? m[1] : tb) + ' ' + m[2]; };
const ext = (href, label, cls = 'ghost sm') => '<a class="btn ' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + icon('external') + '</a>';

// Sunday readings run in a three-year cycle. The cycle of a Church year is set by the year it ends in:
// 1 → A, 2 → B, 0 → C (so Advent 2026 opens Year B).
export const cycleOf = adventYear => 'CAB'[(adventYear + 1) % 3];

// Where we are in Advent (or Christmas) on a given day, or null outside them.
export function adventInfo(now = new Date()) {
  const d = midnight(now), y = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
  const a1 = moveable(y).advent1, xmas = new Date(y, 11, 25), end = moveable(y + 1).baptismLord;
  if (d < a1 || d > end) return null;
  if (d >= xmas) return { phase: 'christmas', year: y, a1, date: d, cycle: cycleOf(y), day: Math.round((d - xmas) / 864e5) + 1 };
  const diff = Math.round((d - a1) / 864e5), week = Math.min(4, Math.floor(diff / 7) + 1);
  return { phase: 'advent', year: y, a1, date: d, cycle: cycleOf(y), key: dayKey(d, a1), week, day: diff + 1, total: Math.round((xmas - a1) / 864e5), sunday: d.getDay() === 0 };
}
// Dec 17-24 go by date; before that, by week and weekday ('w2-3' = Wednesday of the 2nd week).
function dayKey(d, a1) {
  if (d.getMonth() === 11 && d.getDate() >= 17) return '12-' + String(d.getDate()).padStart(2, '0');
  const diff = Math.round((d - a1) / 864e5);
  return 'w' + (Math.floor(diff / 7) + 1) + '-' + d.getDay();
}
// Every day of this year's Advent, with its date.
export function adventDays(y) {
  const a1 = moveable(y).advent1, out = [];
  for (let d = a1; d < new Date(y, 11, 25); d = addDays(d, 1)) out.push({ date: d, key: dayKey(d, a1), week: Math.min(4, Math.floor(Math.round((d - a1) / 864e5) / 7) + 1) });
  return out;
}
const antiphonOn = d => (d.getMonth() === 11 ? A().antiphons.find(x => x.date === md(d)) : null) || null;
// Feast notes. The Immaculate Conception moves to Monday when December 8 is a Sunday of Advent.
function feastOn(d) {
  const f = A().feasts || {}, k = md(d);
  if (k === '12-08' && d.getDay() === 0) return null;
  if (k === '12-09' && d.getDay() === 1) return f['12-08'] ? Object.assign({ moved: true }, f['12-08']) : f[k] || null;
  return f[k] || null;
}

// The Mass readings of a day of Advent, as explainer ids (content/en/explain.json). The Immaculate Conception
// (December 8, or Monday 9 when the 8th is a Sunday) has its own readings, and so does the Fourth Sunday.
export function adventMass(now = new Date()) {
  const info = adventInfo(now);
  if (!info || info.phase !== 'advent') return null;
  const d = info.date, k = md(d), wd = d.getDay();
  const key = (k === '12-08' && wd !== 0) || (k === '12-09' && wd === 1) ? '12-08' : info.week === 4 && wd === 0 ? 'sun4' : info.key;
  const ids = massReadings('advent', key, info.cycle);
  return ids && ids.length ? { ids, key, cycle: info.cycle, sunday: wd === 0, feast: key === '12-08' } : null;
}
// The Mass readings of a day of the Christmas season (Canada): Christmas, the octave saints, the Holy Family,
// Mary Mother of God, January 2-7 before the Epiphany, the Epiphany (a Sunday), the weekdays after it, and the Baptism.
export function christmasMass(now = new Date()) {
  const info = adventInfo(now);
  if (!info || info.phase !== 'christmas') return null;
  const d = info.date, y = info.year, k = md(d), m = moveable(y), n = moveable(y + 1), same = (a, b) => localISO(a) === localISO(b);
  let key;
  if (k === '12-25') key = 'xmas';
  else if (same(d, m.holyFamily)) key = 'holy-family';
  else if (k === '01-01') key = 'jan1';
  else if (same(d, n.epiphany)) key = 'epiphany';
  else if (same(d, n.baptismLord)) key = 'baptism';
  else if (d.getMonth() === 11) key = k;
  else if (d < n.epiphany) key = k;
  else key = 'ep-' + d.getDay();
  const ids = massReadings('christmas', key, info.cycle);
  return ids && ids.length ? { ids, key, cycle: info.cycle, sunday: d.getDay() === 0 } : null;
}
const FEAST_NAMES = { xmas: 'The Nativity of the Lord (Christmas)', 'holy-family': 'The Holy Family of Jesus, Mary and Joseph', jan1: 'Mary, the Holy Mother of God', epiphany: 'The Epiphany of the Lord', baptism: 'The Baptism of the Lord', '12-26': 'Saint Stephen, the first martyr', '12-27': 'Saint John, Apostle and Evangelist', '12-28': 'The Holy Innocents' };
export const massDayName = mass => mass && FEAST_NAMES[mass.key] ? t(FEAST_NAMES[mass.key]) : '';

// The explainer for the passage a day's step reads: the reading of that day's Mass from the same book and chapter.
function stepReading(key, cycle, refEn) {
  const ids = massReadings('advent', key, cycle) || [], m = /^(.+?)\s+(\d+)/.exec(refEn || '');
  if (!m) return null;
  return ids.find(id => { const r = reading(id), n = r && /^(.+?)\s+(\d+)/.exec(r.read || r.ref); return n && n[1] === m[1] && n[2] === m[2]; }) || null;
}

const yearKey = y => 'advent-' + y;
const rec = (y, k) => (((state.seasons || {})[yearKey(y)] || {})[k]) || {};
const setRec = (y, k, patch) => {
  state.seasons = Object.assign({}, state.seasons);
  const all = Object.assign({}, state.seasons[yearKey(y)]), r = Object.assign({}, all[k], patch);
  Object.keys(r).forEach(x => { if (r[x] === '' || r[x] == null) delete r[x]; });
  if (Object.keys(r).length) all[k] = r; else delete all[k];
  if (Object.keys(all).length) state.seasons[yearKey(y)] = all; else delete state.seasons[yearKey(y)];
};
const dayRef = (e, cycle) => (e.refs ? e.refs[cycle] : e.ref);
const dayRefEn = (e, cycle) => (e.refs ? (e.refsEn || e.refs)[cycle] : (e.refEn || e.ref));

// ---------- The Advent wreath ----------
// Side view: four candles (violet, violet, rose, violet) in an evergreen ring and the white Christ candle
// in the middle, lit at Christmas. `lit` = how many Advent candles burn.
export function wreath(lit, christ, cls) {
  const C = [{ x: 48, h: 50, c: 'v' }, { x: 92, h: 56, c: 'v' }, { x: 208, h: 50, c: 'r' }, { x: 164, h: 56, c: 'v' }];
  // Candles are lit in the order 1, 2, 3 (rose), 4.
  const order = [0, 1, 2, 3];
  const flame = (x, top, on) => on ? '<g class="wr-flame"><ellipse cx="' + x + '" cy="' + (top - 11) + '" rx="10" ry="14" class="wr-halo"/><path d="M' + x + ' ' + (top - 22) + 'c5 7 7 10 7 14a7 7 0 01-14 0c0-4 2-7 7-14z" class="wr-fire"/><path d="M' + x + ' ' + (top - 13) + 'c2 3 3 4 3 6a3 3 0 01-6 0c0-2 1-3 3-6z" class="wr-core"/></g>' : '';
  const candle = (x, h, c, on) => { const top = 112 - h; return '<rect x="' + (x - 9) + '" y="' + top + '" width="18" height="' + h + '" rx="3" class="wr-c ' + c + (on ? ' on' : '') + '"/><line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + (top - 5) + '" class="wr-wick"/>' + flame(x, top - 3, on); };
  let s = '<svg class="wreath' + (cls ? ' ' + cls : '') + '" viewBox="0 0 256 150" role="img" aria-label="' + esc(t('Advent wreath') + ': ' + lit + ' / 4' + (christ ? ' + ' + t('Christ candle') : '')) + '">';
  s += '<ellipse cx="128" cy="118" rx="118" ry="24" class="wr-ring-back"/>';
  // Back candles, the Christ candle, then the front ones, so the ring overlaps them naturally.
  [1, 3].forEach(i => { s += candle(C[i].x, C[i].h, C[i].c, order.indexOf(i) < lit); });
  s += candle(128, 72, 'w', christ);
  [0, 2].forEach(i => { s += candle(C[i].x, C[i].h, C[i].c, order.indexOf(i) < lit); });
  s += '<path d="M10 118c10 20 60 28 118 28s108-8 118-28c-14 12-60 18-118 18S24 130 10 118z" class="wr-ring"/>';
  for (let k = 0; k < 15; k++) { const a = Math.PI * (k / 14), x = 128 - Math.cos(a) * 112, y = 126 + Math.sin(a) * 16; s += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="11" ry="5" transform="rotate(' + ((k % 2 ? 24 : -24)) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" class="wr-leaf"/>'; }
  [30, 80, 128, 176, 226].forEach((x, k) => { s += '<circle cx="' + x + '" cy="' + (k % 2 ? 140 : 134) + '" r="3.5" class="wr-berry"/>'; });
  return s + '</svg>';
}
const litFor = info => !info ? 0 : info.phase === 'christmas' ? 4 : info.week;

// ---------- The card on Journey ----------
export function todayCard(now = new Date()) {
  const info = adventInfo(now);
  if (!info) return '';
  if (info.phase === 'christmas') {
    const c = A().christmas || {};
    return '<a class="card season-card christmas" href="#/advent">' + wreath(4, true, 'sm') +
      '<span class="sc-body"><span class="eyebrow">' + esc(t('Christmas')) + (info.day <= 12 ? ' · ' + esc(t('Day')) + ' ' + info.day + ' ' + esc(t('of Christmas')) : '') + '</span>' +
      '<h2 class="h3">' + esc(info.day === 1 ? c.title : c.seasonTitle) + '</h2><span class="muted small">' + esc(info.day === 1 ? c.short : c.seasonShort) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
  }
  const e = A().days[info.key];
  if (!e) return '';
  const done = !!rec(info.year, info.key).done, ant = antiphonOn(info.date), cand = A().wreath.candles[info.week - 1] || {};
  return '<a class="card season-card" href="#/advent-day/' + info.key + '">' + wreath(info.week, false, 'sm') +
    '<span class="sc-body"><span class="eyebrow">' + esc(t('Advent')) + ' · ' + esc(t('Day')) + ' ' + info.day + ' ' + esc(t('of')) + ' ' + info.total + '</span>' +
    '<h2 class="h3">' + esc(e.title) + '</h2>' +
    (ant ? '<span class="sc-ant">' + esc(ant.latin) + ' · ' + esc(ant.title) + '</span>' : '<span class="muted small">' + esc(t('Candle of')) + ' ' + esc(cand.name) + '</span>') +
    '<span class="wk-chips">' + [t('Read'), t('Think'), t('Pray'), t('Do')].map(x => '<span>' + esc(x) + '</span>').join('') + (done ? '<span class="ok">' + icon('check') + esc(t('Done')) + '</span>' : '') + '</span></span>' +
    '<span class="chev">' + icon('chevron') + '</span></a>';
}

// ---------- The Advent page ----------
export function hub() {
  const now = new Date(), info = adventInfo(now);
  // Outside Advent, show the coming (or just finished) Advent so it can be read ahead.
  const y = info ? info.year : now.getFullYear();
  const days = adventDays(y), a = A(), lit = litFor(info), christ = !!info && info.phase === 'christmas';
  const doneN = days.filter(x => rec(y, x.key).done).length;
  let html = back('#/journey', t('Journey')) + head(t('Advent') + ' ' + y, t('Advent companion'), a.intro);
  if (!info) html += '<p class="card flat">' + esc(t('Advent begins on')) + ' ' + esc(fmtDate(moveable(y).advent1, { weekday: 'long', month: 'long', day: 'numeric' })) + '. ' + esc(t('You can read ahead.')) + '</p>';

  // Wreath
  const cur = info && info.phase === 'advent' ? a.wreath.candles[info.week - 1] : null;
  html += '<section class="card wreath-card">' + wreath(lit, christ) +
    (cur ? '<div class="eyebrow">' + esc(t('Week')) + ' ' + info.week + ' · ' + esc(t('Candle of')) + ' ' + esc(cur.name) + '</div><h2 class="h3" style="margin:2px 0 6px">' + esc(cur.sign) + '</h2><p style="margin:0 0 10px">' + esc(cur.about) + '</p>' +
      '<p class="prayer-line-big">' + esc(cur.prayer) + '</p>'
      : christ ? '<div class="eyebrow">' + esc(t('Christ candle')) + '</div><p class="prayer-line-big">' + esc(a.wreath.christ.prayer) + '</p>' : '') +
    '<div class="btn-row" style="margin:6px 0 0">' + (info && info.phase === 'advent' ? '<a class="btn glow sm" href="#/advent-day/' + info.key + '">' + icon('flame') + esc(t('Today\'s step')) + '</a>' : '') +
    '<a class="btn ghost sm" href="#/advent-wreath">' + icon('candle') + esc(t('About the wreath')) + '</a></div></section>';

  if (christ && christmasMass(now)) html += '<a class="card row" href="#/readings"><span class="lead">' + icon('book') + '</span><span class="grow"><span class="title">' + esc(t('Today\'s readings, explained simply')) + '</span><span class="sub">' + esc(massDayName(christmasMass(now)) || t('The Christmas season')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
  if (christ) {
    const c = a.christmas;
    html += '<section class="card story-card"><div class="eyebrow">' + esc(t('Christmas')) + '</div><h3>' + esc(c.title) + '</h3>' + c.body.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('') +
      '<div class="btn-row">' + ext(nrsvUrl('Luke 2:1-20'), t('Read in the NRSV')) + '</div></section>' +
      '<div class="section-title"><h2>' + esc(t('Christmas season')) + '</h2></div><div class="card tight">' + c.feasts.map(f => '<div class="cal-item" style="display:block"><strong>' + esc(f.name) + '</strong><div class="small muted">' + esc(f.when) + '</div><div class="small">' + esc(f.about) + '</div></div>').join('') + '</div>';
  }

  // The days
  html += '<div class="section-title"><h2>' + esc(t('Every day of Advent')) + '</h2><span class="small muted">' + doneN + ' / ' + days.length + '</span></div>' +
    '<section class="card"><span class="plan-bar" role="img" aria-label="' + doneN + ' / ' + days.length + '"><span style="width:' + Math.round(doneN / days.length * 100) + '%"></span></span></section>';
  const todayIso = localISO(now);
  [1, 2, 3, 4].forEach(w => {
    const list = days.filter(x => x.week === w);
    if (!list.length) return;
    const cand = a.wreath.candles[w - 1];
    html += '<div class="eyebrow" style="margin:16px 2px 6px">' + esc(t('Week')) + ' ' + w + ' · ' + esc(t('Candle of')) + ' ' + esc(cand.name) + '</div><ol class="day-list">' + list.map(x => {
      const e = a.days[x.key] || {}, on = !!rec(y, x.key).done, here = localISO(x.date) === todayIso, ant = antiphonOn(x.date);
      return '<li><a class="row' + (on ? ' done' : '') + (here ? ' here' : '') + '" href="#/advent-day/' + x.key + '/' + y + '"><span class="lead">' + (on ? icon('check') : '<span class="dn">' + x.date.getDate() + '</span>') + '</span>' +
        '<span class="grow"><span class="eyebrow">' + esc(fmtDate(x.date, { weekday: 'short', month: 'short', day: 'numeric' })) + (here ? ' · ' + esc(t('Today')) : '') + (ant ? ' · ' + esc(ant.latin) : '') + '</span><span class="title">' + esc(e.title) + '</span>' +
        '<span class="sub">' + esc(refShow(dayRef(e, cycleOf(y)))) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>';
    }).join('') + '</ol>';
  });

  // O Antiphons and ways to keep Advent
  html += '<div class="section-title"><h2>' + esc(t('The O Antiphons')) + '</h2><a href="#/antiphons">' + esc(t('All seven')) + '</a></div>' +
    '<a class="card row" href="#/antiphons"><span class="lead">' + icon('sparkle') + '</span><span class="grow"><span class="title">' + esc(t('December 17 to 23')) + '</span><span class="sub">' + esc(a.antiphonsShort) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
  html += '<div class="section-title"><h2>' + esc(t('Ways to keep Advent')) + '</h2></div><div class="card tight">' + a.keep.map((k, i) => acc(k.title, k.body.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join(''), false)).join('') + '</div>';
  if (a.rcia) html += '<div class="section-title"><h2>' + esc(t('Advent on the road to Easter')) + '</h2></div><div class="card">' + a.rcia.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('') + '</div>';
  html += '<div class="section-title"><h2>' + esc(t('Go deeper')) + '</h2></div><ul class="list card tight">' +
    '<li><a class="row" href="#/prayer/st-andrew-novena"><span class="lead">' + icon('candle') + '</span><span class="grow"><span class="title">' + esc(t('The Christmas Novena')) + '</span><span class="sub">' + esc(t('From November 30 to Christmas Eve')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>' +
    '<li><a class="row" href="#/confession"><span class="lead">' + icon('heart') + '</span><span class="grow"><span class="title">' + esc(t('Confession guide')) + '</span><span class="sub">' + esc(t('Many parishes hold a penance service before Christmas')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>' +
    '<li><a class="row" href="#/calendar"><span class="lead">' + icon('calendar') + '</span><span class="grow"><span class="title">' + esc(t('Church calendar')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li></ul>';
  return { html, title: t('Advent companion') };
}

// ---------- One day of Advent ----------
export function day(key, yStr) {
  const now = new Date(), info = adventInfo(now);
  const y = +yStr || (info ? info.year : now.getFullYear()), days = adventDays(y);
  const i = days.findIndex(x => x.key === key), a = A(), e = a.days[key];
  if (i < 0 || !e) return { html: back('#/advent', t('Advent')) + '<p class="empty">' + esc(t('Not found')) + '</p>' };
  const it = days[i], cyc = cycleOf(y), ref = dayRef(e, cyc), refEn = dayRefEn(e, cyc), r = rec(y, key), done = !!r.done;
  const isToday = localISO(it.date) === localISO(now), ant = antiphonOn(it.date), feast = feastOn(it.date), cand = a.wreath.candles[it.week - 1];
  const step = (ic, name, body) => '<section class="card study-step"><div class="step-head"><span class="n">' + icon(ic) + '</span><h2>' + esc(name) + '</h2></div>' + body + '</section>';
  const sunday = it.date.getDay() === 0;
  const yq = yStr ? '/' + y : '';

  let html = back('#/advent', t('Advent companion')) +
    '<header class="page-head"><div class="kicker">' + esc(t('Advent')) + ' · ' + esc(t('Day')) + ' ' + (i + 1) + ' ' + esc(t('of')) + ' ' + days.length + (isToday ? ' · ' + esc(t('Today')) : '') + '</div>' +
    '<div class="day-kind">' + icon('calendar') + esc(fmtDate(it.date)) + '</div><h1>' + esc(e.title) + '</h1>' +
    (sunday ? '<p>' + esc(t(['First', 'Second', 'Third', 'Fourth'][it.week - 1] + ' Sunday of Advent')) + (it.week === 3 ? ' · ' + esc(t('Gaudete Sunday')) : '') + '</p>' : '') + '</header>';
  if (sunday || i === 0) html += '<section class="card wreath-card mini">' + wreath(it.week, false, 'sm') + '<div><div class="eyebrow">' + esc(t('Light the candle of')) + ' ' + esc(cand.name) + '</div><p style="margin:2px 0 0">' + esc(cand.prayer) + '</p></div></section>';
  if (ant) html += antiphonCard(ant, true);
  if (feast) html += '<section class="card reason-card"><div class="eyebrow">' + esc(t('Also today')) + (feast.moved ? ' · ' + esc(t('moved from December 8')) : '') + '</div><h3>' + esc(feast.name) + '</h3><p style="margin:0">' + esc(feast.about) + '</p>' + (feast.saint ? '<div class="btn-row" style="margin:8px 0 0"><a class="btn ghost sm" href="#/saint/' + esc(feast.saint) + '">' + icon('star') + esc(t('About this saint')) + '</a></div>' : '') + '</section>';

  html += step('book', t('Read'), '<p class="small muted" style="margin:0 0 6px"><strong>' + esc(refShow(ref)) + '</strong>' + (e.refs ? ' · ' + esc(t('Sunday Gospel, Year')) + ' ' + cyc : '') + '</p>' +
    '<div id="aread"><p class="muted">' + esc(t('Opening…')) + '</p></div>' +
    '<div class="btn-row" style="margin:10px 0 0">' + listenButton('alisten', t('Listen'), 'soft sm') + ext(nrsvUrl(refEn), t('Read in the NRSV')) + '</div>');
  const main = stepReading(key, cyc, refEn);
  if (main) html += explainCard(main, { open: true, readLink: false });
  html += step('sparkle', t('Think'), '<p style="margin:0 0 10px">' + esc(e.think) + '</p>' +
    '<label class="field" style="margin:0"><span>' + esc(e.journal) + ' <span class="saved-hint" id="asaved"></span></span><textarea id="anote" placeholder="' + esc(t('A few honest lines are enough.')) + '">' + esc(r.note || '') + '</textarea></label>' +
    '<p class="small muted" style="margin:6px 0 0">' + esc(t('Saved only on this device.')) + '</p>');
  let pray = '<p class="prayer-line-big">' + esc(e.pray) + '</p>';
  if (e.prayer) { const p = byId(data.prayers, e.prayer); if (p) pray += '<a class="btn ghost sm" href="#/prayer/' + p.id + '">' + icon('candle') + esc(t('Then pray')) + ': ' + esc(p.title) + '</a>'; }
  html += step('candle', t('Pray'), pray);
  html += step('check', t('Do'), '<p style="margin:0">' + esc(e.do) + '</p>');

  const mass = adventMass(it.date), others = mass ? mass.ids.filter(id => id !== main) : [];
  if (others.length) html += '<div class="section-title"><h2>' + esc(mass.feast ? t('At Mass today: the Immaculate Conception') : sunday ? t('At Mass this Sunday') : t('At Mass today')) + '</h2></div>' +
    '<p class="small muted" style="margin:-4px 2px 8px">' + esc(t('The other readings of the day, explained simply.')) + '</p>' + others.map(id => explainCard(id)).join('');
  html += '<ul class="list card tight" style="margin-top:14px">' +
    '<li><a class="row" href="' + esc(readingsUrl(it.date)) + '" target="_blank" rel="noopener"><span class="lead">' + icon('church') + '</span><span class="grow"><span class="title">' + esc(sunday ? t('This Sunday\'s Mass readings for Canada') : t('Today\'s Mass readings for Canada')) + '</span><span class="sub">' + esc(t('From the Canadian Lectionary, on Living with Christ')) + '</span></span><span class="chev">' + icon('external') + '</span></a></li></ul>';

  html += '<div class="btn-row" style="justify-content:center;margin-top:16px"><button class="btn ' + (done ? 'ok' : 'glow') + '" id="adone" aria-pressed="' + done + '">' + (done ? icon('check') + esc(t('Done')) + ' · ' + esc(fmtDate(parseISO(r.done), { month: 'short', day: 'numeric' })) : icon('flame') + esc(t('I did today\'s step'))) + '</button></div>' +
    '<div class="study-nav">' + (i > 0 ? '<a class="btn ghost sm" href="#/advent-day/' + days[i - 1].key + yq + '">' + icon('back') + esc(fmtDate(days[i - 1].date, { month: 'short', day: 'numeric' })) + '</a>' : '<span></span>') +
    (i < days.length - 1 ? '<a class="btn ghost sm" href="#/advent-day/' + days[i + 1].key + yq + '">' + esc(fmtDate(days[i + 1].date, { month: 'short', day: 'numeric' })) + icon('chevron') + '</a>' : '<a class="btn ghost sm" href="#/advent">' + esc(t('Advent companion')) + icon('chevron') + '</a>') + '</div>';

  return {
    html, title: e.title,
    bind(root) {
      let said = [];
      passage(refEn, e.dr).then(p => {
        const el = root.querySelector('#aread'); if (!el) return;
        el.innerHTML = (!p.fa && isRTL() ? '<p class="small muted" style="margin:0 0 4px">' + esc(t('This book is not in the Old Persian Version, so it is shown in English from the Douay-Rheims.')) + '</p><div dir="ltr" lang="en">' + p.html + '</div>' : p.html) + '<p class="small muted" style="margin:6px 0 0">' + esc(p.fa ? t('Old Persian Version (1895), public domain.') : t('Douay-Rheims Bible, public domain.')) + '</p>';
        said = [refShow(ref) + '.', ...p.said];
      }).catch(() => { const el = root.querySelector('#aread'); if (el) el.innerHTML = '<p>' + esc(t('This reading needs the internet the first time. Open it in your Bible, or connect once.')) + '</p>'; });
      bindListen(root, 'alisten', () => said);
      bindExplain(root);
      const ta = root.querySelector('#anote'); let timer;
      ta.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { setRec(y, key, { note: ta.value.trim() ? ta.value : '', prompt: e.journal }); save(); root.querySelector('#asaved').textContent = t('Saved'); }, 400); };
      root.querySelector('#adone').onclick = () => {
        const on = !rec(y, key).done;
        setRec(y, key, { done: on ? localISO(new Date()) : '' }); save();
        if (on) toast(days.every(x => rec(y, x.key).done) ? t('Every day of Advent! Come, Lord Jesus.') : t('Well done'));
        rerender();
      };
    }
  };
}

function antiphonCard(x, today) {
  return '<section class="card antiphon' + (today ? ' today' : '') + '"><div class="eyebrow">' + esc(t('O Antiphon')) + ' · ' + esc(fmtDate(parseISO('2026-' + x.date), { month: 'long', day: 'numeric' })) + '</div>' +
    '<h3><span class="latin" lang="la" dir="ltr">' + esc(x.latin) + '</span> · ' + esc(x.title) + '</h3>' +
    '<p class="prayer-line-big">' + esc(x.text) + '</p><p class="small" style="margin:0 0 6px">' + esc(x.meaning) + '</p>' +
    '<p class="small muted" style="margin:0">' + esc(refShow(x.ref)) + '</p></section>';
}

// ---------- The O Antiphons ----------
export function antiphons() {
  const a = A(), now = new Date(), k = md(now);
  let html = back('#/advent', t('Advent companion')) + head(t('Advent'), t('The O Antiphons'), a.antiphonsIntro);
  html += a.antiphons.map(x => antiphonCard(x, x.date === k)).join('');
  html += '<section class="card"><div class="eyebrow">' + esc(t('A hidden message')) + '</div><p style="margin:0">' + esc(a.antiphonsSecret) + '</p></section>';
  return { html, title: t('The O Antiphons') };
}

// ---------- About the wreath ----------
export function wreathPage() {
  const w = A().wreath, info = adventInfo(), lit = litFor(info);
  let html = back('#/advent', t('Advent companion')) + head(t('Advent'), t('The Advent wreath'), w.about) +
    '<section class="card wreath-card">' + wreath(lit, !!info && info.phase === 'christmas') + '</section>';
  html += '<div class="section-title"><h2>' + esc(t('The candles')) + '</h2></div><div class="card tight">' +
    w.candles.map((c, i) => '<div class="cal-item" style="display:block"><span class="eyebrow">' + esc(t('Week')) + ' ' + (i + 1) + ' · ' + esc(c.colour) + '</span><div><strong>' + esc(c.name) + '</strong> · ' + esc(c.sign) + '</div><div class="small">' + esc(c.about) + '</div><div class="small muted" style="margin-top:4px">' + esc(c.prayer) + '</div></div>').join('') +
    '<div class="cal-item" style="display:block"><span class="eyebrow">' + esc(t('Christmas')) + ' · ' + esc(w.christ.colour) + '</span><div><strong>' + esc(w.christ.name) + '</strong></div><div class="small">' + esc(w.christ.about) + '</div><div class="small muted" style="margin-top:4px">' + esc(w.christ.prayer) + '</div></div></div>';
  html += '<div class="section-title"><h2>' + esc(t('Blessing the wreath at home')) + '</h2></div><div class="card">' + w.blessing.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('') + '</div>';
  html += '<div class="section-title"><h2>' + esc(t('Each evening')) + '</h2></div><ol class="card qs" style="padding-inline-start:34px">' + w.evening.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>';
  return { html, title: t('The Advent wreath') };
}

// =====================================================================================
// Lent: Ash Wednesday to Holy Saturday, with prayer, fasting and almsgiving marked each day.
// Day keys: 'a-3'..'a-6' for Ash Wednesday to Saturday, 'w1-0'..'w5-6' for the five weeks,
// 'h-0'..'h-6' for Holy Week (Palm Sunday to Holy Saturday). Content: content/en/lent.json.
// =====================================================================================
const L = () => data.lent || { days: {}, pillars: [], rules: { items: [] }, rites: [], triduum: [] };
const lentKey = y => 'lent-' + y;
const lrec = (y, k) => (((state.seasons || {})[lentKey(y)] || {})[k]) || {};
const lset = (y, k, patch) => {
  state.seasons = Object.assign({}, state.seasons);
  const all = Object.assign({}, state.seasons[lentKey(y)]), r = Object.assign({}, all[k], patch);
  Object.keys(r).forEach(x => { if (r[x] === '' || r[x] == null || r[x] === false) delete r[x]; });
  if (Object.keys(r).length) all[k] = r; else delete all[k];
  if (Object.keys(all).length) state.seasons[lentKey(y)] = all; else delete state.seasons[lentKey(y)];
};
function lentKeyOf(d, ash) {
  const diff = Math.round((d - ash) / 864e5);
  if (diff < 4) return 'a-' + (3 + diff);
  const w = Math.floor((diff - 4) / 7) + 1;
  return w >= 6 ? 'h-' + d.getDay() : 'w' + w + '-' + d.getDay();
}
const weekOfKey = k => k[0] === 'a' ? 0 : k[0] === 'h' ? 6 : +k[1];
// Every day of Lent in year y, with its date and its place in the forty days (Sundays are not counted).
export function lentDays(y) {
  const m = moveable(y), out = [];
  let n = 0;
  for (let d = m.ashWednesday; d <= m.holySaturday; d = addDays(d, 1)) {
    const k = lentKeyOf(d, m.ashWednesday);
    if (d.getDay() !== 0) n++;
    out.push({ date: d, key: k, week: weekOfKey(k), n: d.getDay() === 0 ? 0 : n });
  }
  return out;
}
export function lentInfo(now = new Date()) {
  const d = midnight(now), y = d.getFullYear(), m = moveable(y);
  if (d >= m.easter && d <= m.divineMercy) return { phase: 'easter', year: y, date: d, day: Math.round((d - m.easter) / 864e5) + 1 };
  if (d < m.ashWednesday || d > m.holySaturday) return null;
  const days = lentDays(y), it = days.find(x => localISO(x.date) === localISO(d));
  return { phase: 'lent', year: y, date: d, key: it.key, week: it.week, n: it.n, index: days.indexOf(it) + 1, total: days.length, triduum: d >= m.holyThursday };
}
const weekName = w => w === 0 ? t('Ash Wednesday and the days after') : w === 6 ? t('Holy Week') : t('Week') + ' ' + w;
const pillarsDone = r => ['p', 'f', 'g'].filter(x => r[x]).length;

export function lentCard(now = new Date()) {
  const info = lentInfo(now);
  if (!info) return '';
  if (info.phase === 'easter') {
    const e = L().easter || {};
    return '<a class="card season-card easter" href="#/lent"><span class="sc-icon">' + icon('sun') + '</span><span class="sc-body"><span class="eyebrow">' + esc(t('Easter')) + ' · ' + esc(t('Day')) + ' ' + info.day + ' ' + esc(t('of the Octave')) + '</span>' +
      '<h2 class="h3">' + esc(e.title) + '</h2><span class="muted small">' + esc(e.short) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
  }
  const e = L().days[info.key];
  if (!e) return '';
  const r = lrec(info.year, info.key);
  return '<a class="card season-card lent" href="#/lent-day/' + info.key + '"><span class="sc-icon">' + lentMark(info) + '</span>' +
    '<span class="sc-body"><span class="eyebrow">' + esc(info.triduum ? t('The Triduum') : t('Lent')) + ' · ' + (info.n ? esc(t('Day')) + ' ' + info.n + ' ' + esc(t('of')) + ' 40' : esc(t('Sunday'))) + ' · ' + esc(weekName(info.week)) + '</span>' +
    '<h2 class="h3">' + esc(e.title) + '</h2>' +
    '<span class="wk-chips">' + L().pillars.map(p => '<span class="' + (r[p.id] ? 'ok' : '') + '">' + (r[p.id] ? icon('check') : '') + esc(p.name) + '</span>').join('') + '</span></span>' +
    '<span class="chev">' + icon('chevron') + '</span></a>';
}
// A small sign for the card: the day's number inside a violet circle (a cross on Sundays and in the Triduum).
function lentMark(info) {
  const inner = info.n && !info.triduum ? '<text x="32" y="39" text-anchor="middle" class="lm-n">' + info.n + '</text>' : '<path d="M32 14v36M22 26h20" class="lm-x"/>';
  const pct = Math.min(1, (info.index || 0) / (info.total || 46)), c = 2 * Math.PI * 27;
  return '<svg class="lent-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" class="lm-track"/><circle cx="32" cy="32" r="27" class="lm-bar" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '" transform="rotate(-90 32 32)"/>' + inner + '</svg>';
}

function lentGrid(y, days, today) {
  return '<div class="lent-grid" role="list">' + days.map(x => {
    const r = lrec(y, x.key), n = pillarsDone(r), here = localISO(x.date) === today;
    return '<a role="listitem" href="#/lent-day/' + x.key + '/' + y + '" class="lg-cell lv' + n + (x.n ? '' : ' sun') + (here ? ' here' : '') + '" title="' + esc(fmtDate(x.date, { month: 'short', day: 'numeric' })) + '" aria-label="' + esc(fmtDate(x.date, { month: 'short', day: 'numeric' }) + ': ' + n + ' / 3') + '">' + (x.n ? x.n : '✝') + '</a>';
  }).join('') + '</div>';
}

export function lentHub() {
  const now = new Date(), info = lentInfo(now);
  // Before Lent (or after Easter week) show this year's Lent if it is still ahead, else next year's.
  const y = info ? info.year : lentHubYear(now);
  const l = L(), days = lentDays(y), m = moveable(y), today = localISO(now);
  const done = days.filter(x => pillarsDone(lrec(y, x.key)) > 0).length;
  let html = back('#/journey', t('Journey')) + head(t('Lent') + ' ' + y, t('Lent companion'), l.intro);
  if (!info || info.phase === 'easter') html += info ? '' : '<p class="card flat">' + esc(t('Lent begins on Ash Wednesday,')) + ' ' + esc(fmtDate(m.ashWednesday, { weekday: 'long', month: 'long', day: 'numeric' })) + '. ' + esc(t('You can read ahead.')) + '</p>';
  if (info && info.phase === 'easter') {
    const e = l.easter;
    html += '<section class="card story-card"><div class="eyebrow">' + esc(t('Easter')) + '</div><h3>' + esc(e.title) + '</h3>' + e.body.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('') + '<div class="btn-row">' + ext(nrsvUrl('Luke 24:1-35'), t('Read in the NRSV')) + '</div></section>';
  }
  if (info && info.phase === 'lent') html += '<div class="btn-row" style="margin:0 0 12px"><a class="btn glow" href="#/lent-day/' + info.key + '">' + icon('flame') + esc(t('Today\'s step')) + '</a></div>';

  // My promises
  const pr = lrec(y, '_promises');
  html += '<div class="section-title"><h2>' + esc(t('My Lenten promises')) + '</h2><span class="saved-hint" id="prsaved"></span></div><section class="card">' +
    l.pillars.map(p => '<label class="field" style="margin:0 0 12px"><span class="pillar-h">' + icon(p.icon) + '<strong>' + esc(p.name) + '</strong></span><span class="small muted" style="display:block;margin:2px 0 6px">' + esc(p.about) + '</span><textarea data-pr="' + p.id + '" style="min-height:64px" placeholder="' + esc(p.ask) + '">' + esc(pr[p.id] || '') + '</textarea></label>').join('') +
    '<p class="small muted" style="margin:0">' + esc(t('Keep them small and concrete. Saved only on this device.')) + '</p></section>';

  // Tracker
  html += '<div class="section-title"><h2>' + esc(t('My forty days')) + '</h2><span class="small muted">' + done + ' / ' + days.length + '</span></div><section class="card">' + lentGrid(y, days, today) +
    '<p class="small muted" style="margin:10px 0 0">' + esc(t('Each day fills in as you mark prayer, fasting and almsgiving. ✝ marks the Sundays, which are not counted in the forty days: every Sunday is a little Easter.')) + '</p></section>';

  // The days
  html += '<div class="section-title"><h2>' + esc(t('Every day of Lent')) + '</h2></div>';
  [0, 1, 2, 3, 4, 5, 6].forEach(w => {
    const list = days.filter(x => x.week === w);
    html += '<div class="eyebrow" style="margin:16px 2px 6px">' + esc(weekName(w)) + '</div><ol class="day-list">' + list.map(x => {
      const e = l.days[x.key] || {}, r = lrec(y, x.key), n = pillarsDone(r), here = localISO(x.date) === today;
      return '<li><a class="row' + (n === 3 ? ' done' : '') + (here ? ' here' : '') + '" href="#/lent-day/' + x.key + '/' + y + '"><span class="lead">' + (n === 3 ? icon('check') : '<span class="dn">' + x.date.getDate() + '</span>') + '</span>' +
        '<span class="grow"><span class="eyebrow">' + esc(fmtDate(x.date, { weekday: 'short', month: 'short', day: 'numeric' })) + (here ? ' · ' + esc(t('Today')) : '') + (n && n < 3 ? ' · ' + n + '/3' : '') + '</span><span class="title">' + esc(e.title) + '</span>' +
        '<span class="sub">' + esc(refShow(e.refs ? e.refs[cycleOf(y - 1)] : e.ref)) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>';
    }).join('') + '</ol>';
  });

  html += '<div class="section-title"><h2>' + esc(t('Lent in Canada: the Church\'s practices')) + '</h2></div><p class="small muted" style="margin:-4px 2px 8px">' + esc(l.rules.intro) + '</p><div class="card tight">' +
    l.rules.items.map(r => acc(r.title, '<p>' + esc(r.body) + '</p>', false)).join('') + '</div>';
  html += '<div class="section-title"><h2>' + esc(t('Lent for the elect')) + '</h2></div><div class="card">' + l.rcia.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('') + '</div>' +
    '<div class="card tight">' + l.rites.map(r => '<div class="cal-item" style="display:block"><span class="eyebrow">' + esc(r.when) + '</span><div><strong>' + esc(r.name) + '</strong></div><div class="small">' + esc(r.about) + '</div></div>').join('') + '</div>';
  html += '<div class="section-title"><h2>' + esc(t('The Triduum')) + '</h2></div><div class="card tight">' +
    l.triduum.map((r, i) => '<div class="cal-item" style="display:block"><span class="eyebrow">' + esc(fmtDate([m.holyThursday, m.goodFriday, m.holySaturday][i], { weekday: 'long', month: 'long', day: 'numeric' })) + '</span><div><strong>' + esc(r.name) + '</strong></div><div class="small">' + esc(r.about) + '</div></div>').join('') + '</div>';
  html += '<div class="section-title"><h2>' + esc(t('Go deeper')) + '</h2></div><ul class="list card tight">' +
    '<li><a class="row" href="#/stations"><span class="lead">' + icon('candle') + '</span><span class="grow"><span class="title">' + esc(t('Stations of the Cross')) + '</span><span class="sub">' + esc(t('Walk with Jesus to the cross')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>' +
    '<li><a class="row" href="#/confession"><span class="lead">' + icon('heart') + '</span><span class="grow"><span class="title">' + esc(t('Confession guide')) + '</span><span class="sub">' + esc(t('Steps and examination of conscience')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>' +
    '<li><a class="row" href="#/examen"><span class="lead">' + icon('moon') + '</span><span class="grow"><span class="title">' + esc(t('Evening Examen')) + '</span><span class="sub">' + esc(t('Five minutes at bedtime')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>' +
    '<li><a class="row" href="#/rites"><span class="lead">' + icon('road') + '</span><span class="grow"><span class="title">' + esc(t('The rites ahead')) + '</span><span class="sub">' + esc(t('to the Easter Vigil')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li></ul>';
  return {
    html, title: t('Lent companion'),
    bind(root) {
      let timer;
      root.querySelectorAll('[data-pr]').forEach(ta => ta.oninput = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const v = {}; root.querySelectorAll('[data-pr]').forEach(x => { v[x.dataset.pr] = x.value.trim() ? x.value : ''; });
          lset(y, '_promises', v); save(); root.querySelector('#prsaved').textContent = t('Saved');
        }, 400);
      });
    }
  };
}

export function lentDay(key, yStr) {
  const now = new Date(), info = lentInfo(now);
  const y = +yStr || (info && info.phase === 'lent' ? info.year : lentHubYear(now)), days = lentDays(y);
  const i = days.findIndex(x => x.key === key), l = L(), e = l.days[key];
  if (i < 0 || !e) return { html: back('#/lent', t('Lent')) + '<p class="empty">' + esc(t('Not found')) + '</p>' };
  const it = days[i], cyc = cycleOf(y - 1), ref = e.refs ? e.refs[cyc] : e.ref, refEn = e.refs ? e.refs[cyc] : (e.refEn || e.ref), r = lrec(y, key);
  const isToday = localISO(it.date) === localISO(now), pr = lrec(y, '_promises'), yq = yStr ? '/' + y : '';
  const step = (ic, name, body) => '<section class="card study-step"><div class="step-head"><span class="n">' + icon(ic) + '</span><h2>' + esc(name) + '</h2></div>' + body + '</section>';
  const sundayName = it.date.getDay() === 0 ? (it.week === 6 ? t('Palm Sunday of the Passion of the Lord') : t(['First', 'Second', 'Third', 'Fourth', 'Fifth'][it.week - 1] + ' Sunday of Lent') + (it.week === 4 ? ' · ' + t('Laetare Sunday') : '')) : key === 'a-3' ? t('Ash Wednesday') : key === 'h-4' ? t('Holy Thursday') : key === 'h-5' ? t('Good Friday') : key === 'h-6' ? t('Holy Saturday') : '';

  let html = back('#/lent', t('Lent companion')) +
    '<header class="page-head"><div class="kicker">' + esc(t('Lent')) + ' · ' + (it.n ? esc(t('Day')) + ' ' + it.n + ' ' + esc(t('of')) + ' 40' : esc(t('Sunday'))) + (isToday ? ' · ' + esc(t('Today')) : '') + '</div>' +
    '<div class="day-kind">' + icon('calendar') + esc(fmtDate(it.date)) + '</div><h1>' + esc(e.title) + '</h1>' + (sundayName ? '<p>' + esc(sundayName) + '</p>' : '') + '</header>';

  html += step('book', t('Read'), '<p class="small muted" style="margin:0 0 6px"><strong>' + esc(refShow(ref)) + '</strong>' + (e.refs ? ' · ' + esc(t('Sunday Gospel, Year')) + ' ' + cyc : '') + '</p>' +
    '<div id="lread"><p class="muted">' + esc(t('Opening…')) + '</p></div>' +
    '<div class="btn-row" style="margin:10px 0 0">' + listenButton('llisten', t('Listen'), 'soft sm') + ext(nrsvUrl(refEn), t('Read in the NRSV')) + '</div>');
  html += step('sparkle', t('Think'), '<p style="margin:0 0 10px">' + esc(e.think) + '</p>' +
    '<label class="field" style="margin:0"><span>' + esc(e.journal) + ' <span class="saved-hint" id="lsaved"></span></span><textarea id="lnote" placeholder="' + esc(t('A few honest lines are enough.')) + '">' + esc(r.note || '') + '</textarea></label>' +
    '<p class="small muted" style="margin:6px 0 0">' + esc(t('Saved only on this device.')) + '</p>');
  let pray = '<p class="prayer-line-big">' + esc(e.pray) + '</p>';
  if (e.prayer) { const p = byId(data.prayers, e.prayer); if (p) pray += '<a class="btn ghost sm" href="#/prayer/' + p.id + '">' + icon('candle') + esc(t('Then pray')) + ': ' + esc(p.title) + '</a>'; }
  html += step('candle', t('Pray'), pray);
  html += step('check', t('Do'), '<p style="margin:0">' + esc(e.do) + '</p>');
  const rz = e.reasonId && data.reason && byId(data.reason.topics, e.reasonId);
  if (rz) html += '<a class="card row" href="#/reason/' + rz.id + '"><span class="lead">' + icon('question') + '</span><span class="grow"><span class="eyebrow">' + esc(t('Faith and reason')) + '</span><span class="title">' + esc(rz.q) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';

  // The three practices for this day
  html += '<div class="section-title"><h2>' + esc(t('Today I kept')) + '</h2></div><section class="card pillars">' + l.pillars.map(p =>
    '<button class="pillar' + (r[p.id] ? ' on' : '') + '" data-pl="' + p.id + '" aria-pressed="' + !!r[p.id] + '">' + icon(r[p.id] ? 'check' : p.icon) + '<span><strong>' + esc(p.name) + '</strong>' + (pr[p.id] ? '<span class="small">' + esc(pr[p.id].split('\n')[0]) + '</span>' : '') + '</span></button>').join('') +
    (pr.p || pr.f || pr.g ? '' : '<p class="small muted" style="margin:4px 0 0"><a href="#/lent">' + esc(t('Write your Lenten promises')) + '</a></p>') + '</section>';

  html += '<ul class="list card tight" style="margin-top:14px">' +
    '<li><a class="row" href="' + esc(readingsUrl(it.date)) + '" target="_blank" rel="noopener"><span class="lead">' + icon('church') + '</span><span class="grow"><span class="title">' + esc(t('Today\'s Mass readings for Canada')) + '</span><span class="sub">' + esc(t('From the Canadian Lectionary, on Living with Christ')) + '</span></span><span class="chev">' + icon('external') + '</span></a></li>' +
    (it.date.getDay() === 5 ? '<li><a class="row" href="#/stations"><span class="lead">' + icon('candle') + '</span><span class="grow"><span class="title">' + esc(t('Stations of the Cross')) + '</span><span class="sub">' + esc(t('Walk with Jesus to the cross')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>' : '') + '</ul>';

  html += '<div class="study-nav">' + (i > 0 ? '<a class="btn ghost sm" href="#/lent-day/' + days[i - 1].key + yq + '">' + icon('back') + esc(fmtDate(days[i - 1].date, { month: 'short', day: 'numeric' })) + '</a>' : '<span></span>') +
    (i < days.length - 1 ? '<a class="btn ghost sm" href="#/lent-day/' + days[i + 1].key + yq + '">' + esc(fmtDate(days[i + 1].date, { month: 'short', day: 'numeric' })) + icon('chevron') + '</a>' : '<a class="btn ghost sm" href="#/rites">' + esc(t('The Easter Vigil')) + icon('chevron') + '</a>') + '</div>';

  return {
    html, title: e.title,
    bind(root) {
      let said = [];
      passage(refEn, e.dr).then(p => {
        const el = root.querySelector('#lread'); if (!el) return;
        el.innerHTML = (!p.fa && isRTL() ? '<p class="small muted" style="margin:0 0 4px">' + esc(t('This book is not in the Old Persian Version, so it is shown in English from the Douay-Rheims.')) + '</p><div dir="ltr" lang="en">' + p.html + '</div>' : p.html) + '<p class="small muted" style="margin:6px 0 0">' + esc(p.fa ? t('Old Persian Version (1895), public domain.') : t('Douay-Rheims Bible, public domain.')) + '</p>';
        said = [refShow(ref) + '.', ...p.said];
      }).catch(() => { const el = root.querySelector('#lread'); if (el) el.innerHTML = '<p>' + esc(t('This reading needs the internet the first time. Open it in your Bible, or connect once.')) + '</p>'; });
      bindListen(root, 'llisten', () => said);
      const ta = root.querySelector('#lnote'); let timer;
      ta.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { lset(y, key, { note: ta.value.trim() ? ta.value : '', prompt: e.journal }); save(); root.querySelector('#lsaved').textContent = t('Saved'); }, 400); };
      root.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => {
        const k = b.dataset.pl, on = !lrec(y, key)[k];
        lset(y, key, { [k]: on ? 1 : '' }); save();
        if (on && pillarsDone(lrec(y, key)) === 3) toast(t('Prayer, fasting and almsgiving: all three today.'));
        rerender();
      });
    }
  };
}
const lentHubYear = now => midnight(now) <= moveable(now.getFullYear()).holySaturday ? now.getFullYear() : now.getFullYear() + 1;
