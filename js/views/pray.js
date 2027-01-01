import { data, byId } from '../data.js';
import { state, save, SPANISH } from '../store.js';
import { canSpeak, speak, stop as stopSpeech, listenButton, bindListen } from '../speech.js';
import { icon } from '../icons.js';
import { esc, t, toast, back, head, sources, tile, row, acc, download, ics } from '../ui.js';
import { rosaryForDay, season } from '../liturgy.js';

const rerender = () => document.dispatchEvent(new Event('heartward:render'));

export function view() {
  const myst = data.guides.rosary.mysteries[rosaryForDay(data.guides, new Date())];
  let html = head(t('Pray'), t('Prayer'), t('Prayer is simply talking with God. Learn the prayers Catholics share, one at a time.'));
  const lent = ['lent', 'triduum'].includes(season(new Date()));
  const open = state.intentions.filter(x => !x.answered).length;
  const group = (title, rows) => '<div class="section-title"><h2>' + esc(title) + '</h2></div><ul class="list card tight">' + rows.join('') + '</ul>';
  // The Rosary always leads; in Lent the Stations of the Cross join it at the top.
  html += '<div class="tiles">' + tile('#/rosary', 'rosary', t('Pray the Rosary'), t('Today') + ': ' + t(myst.name), 'dark wide') +
    (lent ? tile('#/lent', 'flame', t('Lent companion'), t('A step for every day, and prayer, fasting and almsgiving'), 'wide') : '') +
    (lent ? tile('#/stations', 'candle', t('Stations of the Cross'), t('Walk with Jesus to the cross'), 'wide') : '') + '</div>';
  const sea = season(new Date());
  if (sea === 'advent' || sea === 'christmas') html += '<div class="tiles" style="margin-top:10px">' + tile('#/advent', 'candle', t(sea === 'advent' ? 'Advent companion' : 'Christmas'), t(sea === 'advent' ? 'A short step for every day, the wreath and the O Antiphons' : 'The Christmas season'), 'wide') + '</div>';
  html += group(t('Every day'), [
    row('#/readings', 'book', t('Today\'s readings'), t('The Mass readings and a thought for today')),
    row('#/intentions', 'people', t('People I pray for'), open ? open + ' ' + t('intentions') : t('Names and needs to pray for')),
    row('#/examen', 'moon', t('Evening Examen'), t('Five minutes at bedtime'))
  ]);
  html += group(t('Confession'), [
    row('#/confession', 'heart', t('Confession guide'), t('Steps and examination of conscience')),
    row('#/first-confession', 'check', t('First Confession'), t('Prepare step by step'))
  ]);
  html += group(t('More ways to pray'), [
    row('#/bible', 'book', t('Bible study'), t('Reading plans with the Bible text, offline')),
    row('#/lectio', 'book', t('Sunday Gospel'), t('Pray it with Lectio Divina')),
    row('#/verse', 'sparkle', t('Memory verses'), t('Flashcards with audio'))
  ].concat(lent ? [] : [row('#/stations', 'candle', t('Stations of the Cross'), t('Walk with Jesus to the cross'))]));
  const learned = data.prayers.filter(p => state.learned[p.id]).length;
  html += '<div class="section-title"><h2>' + esc(t('Prayers to learn')) + '</h2><span class="small muted">' + learned + ' / ' + data.prayers.length + ' ' + esc(t('learned')) + '</span></div>' +
    '<p class="small muted" style="margin:-4px 2px 8px">' + esc(t('Any of these prayers can begin and end with the Sign of the Cross, with or without holy water.')) + '</p><div class="card tight prayer-groups">';
  const cats = [...new Set(data.prayers.map(p => p.category))];
  cats.forEach((c, k) => {
    const ps = data.prayers.filter(p => p.category === c), n = ps.filter(p => state.learned[p.id]).length;
    html += acc(t(c) + ' · ' + n + '/' + ps.length, '<ul class="list tight">' + ps.map(p => {
      const l = !!state.learned[p.id];
      return '<li><a class="row' + (l ? ' done' : '') + '" href="#/prayer/' + p.id + '"><span class="lead">' + (l ? icon('check') : icon('candle')) + '</span><span class="grow"><span class="title">' + esc(p.title) + '</span><span class="sub">' + esc(p.when) + '</span></span><span class="chev">' + icon('chevron') + '</span></a></li>';
    }).join('') + '</ul>', k === 0);
  });
  html += '</div>' + '<p class="small muted" style="margin-top:14px"><a href="#/reminder">' + esc(t('Add a daily prayer reminder to your calendar')) + '</a></p>';
  return { html, title: t('Pray') };
}

export function practiceHtml(text, level) {
  if (!level) return esc(text);
  let n = 0;
  return text.split(/(\s+)/).map(tok => {
    if (!tok || /^\s+$/.test(tok)) return tok;
    n++;
    const hide = level >= 4 || ((n * 7) % 4) < level;
    return hide ? '<span class="hid" tabindex="0" role="button" aria-label="' + esc(t('hidden word, tap to reveal')) + '">' + esc(tok) + '</span>' : esc(tok);
  }).join('');
}

export function prayer(id) {
  const p = byId(data.prayers, id);
  if (!p) return { html: back('#/pray', t('Pray')) + '<p class="empty">' + esc(t('Not found')) + '</p>' };
  // A second language to show the same prayer in: English when the app is in Persian, Spanish when it is in Spanish.
  const app = state.settings.lang;
  const alt = app === 'fa' ? data.prayersEn[id] : (SPANISH ? data.prayersEs[id] : null);
  const altLang = app === 'fa' ? 'en' : 'es';
  const LN = { en: 'English', es: 'Español', fa: 'فارسی' };
  const mainLang = app === 'fa' ? 'fa' : 'en';
  let lang = app === 'es' && alt ? 'es' : mainLang;
  const l = !!state.learned[p.id];
  const cur = () => lang === altLang && alt ? alt : p;
  const textFor = () => cur().text;
  const dirFor = () => lang === 'fa' ? 'rtl' : 'ltr';
  let html = back('#/pray', t('Pray')) + head(t(p.category), cur().title, p.when);
  if (alt && alt.text !== p.text) html += '<div class="seg-control lang-toggle" role="group" aria-label="' + esc(t('Language')) + '"><button data-lang="' + mainLang + '" lang="' + mainLang + '" aria-pressed="' + (lang === mainLang) + '">' + LN[mainLang] + '</button><button data-lang="' + altLang + '" lang="' + altLang + '" aria-pressed="' + (lang === altLang) + '">' + LN[altLang] + '</button></div>';
  html += '<div class="card"><div class="prayer-text" id="ptext" lang="' + lang + '" dir="' + dirFor() + '">' + esc(textFor()) + '</div></div>' +
    (canSpeak ? '<div class="listen-row">' + listenButton('say', t('Listen')) + listenButton('rep', t('Say it after me'), 'ghost') + '</div>' +
      '<p class="small muted" style="margin:-4px 2px 14px">' + esc(t('"Say it after me" reads one line, then pauses so you can repeat it out loud.')) + '</p>' : '') +
    '<div class="card flat"><label class="field" style="margin:0"><span>' + esc(t('Practice mode: hide words')) + ' <span id="lvl-name">(' + esc(t('off')) + ')</span></span>' +
    '<input type="range" id="lvl" min="0" max="4" step="1" value="0" style="width:100%;accent-color:var(--accent)"></label>' +
    '<p class="small muted" style="margin:6px 0 0">' + esc(t('Say the prayer from memory. Tap a blank to peek.')) + '</p></div>' +
    '<div class="section-title"><h2>' + esc(t('What it means')) + '</h2></div><p>' + esc(p.meaning) + '</p>' +
    (p.days ? '<div class="section-title"><h2>' + esc(t('The nine days')) + '</h2></div><ul class="card novena-days">' + p.days.map((d, i) => '<li><strong>' + esc(t('Day')) + ' ' + (i + 1) + '.</strong> ' + esc(d) + '</li>').join('') + '</ul>' : '') +
    sources(p.sources) +
    '<div class="btn-row" style="margin-top:22px"><button class="btn block ' + (l ? 'ok' : '') + '" id="learned">' + (l ? icon('check') + esc(t('I know this by heart')) : esc(t('Mark as learned'))) + '</button></div>';
  return {
    html, title: p.title,
    bind(root) {
      const names = ['off', 'a few', 'half', 'most', 'all'];
      const lvl = root.querySelector('#lvl'), out = root.querySelector('#ptext');
      const draw = () => { out.innerHTML = practiceHtml(textFor(), +lvl.value); root.querySelector('#lvl-name').textContent = '(' + t(names[+lvl.value]) + ')'; };
      lvl.oninput = draw;
      const lines = () => textFor().split('\n');
      bindListen(root, 'say', lines, { gap: () => 120, get lang() { return lang; } });
      // Pause after each line for about as long as it takes to say it again.
      bindListen(root, 'rep', lines, { get lang() { return lang; }, gap: l => 900 + l.split(/\s+/).length * 480 * ({ slow: 1.3, fast: .85 }[state.settings.rate] || 1) });
      out.onclick = e => { if (e.target.classList.contains('hid')) e.target.classList.toggle('peek'); };
      out.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('hid')) { e.preventDefault(); e.target.classList.toggle('peek'); } };
      root.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
        lang = b.dataset.lang; root.querySelectorAll('[data-lang]').forEach(x => x.setAttribute('aria-pressed', x === b));
        root.querySelector('h1').textContent = cur().title; out.lang = lang; out.dir = dirFor(); draw();
      });
      root.querySelector('#learned').onclick = () => {
        if (state.learned[p.id]) delete state.learned[p.id]; else { state.learned[p.id] = true; toast(t('Learned by heart')); }
        save(); rerender();
      };
    }
  };
}

// ---------- Rosary ----------
const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];
// only = a decade index (0-4) to pray just that one decade, or null for the full Rosary.
function rosarySteps(key, only) {
  const m = data.guides.rosary.mysteries[key];
  const P = id => byId(data.prayers, id);
  const det = m.details || [];
  const full = only == null;
  const steps = full ? [
    { p: 'sign-of-the-cross', bead: null }, { p: 'apostles-creed', bead: 'cross' }, { p: 'our-father', bead: 'big' },
    { p: 'hail-mary', bead: 'small', note: t('For an increase of faith') }, { p: 'hail-mary', bead: 'small', note: t('For an increase of hope') },
    { p: 'hail-mary', bead: 'small', note: t('For an increase of love') }, { p: 'glory-be', bead: null }
  ] : [{ p: 'sign-of-the-cross', bead: null }];
  m.items.forEach((name, d) => {
    if (!full && d !== only) return;
    const x = det[d] || {};
    steps.push({ announce: true, decade: d, name, x });
    steps.push({ p: 'our-father', bead: 'big', decade: d, name, x });
    for (let i = 0; i < 10; i++) steps.push({ p: 'hail-mary', bead: 'small', decade: d, name, x, count: i + 1 });
    steps.push({ p: 'glory-be', bead: null, decade: d, name, x }, { p: 'fatima-prayer', bead: null, decade: d, name, x });
  });
  if (full) steps.push({ p: 'hail-holy-queen', bead: null }, { p: 'prayer-after-rosary', bead: null });
  steps.push({ p: 'sign-of-the-cross', bead: null, end: true });
  steps.forEach(s => { if (s.p) s.prayer = P(s.p); });
  return { steps, m };
}

function mysteryCard(x, d, name, open) {
  return '<details class="myst-item"' + (open ? ' open' : '') + '><summary><span class="myst-n">' + (d + 1) + '</span><span class="myst-t"><strong>' + esc(name) + '</strong><span class="small muted">' + esc(x.ref || '') + (x.fruit ? ' · ' + esc(t('Fruit')) + ': ' + esc(x.fruit) : '') + '</span></span><span class="plus">' + icon('plus') + '</span></summary>' +
    '<div class="body">' + (x.verse ? '<blockquote class="verse small-verse">' + esc(x.verse) + '<cite>' + esc(x.verseRef) + '</cite></blockquote>' : '') +
    (x.reflect ? '<p>' + esc(x.reflect) + '</p>' : '') +
    '<div class="btn-row"><button class="btn soft sm" data-jump="' + d + '">' + esc(t('Start at this mystery')) + '</button><button class="btn ghost sm" data-one="' + d + '">' + esc(t('Pray just this decade')) + '</button></div></div></details>';
}

export function rosary(key) {
  const def = rosaryForDay(data.guides, new Date());
  key = data.guides.rosary.mysteries[key] ? key : def;
  const r = data.guides.rosary;
  let only = null, steps, m, beadIdx;
  const build = () => { ({ steps, m } = rosarySteps(key, only)); beadIdx = steps.map((s, i) => s.bead ? i : -1).filter(i => i >= 0); };
  build();
  // Pick up where you left off today (a phone call or a busy bus shouldn't mean starting over).
  const today = new Date().toDateString();
  const saved = state.settings.rosaryAt;
  let i = 0, resumed = false;
  if (saved && saved.key === key && saved.day === today && saved.only == null && saved.i > 0 && saved.i < steps.length - 1) { i = saved.i; resumed = true; }
  let showWords = true, aloud = canSpeak && !!state.settings.rosaryAloud;
  const det = m.details || [];
  const html = back('#/pray', t('Pray')) +
    '<header class="page-head"><div class="kicker">' + esc(t(m.name)) + ' · ' + esc(t(m.days)) + '</div><h1>' + esc(t(r.title)) + '</h1></header>' +
    '<div class="chips" style="margin-bottom:12px">' + Object.entries(r.mysteries).map(([k, v]) => '<a class="chip' + (k === key ? ' on' : '') + '" href="#/rosary/' + k + '">' + esc(t(v.name.replace(' Mysteries', ''))) + (k === def ? ' · ' + esc(t('today')) : '') + '</a>').join('') + '</div>' +
    '<details class="card flat acc" style="padding:0 16px"><summary><span>' + esc(t('How to pray the Rosary')) + '</span><span class="plus">' + icon('plus') + '</span></summary><div class="body"><p>' + esc(r.intro) + '</p>' +
    (r.howto ? '<ol class="small">' + r.howto.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' : '') + '</div></details>' +
    (det.length ? '<details class="card flat acc myst-list" style="padding:0 16px"><summary><span>' + esc(t('The five mysteries')) + '</span><span class="plus">' + icon('plus') + '</span></summary><div class="body">' +
      '<p class="small muted">' + esc(t('Read about each scene before you pray, or jump straight to one.')) + '</p>' +
      m.items.map((n, d) => mysteryCard(det[d] || {}, d, n, false)).join('') + '</div></details>' : '') +
    '<div class="resume small" id="resume" hidden></div>' +
    '<div class="beads" id="beads" aria-hidden="true"></div><div class="rosary-stage" id="stage" aria-live="polite"></div>' +
    '<label class="check small"><input type="checkbox" id="words" checked> ' + esc(t('Show the words of each prayer')) + '</label>' +
    (canSpeak ? '<label class="check small"><input type="checkbox" id="aloud"' + (state.settings.rosaryAloud ? ' checked' : '') + '> ' + esc(t('Read each prayer aloud')) + '</label>' : '') +
    // The buttons stay pinned just above the tabs, so they never move between short and long prayers.
    '<div class="rosary-nav"><div class="in"><button class="btn ghost" id="prev">' + icon('back') + esc(t('Back')) + '</button><button class="btn" id="next">' + esc(t('Next')) + icon('chevron') + '</button></div></div><div class="rosary-pad"></div>';
  return {
    html, title: t('Rosary'),
    bind(root) {
      const stage = root.querySelector('#stage'), beads = root.querySelector('#beads'), res = root.querySelector('#resume');
      const remember = () => { state.settings.rosaryAt = { key, i, only, day: today }; save(); };
      const showResume = () => {
        if (only != null) { res.hidden = false; res.innerHTML = esc(t('Praying one decade')) + ': ' + esc(m.items[only]) + ' · <button class="link" id="full">' + esc(t('Pray the whole Rosary')) + '</button>'; }
        else if (resumed) { res.hidden = false; res.innerHTML = esc(t('Picked up where you left off.')) + ' <button class="link" id="restart">' + esc(t('Start over')) + '</button>'; }
        else { res.hidden = true; res.innerHTML = ''; }
        const f = res.querySelector('#full'); if (f) f.onclick = () => { only = null; build(); i = 0; showResume(); draw(); };
        const rs = res.querySelector('#restart'); if (rs) rs.onclick = () => { resumed = false; i = 0; showResume(); draw(); };
      };
      const draw = () => {
        const s = steps[i];
        // Beads: small gaps between decades so you can see where you are in the five.
        beads.innerHTML = beadIdx.map(bi => '<span class="bead' + (steps[bi].bead === 'big' || steps[bi].bead === 'cross' ? ' big' : '') + (bi < i ? ' done' : bi === i ? ' now' : '') + '"></span>').join('');
        let h = '';
        if (s.name != null) h += '<div class="mystery">' + esc(t(ORD[s.decade])) + ' ' + esc(t('Mystery')) + ': ' + esc(s.name) + '</div>';
        if (s.announce) {
          const x = s.x;
          h += '<h2>' + esc(s.name) + '</h2>';
          if (x.verse) h += '<blockquote class="verse myst-verse">' + esc(x.verse) + '<cite>' + esc(x.verseRef) + (x.ref && x.ref !== x.verseRef ? ' · ' + esc(t('read')) + ' ' + esc(x.ref) : '') + '</cite></blockquote>';
          if (x.reflect) h += '<p class="myst-reflect">' + esc(x.reflect) + '</p>';
          if (x.fruit) h += '<p class="fruit">' + icon('sparkle') + '<span>' + esc(t('Fruit of the mystery')) + ': <strong>' + esc(x.fruit) + '</strong>. ' + esc(t('Ask God for this grace as you pray.')) + '</span></p>';
          if (!x.verse) h += '<p class="muted">' + esc(t('Take a moment to picture this scene from the life of Jesus. Then begin the decade.')) + '</p>';
        } else {
          if (s.x && s.x.scene) h += '<p class="scene">' + esc(s.x.scene) + (s.x.fruit ? ' · ' + esc(s.x.fruit) : '') + '</p>';
          h += '<h2>' + esc(s.prayer.title) + (s.count ? ' <span class="muted" style="font-size:.7em">' + s.count + '/10</span>' : '') + '</h2>';
          if (s.count) h += '<div class="decade-dots" aria-hidden="true">' + Array.from({ length: 10 }, (_, k) => '<span class="' + (k < s.count - 1 ? 'done' : k === s.count - 1 ? 'now' : '') + '"></span>').join('') + '</div>';
          if (s.note) h += '<p class="muted">' + esc(s.note) + '</p>';
          if (showWords) h += '<div class="prayer-text">' + esc(s.prayer.text) + '</div>';
        }
        if (s.end) h += '<p class="muted" style="margin-top:14px">' + esc(only != null ? t('You have finished this decade. Well done.') : t('You have finished the Rosary. Well done.')) + '</p>';
        stage.innerHTML = h;
        if (aloud) speak(s.announce ? [t(ORD[s.decade]) + ' ' + t('Mystery') + ': ' + s.name + '.'].concat(s.x.verse ? [s.x.verse, s.x.reflect || ''] : []).filter(Boolean) : [s.prayer.title + '.'].concat(s.prayer.text.split('\n')), { gap: () => 120 });
        root.querySelector('#prev').disabled = i === 0;
        root.querySelector('#next').innerHTML = s.end ? icon('check') + esc(t('Finish')) : esc(t('Next')) + icon('chevron');
        remember();
      };
      const goTo = n => { i = n; resumed = false; showResume(); draw(); stage.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      root.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => { only = null; build(); goTo(steps.findIndex(s => s.announce && s.decade === +b.dataset.jump)); });
      root.querySelectorAll('[data-one]').forEach(b => b.onclick = () => { only = +b.dataset.one; build(); goTo(0); });
      root.querySelector('#prev').onclick = () => { if (i > 0) { i--; draw(); } };
      root.querySelector('#next').onclick = () => {
        if (i < steps.length - 1) { i++; draw(); }
        else { state.settings.rosaryAt = null; save(); toast(only != null ? t('Decade complete') : t('Rosary complete')); location.hash = '#/pray'; }
      };
      root.querySelector('#words').onchange = e => { showWords = e.target.checked; draw(); };
      const al = root.querySelector('#aloud');
      if (al) al.onchange = e => { aloud = e.target.checked; state.settings.rosaryAloud = aloud; save(); if (aloud) draw(); else stopSpeech(); };
      showResume();
      draw();
    }
  };
}

// ---------- Confession ----------
export function confession() {
  const c = data.guides.confession;
  let html = back('#/pray', t('Pray')) + head(t('Reconciliation'), t(c.title), c.intro);
  html += '<div class="section-title"><h2>' + esc(t('Step by step')) + '</h2></div><ol class="road">' +
    c.steps.map((s, i) => '<li><div class="stop"><span class="node">' + (i + 1) + '</span><span class="info"><span class="title">' + esc(s.name) + '</span><span class="sub" style="color:var(--text)">' + esc(s.about) + '</span></span></div></li>').join('') + '</ol>';
  html += '<div class="section-title"><h2>' + esc(t('Examination of conscience')) + '</h2></div><p class="small muted">' + esc(c.privacy) + '</p>';
  c.examination.forEach(g => {
    html += '<div class="card tight"><div class="eyebrow" style="margin-top:12px">' + esc(g.heading) + '</div>' +
      g.questions.map(q => '<label class="check"><input type="checkbox"> <span>' + esc(q) + '</span></label>').join('') + '</div>';
  });
  html += '<a class="btn soft block" href="#/prayer/act-of-contrition">' + esc(t('Act of Contrition')) + '</a>';
  return { html, title: t(c.title) };
}

// ---------- Reminder (calendar file) ----------
export function reminder() {
  let html = back('#/pray', t('Pray')) + head(t('Reminders'), t('Daily reminder'), t('RCIA Companion has no server, so it uses your own phone calendar to remind you. Pick a time, download the event, and open it to add it to your calendar.'));
  html += '<div class="card"><label class="field"><span>' + esc(t('Daily prayer time')) + '</span><input type="time" id="rtime" value="' + esc(state.settings.reminder) + '"></label>' +
    '<button class="btn block" id="daily">' + icon('bell') + esc(t('Add daily prayer reminder')) + '</button></div>' +
    '<div class="card"><h2 class="h3">' + esc(t('Sunday Mass')) + '</h2><p class="muted small">' + esc(t('A weekly reminder on Saturday evening to plan for Sunday Mass.')) + '</p>' +
    '<button class="btn ghost block" id="sunday">' + icon('calendar') + esc(t('Add weekly Mass reminder')) + '</button></div>' +
    '<p class="small muted">' + esc(t('Anniversary reminders for your baptism and other dates are in Me > My dates.')) + '</p>';
  return {
    html, title: t('Daily reminder'),
    bind(root) {
      const now = new Date();
      root.querySelector('#daily').onclick = () => {
        state.settings.reminder = root.querySelector('#rtime').value || '08:00'; save();
        download('rcia-companion-daily-prayer.ics', ics([{ date: now, time: state.settings.reminder, rrule: 'FREQ=DAILY', title: t('Time to pray'), desc: t('A few minutes with God. Open RCIA Companion: https://heartward.github.io'), alarm: true }]), 'text/calendar');
        toast(t('Open the downloaded file to add it'));
      };
      root.querySelector('#sunday').onclick = () => {
        const sat = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((6 - now.getDay() + 7) % 7));
        download('rcia-companion-sunday-mass.ics', ics([{ date: sat, time: '18:00', rrule: 'FREQ=WEEKLY;BYDAY=SA', title: t('Plan for Sunday Mass'), desc: t('Check your parish Mass times and read the Sunday Gospel.'), alarm: true }]), 'text/calendar');
        toast(t('Open the downloaded file to add it'));
      };
    }
  };
}
