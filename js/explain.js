// Help for understanding the readings, for people new to the Bible.
// 1. Bible names and words (content/en/words.json): every name or word from that list in Bible text shown
//    anywhere in the app becomes a quiet link; a tap opens a short explanation in a sheet. It also explains
//    the older names of the Douay-Rheims Bible (Elias = Elijah, Isaias = Isaiah, Holy Ghost = Holy Spirit).
// 2. Reading explainers (content/en/explain.json): for each Mass reading, what is happening, who is who,
//    a hard line explained, and why the Church reads it today. Mass days map to readings by day key.
// Persian files (content/fa/words.json, content/fa/explain.json) have the same shape, keyed by id, and are
// merged over the English, so a missing translation simply shows in English.
import { data } from './data.js';
import { icon } from './icons.js';
import { esc, t, isRTL, back, head, localizeDigits } from './ui.js';
import { linkCatechism } from './refs.js';
import { passage } from './views/bible.js';

const W = () => data.words || { entries: [], kinds: {} };
const X = () => data.explain || { readings: {}, guide: [] };
export const wordById = id => W().entries.find(e => e.id === id) || null;

// ---------- References ----------
// "Matthew 17:9a, 10-13" shown in the reader's language: book name translated, "a"/"b" (part of a verse) in Persian.
export function refShow(ref) {
  const m = /^(.+?)\s+(\d.*)$/.exec(ref || '');
  if (!m) return ref || '';
  const b = m[1] === 'Psalm' ? 'Psalms' : m[1], tb = t(b);
  let rest = m[2];
  if (isRTL()) rest = rest.replace(/(\d)a\b/g, '$1الف').replace(/(\d)b\b/g, '$1ب').replace(/,\s*/g, '، ').replace(/—/g, ' تا ');
  return (tb === b ? m[1] : tb) + ' ' + rest;
}
// Link to the chapter in the app's own Bible ("Malachi 4:5-6" → #/bible-read/44-malachi/4).
export function readHref(ref) {
  const m = /^(.+?)\s+(\d+)/.exec(ref || '');
  if (!m || !data.year) return null;
  const name = m[1] === 'Psalm' ? 'Psalms' : m[1], b = data.year.books.find(x => x.name === name || x.dr === name);
  return b ? '#/bible-read/' + b.id + '/' + m[2] : null;
}
export const refLink = ref => { const h = readHref(ref); return h ? '<a class="ref-chip" href="' + h + '">' + icon('book') + esc(refShow(ref)) + '</a>' : '<span class="ref-chip">' + esc(refShow(ref)) + '</span>'; };

// ---------- Tap-to-explain in Bible text ----------
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LETTER = '[\\p{L}\\p{M}]';
let built = null;
function matcher(fa) {
  const key = (fa ? 'fa' : 'en');
  if (built && built.key === key && built.src === W()) return built;
  const map = new Map();
  W().entries.forEach(e => {
    if (e.tap === false) return;
    // The Douay-Rheims spellings (Elias, Isaias, Holy Ghost) are matched too, when they are names.
    const dr = !fa && e.dr ? e.dr.split(/,\s*/).filter(x => /^[A-Z]/.test(x)) : [];
    (fa ? e.faMatch || [] : (e.match || []).concat(dr)).forEach(a => {
      if (map.has(a) && dr.includes(a)) return; // an old spelling never takes a name another entry lists
      map.set(a, e.id);
      // A lower-case word may also start a sentence.
      if (!fa && /^[a-z]/.test(a)) map.set(a[0].toUpperCase() + a.slice(1), e.id);
    });
  });
  const alts = [...map.keys()].sort((a, b) => b.length - a.length).map(reEsc);
  // Persian names often take an ezafe "ی" (ایلیای نبی); it stays part of the link.
  const re = alts.length ? new RegExp('(?<!' + LETTER + ')(' + alts.join('|') + ')' + (fa ? '(?:ی)?' : '') + '(?!' + LETTER + ')', 'gu') : null;
  return (built = { key, src: W(), map, re });
}

// Mark the first mention of each name or word in every block of Bible text under root (once per block).
export function linkWords(root) {
  if (!root || !W().entries.length) return;
  root.querySelectorAll('.scripture:not([data-words])').forEach(block => {
    block.dataset.words = '1';
    const fa = (block.getAttribute('lang') || '') === 'fa', m = matcher(fa);
    if (!m.re) return;
    const seen = new Set();
    const nodes = [...block.childNodes].filter(n => n.nodeType === 3);
    nodes.forEach(node => {
      const v = node.nodeValue; let last = 0, any = false;
      const frag = document.createDocumentFragment();
      v.replace(m.re, (all, word, off) => {
        const id = m.map.get(word);
        if (!id || seen.has(id)) return all;
        seen.add(id); any = true;
        frag.append(v.slice(last, off));
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'bw'; b.dataset.word = id; b.textContent = all;
        b.setAttribute('aria-haspopup', 'dialog');
        frag.append(b); last = off + all.length; return all;
      });
      if (!any) return;
      frag.append(v.slice(last));
      node.replaceWith(frag);
    });
  });
}

// ---------- The sheet ----------
let lastFocus = null;
export function closeSheet() {
  document.querySelectorAll('.sheet-wrap').forEach(n => n.remove());
  document.body.classList.remove('sheet-open');
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function sheetHtml(e) {
  const kinds = W().kinds || {};
  let h = '<div class="eyebrow">' + esc(kinds[e.kind] || '') + (e.when ? ' · ' + esc(e.when) : '') + '</div><h2 id="sheet-h">' + esc(e.name) + '</h2>';
  const other = [];
  if (e.dr) other.push(esc(t('In older Catholic Bibles (Douay-Rheims)')) + ': <strong lang="en" dir="ltr">' + esc(e.dr) + '</strong>');
  if (e.faName && isRTL()) other.push(esc(t('In the Persian Bible')) + ': <strong>' + esc(e.faName) + '</strong>');
  if (other.length) h += '<p class="small muted aka">' + other.join('<br>') + '</p>';
  h += '<p class="lead-line">' + esc(e.short) + '</p>';
  if (e.about) h += e.about.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('');
  if (e.refs && e.refs.length) h += '<div class="eyebrow" style="margin-top:12px">' + esc(t('Read about it')) + '</div><div class="ref-chips">' + e.refs.map(refLink).join('') + '</div>';
  if (e.ccc) h += '<p class="small" style="margin:10px 0 0">' + esc(t('To go deeper')) + ': ' + esc(e.ccc) + '</p>';
  if (e.see && e.see.length) h += '<div class="eyebrow" style="margin-top:12px">' + esc(t('See also')) + '</div><div class="chips">' + e.see.map(wordById).filter(Boolean).map(x => '<button type="button" class="chip" data-word="' + esc(x.id) + '">' + esc(x.name) + '</button>').join('') + '</div>';
  h += '<a class="btn ghost sm block" style="margin-top:14px" href="#/bible-words">' + icon('list') + esc(t('All Bible names and words')) + '</a>';
  return h;
}
export function openWord(id) {
  const e = wordById(id);
  if (!e) return;
  if (!document.querySelector('.sheet-wrap')) lastFocus = document.activeElement;
  document.querySelectorAll('.sheet-wrap').forEach(n => n.remove());
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = '<div class="sheet-back" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-h" tabindex="-1">' +
    '<button type="button" class="icon-btn sheet-x" data-close aria-label="' + esc(t('Close')) + '">' + icon('close') + '</button><div class="sheet-body">' + sheetHtml(e) + '</div></div>';
  document.body.appendChild(wrap);
  document.body.classList.add('sheet-open');
  const s = wrap.querySelector('.sheet');
  linkCatechism(s); localizeDigits(s);
  s.focus({ preventScroll: true });
}
document.addEventListener('click', ev => {
  const el = ev.target.closest && ev.target.closest('[data-word],[data-close],.sheet a[href^="#"]');
  if (!el) return;
  if (el.dataset.word) { ev.preventDefault(); openWord(el.dataset.word); }
  else if (el.hasAttribute('data-close')) closeSheet();
  else closeSheet(); // a link inside the sheet: follow it and close
});
document.addEventListener('keydown', ev => {
  if (!document.querySelector('.sheet-wrap')) return;
  if (ev.key === 'Escape') closeSheet();
  if (ev.key === 'Tab') { // keep focus inside the sheet
    const f = [...document.querySelectorAll('.sheet a[href], .sheet button')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }
});
window.addEventListener('hashchange', () => { if (document.querySelector('.sheet-wrap')) { lastFocus = null; closeSheet(); } });

// ---------- Reading explainers ----------
export const reading = id => (X().readings || {})[id] || null;
// The readings of a Mass day: a list of ids, or {A,B,C} by Sunday cycle.
export function massReadings(season, key, cycle) {
  const d = ((X()[season] || {})[key]);
  if (!d) return null;
  const ids = Array.isArray(d) ? d : d[cycle];
  return ids ? ids.filter(reading) : null;
}
const KIND = { first: 'First reading', second: 'Second reading', gospel: 'Gospel', psalm: 'Psalm' };

// One reading explained. opts.open shows it all; otherwise the details fold away under the short version.
export function explainCard(id, opts = {}) {
  const r = reading(id);
  if (!r) return '';
  const kind = t(KIND[r.kind] || 'Reading');
  let body = '<div class="ex-part"><h4>' + icon('sparkle') + esc(t('What is happening')) + '</h4><p>' + esc(r.story) + '</p></div>';
  if (r.names && r.names.length) {
    body += '<div class="ex-part"><h4>' + icon('people') + esc(t('Who and what')) + '</h4><ul class="ex-names">' + r.names.map(wordById).filter(Boolean).map(w =>
      '<li><button type="button" class="ex-name" data-word="' + esc(w.id) + '"><strong>' + esc(w.name) + '</strong>' + (w.dr ? ' <span class="muted small" lang="en" dir="ltr">(' + esc(w.dr) + ')</span>' : '') + '<span class="small">' + esc(w.short) + '</span></button></li>').join('') + '</ul></div>';
  }
  (r.lines || []).forEach(l => {
    body += '<div class="ex-part"><h4>' + icon('question') + esc(t('A line that needs explaining')) + '</h4>' +
      '<blockquote class="ex-line" data-verse="' + esc(l.v) + '"><span class="muted small">' + esc(refShow(l.v)) + '</span></blockquote><p>' + esc(l.means) + '</p></div>';
  });
  body += '<div class="ex-part"><h4>' + icon('heart') + esc(t('Why it matters')) + '</h4><p>' + esc(r.why) + '</p>' + (r.ccc ? '<p class="small" style="margin:6px 0 0">' + esc(t('To go deeper')) + ': ' + esc(r.ccc) + '</p>' : '') + '</div>';
  if (r.see && r.see.length) body += '<div class="ex-part"><h4>' + icon('link') + esc(t('Read it with')) + '</h4><div class="ref-chips">' + r.see.map(refLink).join('') + '</div></div>';
  const top = '<div class="eyebrow">' + (r.at ? esc(t(r.at)) + ' · ' : '') + esc(kind) + ' · <span class="keep-ref">' + esc(refShow(r.ref)) + '</span></div><h3>' + esc(r.title) + '</h3><p class="ex-gist">' + esc(r.gist) + '</p>';
  const read = r.read && readHref(r.read) && opts.readLink !== false ? '<a class="btn ghost sm" href="' + readHref(r.read) + '">' + icon('book') + esc(t('Read it in the app')) + '</a>' : '';
  if (opts.open) return '<section class="card explain">' + top + body + (read ? '<div class="btn-row" style="margin:8px 0 0">' + read + '</div>' : '') + '</section>';
  return '<section class="card explain">' + top + '<details class="ex-more"><summary>' + esc(t('Explain it simply')) + icon('chevron') + '</summary>' + body + '</details>' + (read ? '<div class="btn-row" style="margin:8px 0 0">' + read + '</div>' : '') + '</section>';
}
// Fill in the quoted lines (Douay-Rheims in English, the Old Persian Version in Persian), after the page is drawn.
export function bindExplain(root) {
  root.querySelectorAll('blockquote.ex-line[data-verse]:not([data-done])').forEach(q => {
    q.dataset.done = '1';
    passage(q.dataset.verse).then(p => {
      const tmp = document.createElement('div'); tmp.innerHTML = p.html;
      const sc = tmp.querySelector('.scripture'); if (!sc) return;
      sc.querySelectorAll('.vn,.chap,p').forEach(n => n.remove());
      const text = sc.textContent.trim();
      q.innerHTML = '<span lang="' + (p.fa ? 'fa' : 'en') + '" dir="' + (p.fa ? 'rtl' : 'ltr') + '">“' + esc(text) + '”</span><cite>' + esc(refShow(q.dataset.verse)) + '</cite>';
      localizeDigits(q);
    }).catch(() => {});
  });
}

// ---------- How to read the readings (a short guide) ----------
export function guideHtml(openFirst) {
  const g = X().guide || [];
  return '<div class="card tight">' + g.map((x, i) => '<details class="acc"' + (openFirst && i === 0 ? ' open' : '') + '><summary><span>' + esc(x.title) + '</span><span class="plus">' + icon('plus') + '</span></summary><div class="body">' + x.body.split('\n\n').map(p => '<p>' + esc(p) + '</p>').join('') + '</div></details>').join('') + '</div>';
}

// ---------- All Bible names and words ----------
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ً-ٰٟ‌]/g, '');
export function wordsPage() {
  const w = W(), kinds = w.kinds || {}, order = Object.keys(kinds);
  const sorted = [...w.entries].sort((a, b) => a.name.localeCompare(b.name, isRTL() ? 'fa' : 'en'));
  let html = back('#/journey', t('Journey')) + head(t('Bible study'), t('Bible names and words'), w.intro) +
    '<div class="search-wrap">' + icon('search') + '<input type="search" id="wq" placeholder="' + esc(t('Search a name or word')) + '" aria-label="' + esc(t('Search a name or word')) + '"></div>' +
    '<div class="chips" id="wk" style="margin-bottom:12px"><button type="button" class="chip on" data-k="">' + esc(t('All')) + '</button>' + order.map(k => '<button type="button" class="chip" data-k="' + esc(k) + '">' + esc(kinds[k]) + '</button>').join('') + '</div>' +
    '<ul class="list card tight" id="wl">' + sorted.map(e => '<li data-k="' + esc(e.kind) + '" data-text="' + esc(norm([e.name, e.dr || '', e.faName || '', (e.match || []).join(' '), (e.faMatch || []).join(' '), e.short].join(' '))) + '"><button type="button" class="row" data-word="' + esc(e.id) + '"><span class="grow"><span class="title">' + esc(e.name) + (e.dr ? ' <span class="small muted" lang="en" dir="ltr">(' + esc(e.dr) + ')</span>' : '') + '</span><span class="sub">' + esc(e.short) + '</span></span><span class="chev">' + icon('chevron') + '</span></button></li>').join('') + '</ul>' +
    '<p class="empty" id="wempty" hidden>' + esc(t('Nothing matches. Try another spelling.')) + '</p>' +
    '<div class="section-title"><h2>' + esc(t('How to read the readings')) + '</h2></div>' + guideHtml(false);
  return {
    html, title: t('Bible names and words'),
    bind(root) {
      let kind = '';
      const apply = () => {
        const q = norm(root.querySelector('#wq').value.trim()); let n = 0;
        root.querySelectorAll('#wl > li').forEach(li => { const ok = (!kind || li.dataset.k === kind) && (!q || li.dataset.text.includes(q)); li.hidden = !ok; if (ok) n++; });
        root.querySelector('#wempty').hidden = n > 0;
      };
      root.querySelector('#wq').oninput = apply;
      root.querySelectorAll('#wk [data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; root.querySelectorAll('#wk [data-k]').forEach(x => x.classList.toggle('on', x === b)); apply(); });
    }
  };
}
