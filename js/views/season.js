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

// ---------- The card on Today ----------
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
  let html = back('#/', t('Today')) + head(t('Advent') + ' ' + y, t('Advent companion'), a.intro);
  if (!info) html += '<p class="card flat">' + esc(t('Advent begins on')) + ' ' + esc(fmtDate(moveable(y).advent1, { weekday: 'long', month: 'long', day: 'numeric' })) + '. ' + esc(t('You can read ahead.')) + '</p>';

  // Wreath
  const cur = info && info.phase === 'advent' ? a.wreath.candles[info.week - 1] : null;
  html += '<section class="card wreath-card">' + wreath(lit, christ) +
    (cur ? '<div class="eyebrow">' + esc(t('Week')) + ' ' + info.week + ' · ' + esc(t('Candle of')) + ' ' + esc(cur.name) + '</div><h2 class="h3" style="margin:2px 0 6px">' + esc(cur.sign) + '</h2><p style="margin:0 0 10px">' + esc(cur.about) + '</p>' +
      '<p class="prayer-line-big">' + esc(cur.prayer) + '</p>'
      : christ ? '<div class="eyebrow">' + esc(t('Christ candle')) + '</div><p class="prayer-line-big">' + esc(a.wreath.christ.prayer) + '</p>' : '') +
    '<div class="btn-row" style="margin:6px 0 0">' + (info && info.phase === 'advent' ? '<a class="btn glow sm" href="#/advent-day/' + info.key + '">' + icon('flame') + esc(t('Today\'s step')) + '</a>' : '') +
    '<a class="btn ghost sm" href="#/advent-wreath">' + icon('candle') + esc(t('About the wreath')) + '</a></div></section>';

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
  html += step('sparkle', t('Think'), '<p style="margin:0 0 10px">' + esc(e.think) + '</p>' +
    '<label class="field" style="margin:0"><span>' + esc(e.journal) + ' <span class="saved-hint" id="asaved"></span></span><textarea id="anote" placeholder="' + esc(t('A few honest lines are enough.')) + '">' + esc(r.note || '') + '</textarea></label>' +
    '<p class="small muted" style="margin:6px 0 0">' + esc(t('Saved only on this device.')) + '</p>');
  let pray = '<p class="prayer-line-big">' + esc(e.pray) + '</p>';
  if (e.prayer) { const p = byId(data.prayers, e.prayer); if (p) pray += '<a class="btn ghost sm" href="#/prayer/' + p.id + '">' + icon('candle') + esc(t('Then pray')) + ': ' + esc(p.title) + '</a>'; }
  html += step('candle', t('Pray'), pray);
  html += step('check', t('Do'), '<p style="margin:0">' + esc(e.do) + '</p>');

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
