import { data, byId, mySaint } from '../data.js';
import { state, save, localISO } from '../store.js';
import { icon } from '../icons.js';
import { esc, t, toast, back, head, tile, row, acc, fmtDate, locale } from '../ui.js';
import { refLink } from '../explain.js';
import { season, seasonColor, upcoming } from '../liturgy.js';
import { canSpeak, listenButton, bindListen } from '../speech.js';
import { practiceHtml } from './pray.js';

const rerender = () => document.dispatchEvent(new Event('heartward:render'));

export function view() {
  const S = data.sacraments;
  let html = head('', t('Sacraments'), S.intro) +
    '<div class="tiles">' + tile('#/mass', 'church', t('Mass guide'), t('Each part, and when to sit, stand or kneel')) +
    tile('#/confession', 'heart', t('Confession guide'), t('Steps and examination of conscience')) + '</div>';
  S.groups.forEach(g => {
    html += '<div class="section-title"><h2>' + esc(g.title) + '</h2></div><ul class="list card tight">' +
      S.sacraments.filter(x => x.group === g.id).map(x => row('#/sacrament/' + x.id, SACRAMENT_ICON[x.id] || 'dove', x.title, x.short)).join('') + '</ul>';
  });
  return { html, title: t('Sacraments') };
}
const SACRAMENT_ICON = { baptism: 'dove', confirmation: 'flame', eucharist: 'church', reconciliation: 'heart', anointing: 'hands', orders: 'book', matrimony: 'people' };

// One sacrament: what it is, its sign, who celebrates and receives it, what it gives and how it is celebrated.
const GUIDES = {
  eucharist: [['#/mass', 'church', 'Mass guide', 'Each part, and when to sit, stand or kneel'], ['#/mass-people', 'people', 'The people\'s parts', ''], ['#/mass-at/1', 'church', 'At Mass', '']],
  reconciliation: [['#/confession', 'heart', 'Confession guide', 'Steps and examination of conscience'], ['#/first-confession', 'check', 'First Confession', 'Prepare step by step']]
};
export function sacrament(id) {
  const S = data.sacraments, x = byId(S.sacraments, id);
  if (!x) return { html: back('#/sacraments', t('Sacraments')) + '<p class="empty">' + esc(t('Not found')) + '</p>' };
  const g = byId(S.groups, x.group) || {};
  const fact = (label, text) => text ? '<div><dt>' + esc(t(label)) + '</dt><dd>' + esc(text) + '</dd></div>' : '';
  let html = back('#/sacraments', t('Sacraments')) + head(g.title, x.title, x.short) +
    (x.aka ? '<p class="small muted" style="margin:-4px 0 12px">' + esc(t('Also called')) + ': ' + esc(x.aka) + '</p>' : '') +
    '<div class="reading">' + x.about.map(p => '<p>' + esc(p) + '</p>').join('') + '</div>' +
    '<dl class="card facts">' + fact('The sign', x.sign) + fact('Who celebrates it', x.minister) + fact('Who receives it', x.who) + '</dl>' +
    '<div class="section-title"><h2>' + esc(t('What it gives')) + '</h2></div><ul class="card gives">' + x.gives.map(v => '<li>' + esc(v) + '</li>').join('') + '</ul>' +
    '<div class="section-title"><h2>' + esc(t('How it is celebrated')) + '</h2></div><ol class="card steps">' + x.celebration.map(v => '<li>' + esc(v) + '</li>').join('') + '</ol>';
  if (GUIDES[id]) html += '<ul class="list card tight" style="margin-top:12px">' + GUIDES[id].map(([h, ic, title, sub]) => row(h, ic, t(title), sub ? t(sub) : '')).join('') + '</ul>';
  if (x.rcia) html += '<div class="reflection"><div class="eyebrow">' + esc(t('In RCIA')) + '</div><p>' + esc(x.rcia) + '</p></div>';
  html += '<div class="section-title"><h2>' + esc(t('In the Bible')) + '</h2></div><div class="ref-chips">' + x.scripture.map(refLink).join('') + '</div>' +
    (x.ccc ? '<p class="small muted" style="margin-top:14px">' + esc(x.ccc) + '</p>' : '');
  return { html, title: x.title };
}

export function questions() {
  let html = back('#/journey', t('Journey')) + head(t('Questions'), t('Common questions'), t('Questions people often ask when starting the journey. Bring yours to your catechist or sponsor too.')) +
    '<div class="search-wrap">' + icon('search') + '<input type="search" id="q" placeholder="' + esc(t('Search questions')) + '" aria-label="' + esc(t('Search questions')) + '"></div>' +
    '<div class="card tight" id="qa">' + data.faq.map(f => '<div data-text="' + esc((f.q + ' ' + f.a).toLowerCase()) + '">' + acc(f.q, '<p style="margin:0">' + esc(f.a) + '</p>') + '</div>').join('') + '</div>' +
    '<p class="empty" id="qa-empty" hidden>' + esc(t('No questions match. Try another word.')) + '</p>';
  return {
    html, title: t('Questions'),
    bind(root) {
      root.querySelector('#q').oninput = e => {
        const term = e.target.value.trim().toLowerCase(); let n = 0;
        root.querySelectorAll('#qa > div').forEach(d => { const m = !term || d.dataset.text.includes(term); d.hidden = !m; if (m) n++; });
        root.querySelector('#qa-empty').hidden = n > 0;
      };
    }
  };
}

const postureLabel = { stand: 'Stand', sit: 'Sit', kneel: 'Kneel', line: 'Communion line' };
export function mass() {
  const m = data.guides.mass;
  let html = back('#/sacraments', t('Sacraments')) + head(t('Learn'), t(m.title), m.intro) +
    '<div class="btn-row"><a class="btn" href="#/mass-at/1">' + icon('church') + esc(t('At Mass')) + '</a><a class="btn ghost" href="#/mass-people">' + icon('people') + esc(t('The people\'s parts')) + '</a></div>';
  let group = '';
  m.parts.forEach(p => {
    if (p.group !== group) { if (group) html += '</div>'; group = p.group; html += '<div class="mass-group">' + esc(group) + '</div><div class="card tight">'; }
    html += '<details class="acc"><summary><span>' + esc(p.name) + '</span><span style="display:flex;gap:8px;align-items:center"><span class="posture ' + p.posture + '">' + esc(t(postureLabel[p.posture])) + '</span><span class="plus">' + icon('plus') + '</span></span></summary><div class="body"><p style="margin:0">' + esc(p.about) + '</p></div></details>';
  });
  html += '</div><p class="small muted">' + esc(m.note) + '</p>';
  return { html, title: t(m.title) };
}

const CREEDS = ['apostles-creed', 'nicene-creed'];
// The people's parts of the Mass. The Creeds show the text of their prayer pages so the two cannot differ.
function massParts() {
  return data.guides.massPeople.parts.map(p => {
    if (!CREEDS.includes(p.prayer)) return p;
    const pr = byId(data.prayers, p.prayer);
    return Object.assign({}, p, { verses: true, lines: pr.text.split(/\n\s*\n/).flatMap((sec, k) => sec.split('\n').filter(x => x.trim()).map((x, i) => ({ role: 'People', text: x, gap: k > 0 && i === 0 }))) });
  });
}
const thisSeason = () => season(new Date());
const note = p => p.note ? '<p class="mass-season' + ((p.seasons || []).includes(thisSeason()) ? ' now' : '') + '">' + esc(p.note) + '</p>' : '';
const postureTag = p => '<span class="posture ' + p.posture + '">' + esc(t(postureLabel[p.posture])) + '</span>';

export function massPeople() {
  const parts = massParts();
  let html = back('#/mass', t('Mass guide')) + head(t('Mass guide'), t(data.guides.massPeople.title)) +
    '<div class="btn-row"><a class="btn" href="#/mass-at/1">' + icon('church') + esc(t('At Mass')) + '</a></div>' +
    (canSpeak ? '<div class="listen-row">' + listenButton('say', t('Listen')) + listenButton('rep', t('Say it after me'), 'ghost') + '</div>' : '') +
    '<div class="card flat"><label class="field" style="margin:0"><span>' + esc(t('Practice mode: hide words')) + ' <span id="lvl-name">(' + esc(t('off')) + ')</span></span>' +
    '<input type="range" id="lvl" min="0" max="4" step="1" value="0" style="width:100%;accent-color:var(--accent)"></label></div>';
  let group = '';
  parts.forEach((p, i) => {
    if (p.group !== group) { if (group) html += '</div>'; group = p.group; html += '<div class="mass-group">' + esc(t(group)) + '</div><div class="card tight">'; }
    html += '<div class="mass-part"><div class="mass-part-head"><a href="#/mass-at/' + (i + 1) + '"><strong>' + esc(p.name) + '</strong></a>' + postureTag(p) + '</div>' +
      p.lines.map((l, j) => '<p class="mass-line ' + (l.role === 'People' ? 'people' : 'priest') + (l.gap ? ' gap' : '') + '">' + (j && p.lines[j - 1].role === l.role ? '' : '<span class="who">' + esc(t(l.role)) + '</span>') + '<span class="say" data-text="' + esc(l.text) + '">' + esc(l.text) + '</span></p>').join('') +
      note(p) + (p.prayer ? '<a class="small" href="#/prayer/' + p.prayer + '">' + esc(byId(data.prayers, p.prayer).title) + '</a>' : '') + '</div>';
  });
  html += '</div>';
  return {
    html, title: t(data.guides.massPeople.title),
    bind(root) {
      const lvl = root.querySelector('#lvl'), names = ['off', 'a few', 'half', 'most', 'all'];
      const draw = () => {
        root.querySelectorAll('.mass-line.people .say').forEach(el => { el.innerHTML = practiceHtml(el.dataset.text, +lvl.value); });
        root.querySelector('#lvl-name').textContent = '(' + t(names[+lvl.value]) + ')';
      };
      lvl.oninput = draw;
      root.querySelectorAll('.mass-line.people').forEach(el => {
        el.onclick = e => { if (e.target.classList.contains('hid')) e.target.classList.toggle('peek'); };
        el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('hid')) { e.preventDefault(); e.target.classList.toggle('peek'); } };
      });
      bindListen(root, 'say', () => parts.flatMap(p => p.lines).map(l => l.text), { gap: () => 400 });
      // Only the priest's lines are read; the pause after each is as long as the reply takes to say.
      const rate = { slow: 1.3, fast: .85 }[state.settings.rate] || 1;
      let cues = [], k = 0;
      bindListen(root, 'rep', () => {
        // A part that opens with the people's words is cued by its name and paused for all of its people's lines.
        const words = ls => ls.reduce((n, l) => n + l.text.split(/\s+/).length, 0);
        cues = parts.flatMap(p => p.lines.map((l, j) => l.role === 'People' ? (j ? null : { text: p.name, n: words(p.lines.filter(x => x.role === 'People')) }) : { text: l.text, n: p.lines[j + 1] && p.lines[j + 1].role === 'People' ? words([p.lines[j + 1]]) : 1 }).filter(Boolean));
        k = 0; return cues.map(c => c.text);
      }, { gap: () => 900 + cues[k++].n * 480 * rate });
    }
  };
}

let wake = null;
async function keepAwake() {
  try { if (navigator.wakeLock && !wake && document.visibilityState === 'visible') { const lock = await navigator.wakeLock.request('screen'); wake = lock; lock.addEventListener('release', () => { if (wake === lock) wake = null; }); if (!/^#\/mass-at\//.test(location.hash)) letSleep(); } } catch (e) { wake = null; }
}
function letSleep() { if (wake) { wake.release().catch(() => {}); wake = null; } }
window.addEventListener('hashchange', () => { if (!/^#\/mass-at\//.test(location.hash)) letSleep(); });
document.addEventListener('visibilitychange', () => { if (/^#\/mass-at\//.test(location.hash)) keepAwake(); });

export function massAt(n) {
  const parts = massParts(), total = parts.length;
  const i = Math.min(Math.max((parseInt(n, 10) || 1), 1), total), p = parts[i - 1];
  const now = (p.seasons || []).includes(thisSeason());
  const html = '<div class="at-mass"><div class="at-top"><a class="back" href="#/mass">' + icon('back') + esc(t('Mass guide')) + '</a><span class="at-count">' + i + ' / ' + total + '</span></div>' +
    '<div class="at-title"><h1>' + esc(p.name) + '</h1>' + postureTag(p) + '</div>' +
    (now ? note(p) : '') + '<div class="at-lines' + (p.verses ? ' verses' : '') + '">' + p.lines.map((l, j) => '<p class="at-line ' + (l.role === 'People' ? 'people' : 'priest') + (l.gap ? ' gap' : '') + '">' + (j && p.lines[j - 1].role === l.role ? '' : '<span class="who">' + esc(t(l.role)) + '</span>') + esc(l.text) + '</p>').join('') + '</div>' +
    (now ? '' : note(p)) + '</div>' +
    '<div class="rosary-nav"><div class="in">' + (i > 1 ? '<a class="btn ghost" href="#/mass-at/' + (i - 1) + '">' + icon('back') + esc(t('Back')) + '</a>' : '<span class="btn ghost" aria-hidden="true" style="visibility:hidden"></span>') +
    (i < total ? '<a class="btn" href="#/mass-at/' + (i + 1) + '">' + esc(t('Next')) + icon('chevron') + '</a>' : '<a class="btn" href="#/mass">' + esc(t('Done')) + '</a>') + '</div></div><div class="rosary-pad"></div>';
  return {
    html, title: p.name,
    bind() {
      keepAwake();
      document.onkeydown = e => {
        if (!/^#\/mass-at\//.test(location.hash)) { document.onkeydown = null; return; }
        if (e.key === 'ArrowRight' && i < total) location.hash = '#/mass-at/' + (i + 1);
        if (e.key === 'ArrowLeft' && i > 1) location.hash = '#/mass-at/' + (i - 1);
      };
    }
  };
}

export function basics() {
  const b = data.guides.basics;
  const html = back('#/journey', t('Journey')) + head(t('Learn'), t(b.title), b.intro) +
    '<div class="card tight">' + b.items.map((x, i) => acc(x.name, '<p style="margin:0">' + esc(x.about) + '</p>', i === 0)).join('') + '</div>';
  return { html, title: t(b.title) };
}

export function glossary() {
  const g = [...data.glossary].sort((a, b) => a.term.localeCompare(b.term));
  let html = back('#/journey', t('Journey')) + head(t('Learn'), t('Glossary'), t('Catholic words, explained simply.')) +
    '<div class="search-wrap">' + icon('search') + '<input type="search" id="g" placeholder="' + esc(t('Find a word')) + '" aria-label="' + esc(t('Find a word')) + '"></div><div class="card tight" id="gl">';
  g.forEach(x => { html += '<div class="cal-item" data-text="' + esc((x.term + ' ' + x.def).toLowerCase()) + '" style="display:block"><strong>' + esc(x.term) + '</strong><div class="muted small" style="margin-top:2px">' + esc(x.def) + '</div></div>'; });
  html += '</div>';
  return {
    html, title: t('Glossary'),
    bind(root) {
      root.querySelector('#g').oninput = e => {
        const term = e.target.value.trim().toLowerCase();
        root.querySelectorAll('#gl > div').forEach(d => { d.hidden = term && !d.dataset.text.includes(term); });
      };
    }
  };
}

const feastLabel = s => { const [m, d] = s.feast.split('-').map(Number); return new Date(2024, m - 1, d).toLocaleDateString(locale(), { month: 'long', day: 'numeric' }); };

export function saints() {
  const S = data.saints;
  const picked = new Set();
  const mine = mySaint();
  let html = back('#/journey', t('Journey')) + head(t('Saints'), t('Choose a saint'), S.intro);
  if (mine) html += '<a class="card row" href="' + (mine.id ? '#/saint/' + mine.id : '#/saint-quiz') + '" style="text-decoration:none"><span class="lead" style="background:var(--accent-soft)">' + icon('star') + '</span><span class="grow"><span class="eyebrow">' + esc(t('My patron saint')) + '</span><span class="title">' + esc(mine.name) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
  html += '<a class="card row" href="#/saint-quiz"><span class="lead">' + icon('sparkle') + '</span><span class="grow"><span class="title">' + esc(t('Find my saint')) + '</span><span class="sub">' + esc(t('A short quiz, and how to choose a Confirmation saint')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>';
  html += '<div class="section-title"><h2>' + esc(t('What draws you?')) + '</h2></div><div class="chips" id="ints">' +
    S.interests.map(x => '<button class="chip" data-int="' + x.id + '" aria-pressed="false">' + esc(t(x.label)) + '</button>').join('') + '</div>' +
    '<div class="section-title"><h2 id="sh">' + esc(t('All saints')) + '</h2></div><ul class="list card tight" id="sl"></ul>';
  return {
    html, title: t('Choose a saint'),
    bind(root) {
      const draw = () => {
        let list = S.saints.map(s => ({ s, score: s.tags.filter(x => picked.has(x)).length }));
        if (picked.size) list = list.filter(x => x.score > 0).sort((a, b) => b.score - a.score);
        root.querySelector('#sh').textContent = picked.size ? t('Saints for you') : t('All saints');
        root.querySelector('#sl').innerHTML = list.map(({ s }) => '<li><a class="row" href="#/saint/' + s.id + '"><span class="lead">' + icon('star') + '</span><span class="grow"><span class="title">' + esc(s.name) + '</span><span class="sub">' + esc(t('Patron of')) + ' ' + esc(s.patron) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>').join('') || '<li class="empty">' + esc(t('No match yet')) + '</li>';
      };
      root.querySelectorAll('[data-int]').forEach(b => b.onclick = () => {
        const id = b.dataset.int; picked.has(id) ? picked.delete(id) : picked.add(id);
        b.classList.toggle('on', picked.has(id)); b.setAttribute('aria-pressed', picked.has(id)); draw();
      });
      draw();
    }
  };
}

export function saint(id) {
  const s = byId(data.saints.saints, id);
  if (!s) return { html: back('#/saints', t('Saints')) + '<p class="empty">' + esc(t('Not found')) + '</p>' };
  const mine = state.saint === s.id;
  const html = back('#/saints', t('Saints')) +
    '<header class="page-head"><div class="kicker">' + esc(t('Feast day')) + ': ' + esc(feastLabel(s)) + '</div><h1>' + esc(s.name) + '</h1><p class="muted">' + esc(s.years) + ' · ' + esc(t('Patron of')) + ' ' + esc(s.patron) + '</p></header>' +
    '<div class="reading"><p>' + esc(s.story) + '</p></div>' +
    '<div class="btn-row"><button class="btn block ' + (mine ? 'ok' : '') + '" id="pick">' + (mine ? icon('check') + esc(t('My patron saint')) : icon('star') + esc(t('Choose as my patron'))) + '</button></div>' +
    '<p class="small muted">' + esc(t('On your saint\'s feast day, RCIA Companion will remind you on the Journey page.')) + '</p>';
  return {
    html, title: s.name,
    bind(root) {
      root.querySelector('#pick').onclick = () => { state.saint = mine ? '' : s.id; save(); if (!mine) toast(t('Patron saint chosen')); rerender(); };
    }
  };
}

export function calendar() {
  const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cur = data.calendar.seasons[season(now)];
  const ups = upcoming(data.calendar, data.saints.saints, d0, 75);
  let html = back('#/', t('Today')) + head(t('Church year'), t('Church calendar'), data.calendar.note) +
    '<div class="card" style="border-inline-start:6px solid ' + seasonColor[cur.color] + '"><div class="eyebrow">' + esc(t('Current season')) + '</div><h2 style="margin:0 0 4px">' + esc(t(cur.name)) + '</h2><p class="muted" style="margin:0">' + esc(cur.about) + '</p></div>' +
    (['lent', 'triduum'].includes(season(now)) ? '<a class="card row" href="#/lent" style="margin-top:10px"><span class="lead">' + icon('flame') + '</span><span class="grow"><span class="title">' + esc(t('Lent companion')) + '</span><span class="sub">' + esc(t('A step for every day, and prayer, fasting and almsgiving')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>' : '') +
    (['advent', 'christmas'].includes(season(now)) || (now.getMonth() === 10 && now.getDate() >= 20) ? '<a class="card row" href="#/advent" style="margin-top:10px"><span class="lead">' + icon('candle') + '</span><span class="grow"><span class="title">' + esc(t('Advent companion')) + '</span><span class="sub">' + esc(t('A short step for every day, the wreath and the O Antiphons')) + '</span></span><span class="chev">' + icon('chevron') + '</span></a>' : '') +
    '<div class="section-title"><h2>' + esc(t('Coming up')) + '</h2></div><div class="card tight">';
  ups.forEach(u => {
    const isToday = localISO(u.date) === localISO(d0);
    const inner = '<div class="cal-date"' + (isToday ? ' style="background:var(--accent-soft)"' : '') + '><div class="m">' + esc(u.date.toLocaleDateString(locale(), { month: 'short' })) + '</div><div class="d">' + u.date.getDate() + '</div></div>' +
      '<div style="flex:1"><strong>' + esc(u.name) + '</strong><div class="small muted">' + esc(u.date.toLocaleDateString(locale(), { weekday: 'long' })) +
      (u.obligation ? ' · <span class="tag gold">' + esc(t('Holy day of obligation')) + '</span>' : '') + (u.kind === 'saint' ? ' · ' + esc(t('Saint')) : '') + '</div></div>';
    html += u.saintId ? '<a class="cal-item" style="text-decoration:none;color:inherit" href="#/saint/' + u.saintId + '">' + inner + '</a>' : '<div class="cal-item">' + inner + '</div>';
  });
  html += '</div><div class="section-title"><h2>' + esc(t('The seasons')) + '</h2></div><div class="card tight">' +
    Object.values(data.calendar.seasons).map(s => '<div class="cal-item"><span style="width:14px;height:14px;border-radius:50%;flex:none;background:' + seasonColor[s.color] + ';box-shadow:0 0 0 1px var(--line)"></span><div><strong>' + esc(t(s.name)) + '</strong><div class="small muted">' + esc(s.about) + '</div></div></div>').join('') + '</div>' +
    '<p class="small muted">' + esc(t('In Canada the holy days of obligation are every Sunday, Christmas (December 25) and Mary, Mother of God (January 1). The Epiphany, the Ascension and the Body and Blood of Christ are kept on Sundays.')) + '</p>';
  return { html, title: t('Church calendar') };
}
