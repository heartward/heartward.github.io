import { loadData, data } from './data.js';
import { state, save } from './store.js';
import { icon } from './icons.js';
import { t, isRTL, localizeDigits } from './ui.js';
import { stop as stopSpeech } from './speech.js';
import { linkCatechism } from './refs.js';
import { linkWords, wordsPage } from './explain.js';
import * as today from './views/today.js';
import * as journey from './views/journey.js';
import * as pray from './views/pray.js';
import * as learn from './views/learn.js';
import * as me from './views/me.js';
import * as search from './views/search.js';
import * as week from './views/week.js';
import * as extras from './views/extras.js';
import * as more from './views/more.js';
import * as bible from './views/bible.js';
import * as daily from './views/daily.js';
import * as reason from './views/reason.js';
import * as season from './views/season.js';

const routes = {
  '': [today.view, 'today'],
  journey: [journey.view, 'journey'], session: [journey.session, 'journey'],
  'first-year': [journey.firstYear, 'journey'], 'welcome-back': [journey.welcomeBack, 'journey'],
  pray: [pray.view, 'pray'], prayer: [pray.prayer, 'pray'], rosary: [pray.rosary, 'pray'], confession: [pray.confession, 'pray'], reminder: [pray.reminder, 'pray'],
  learn: [learn.view, 'learn'], questions: [learn.questions, 'learn'], mass: [learn.mass, 'learn'], 'mass-people': [learn.massPeople, 'learn'], 'mass-at': [learn.massAt, 'learn'], basics: [learn.basics, 'learn'],
  glossary: [learn.glossary, 'learn'], saints: [learn.saints, 'learn'], saint: [learn.saint, 'learn'], calendar: [learn.calendar, 'learn'],
  me: [me.view, 'me'], journal: [me.journal, 'me'], habits: [me.habits, 'me'], dates: [me.dates, 'me'], friends: [me.friends, 'me'],
  involved: [me.involved, 'me'], settings: [me.settings, 'me'], share: [me.share, 'me'], welcome: [me.welcome, ''], parish: [me.parish, 'me'],
  week: [week.week, 'journey'], verse: [week.verse, 'journey'], quiz: [week.quiz, 'journey'], lectio: [week.lectio, 'pray'], 'first-confession': [week.firstConfession, 'pray'],
  rites: [extras.rites, 'journey'], sponsor: [extras.sponsor, 'me'], 'saint-quiz': [extras.saintQuiz, 'learn'],
  intentions: [more.intentions, 'pray'], readings: [more.readings, 'today'], examen: [more.examen, 'pray'], stations: [more.stations, 'pray'], keepsake: [more.keepsake, 'me'],
  bible: [id => id ? bible.study(id) : bible.hub(), 'learn'], 'bible-guide': [bible.guide, 'learn'], 'bible-plan': [bible.plan, 'learn'], 'bible-notes': [bible.notes, 'learn'],
  'bible-year': [bible.year, 'learn'], 'bible-day': [bible.day, 'learn'], 'bible-books': [bible.books, 'learn'], 'bible-read': [bible.read, 'learn'], 'bible-all': [bible.library, 'learn'],
  reason: [id => id ? reason.topic(id) : reason.hub(), 'learn'],
  advent: [season.hub, 'today'], 'advent-day': [season.day, 'today'], antiphons: [season.antiphons, 'today'], 'advent-wreath': [season.wreathPage, 'today'],
  lent: [season.lentHub, 'today'], 'lent-day': [season.lentDay, 'today'],
  daily: [daily.day, 'today'], 'daily-week': [daily.plan, 'today'],
  'bible-words': [wordsPage, 'learn'],
  search: [search.view, 'search']
};

export function applySettings() {
  const r = document.documentElement, s = state.settings;
  if (s.theme === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', s.theme);
  if (s.size === 'normal') r.removeAttribute('data-size'); else r.setAttribute('data-size', s.size);
  syncThemeColor(s.theme);
  r.lang = s.lang || 'en';
  r.dir = isRTL() ? 'rtl' : 'ltr';
  renderChrome();
}

const THEME_COLOR = { light: '#f2f0e9', dark: '#0c1310' };
const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const effectiveMode = () => state.settings.theme === 'system' ? (systemDark && systemDark.matches ? 'dark' : 'light') : state.settings.theme;

// The two theme-color metas follow the system; an explicit choice must win over them, so both carry the chosen color.
function syncThemeColor(theme) {
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    const own = /dark/.test(m.media) ? 'dark' : 'light';
    m.content = THEME_COLOR[theme === 'system' ? own : theme];
  });
}

function renderThemeButton() {
  const b = document.getElementById('theme-btn');
  const dark = effectiveMode() === 'dark';
  b.innerHTML = icon(dark ? 'sun' : 'moon');
  b.setAttribute('aria-label', t(dark ? 'Switch to light theme' : 'Switch to dark theme'));
}

document.getElementById('theme-btn').addEventListener('click', () => {
  state.settings.theme = effectiveMode() === 'dark' ? 'light' : 'dark';
  save(); applySettings();
  // The open Settings page keeps its own Appearance control; a full render would drop typing on other pages.
  document.querySelectorAll('[data-k="theme"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === state.settings.theme)));
});
if (systemDark) systemDark.addEventListener('change', () => { if (state.settings.theme === 'system') applySettings(); });

function renderChrome() {
  const tabs = [['#/', 'home', 'Today', 'today'], ['#/journey', 'road', 'Journey', 'journey'], ['#/pray', 'candle', 'Pray', 'pray'], ['#/learn', 'book', 'Learn', 'learn'], ['#/me', 'user', 'Me', 'me']];
  document.getElementById('tabbar').setAttribute('aria-label', t('Main'));
  document.getElementById('tabbar').innerHTML = tabs.map(([h, ic, label, id]) => '<a href="' + h + '" data-tab="' + id + '">' + icon(ic) + '<span>' + t(label) + '</span></a>').join('');
  const b = document.querySelector('.brand'); if (b) { b.setAttribute('aria-label', t('RCIA Companion home')); b.querySelector('.brand-text > span').textContent = t('RCIA Companion'); }
  renderParishName();
  document.querySelector('.skip').textContent = t('Skip to content');
  const s = document.getElementById('search-btn');
  s.innerHTML = icon('search'); s.setAttribute('aria-label', t('Search'));
  renderThemeButton();
}

// The church name comes from the parish setting, never the code, so a parish can change it; the person's own entry wins.
// Also run on every render: content/parish.json arrives after the first draw, and the person can change their parish.
function renderParishName() {
  const small = document.querySelector('.brand small');
  if (!small) return;
  const name = state.parish.name || (data.parish && data.parish.name) || '';
  small.textContent = name;
  small.hidden = !name;
}

let lastPath = null;
export function render() {
  renderParishName();
  const hash = location.hash.replace(/^#\/?/, '');
  const [route, ...args] = hash.split('/').map(decodeURIComponent);
  const [fn, tab] = routes[route] || routes[''];
  const out = fn(...args) || {};
  const view = document.getElementById('view');
  view.innerHTML = out.html || '';
  if (hash !== lastPath) {
    if (lastPath !== null) stopSpeech();
    view.classList.remove('view-enter'); void view.offsetWidth; view.classList.add('view-enter');
    // Move keyboard and screen-reader focus to the new page (not on first load).
    if (lastPath !== null) view.focus({ preventScroll: true });
    window.scrollTo(0, 0); lastPath = hash;
    document.title = (out.title ? out.title + ' · ' : '') + t('RCIA Companion');
  }
  document.querySelectorAll('#tabbar a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (out.bind) out.bind(view);
  linkWords(view);
  linkCatechism(view);
  localizeDigits(view);
}

// Pages also change after they are drawn (quiz answers, Rosary steps, search results), so keep Catechism links and Persian digits.
if (window.MutationObserver) {
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; const v = document.getElementById('view'); linkWords(v); linkCatechism(v); localizeDigits(v); }); })
    .observe(document.getElementById('view'), { childList: true, subtree: true, characterData: true });
}

// Render only after the content has loaded; a hash change before that would find no data.
let ready = false;
window.addEventListener('hashchange', () => { if (ready) { render(); me.offerIncoming(); } });
window.addEventListener('scroll', () => document.querySelector('.topbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
document.addEventListener('heartward:render', () => { if (ready) render(); });

applySettings();
loadData().then(() => { ready = true; render(); me.offerIncoming(); }).catch(err => {
  console.error(err);
  document.getElementById('view').innerHTML = '<div class="empty"><h2>' + t('Could not load') + '</h2><p>' + t('Please check your connection and reload. After the first visit, RCIA Companion works offline.') + '</p></div>';
});

// Updates: an installed app on a phone is usually resumed rather than reopened, so look for a new version
// each time it comes back to the screen, and switch to it as soon as it is ready (after any typing is saved).
if ('serviceWorker' in navigator) window.addEventListener('load', () => {
  const sw = navigator.serviceWorker, hadController = !!sw.controller;
  sw.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  let switching = false;
  sw.addEventListener('controllerchange', () => {
    if (!hadController || switching) return;
    switching = true;
    const el = document.activeElement, typing = el && /^(TEXTAREA|INPUT|SELECT)$/.test(el.tagName);
    if (typing) el.addEventListener('blur', () => setTimeout(() => location.reload(), 800), { once: true });
    else location.reload();
  });
});
