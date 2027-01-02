// Today: the date, what the Church celebrates with a short explanation, the day's Mass readings and the Rosary mysteries.
import { data, liturgyDay } from '../data.js';
import { icon } from '../icons.js';
import { esc, t, fmtDate, isRTL, safeUrl } from '../ui.js';
import { season, seasonColor, upcoming, rosaryForDay } from '../liturgy.js';
import { readingsUrl } from './more.js';
import { adventMass, christmasMass } from './season.js';
import { refShow } from '../explain.js';

export function view() {
  const now = new Date(), day = liturgyDay(now);
  const s = data.calendar.seasons[season(now)];
  let html = '<section class="hero today-hero" aria-labelledby="today-h">' +
    '<div class="season-chip"><span class="season-dot" style="background:' + seasonColor[(day && day.c) || s.color] + '"></span>' + esc(t(s.name)) + '</div>' +
    '<h1 id="today-h">' + esc(fmtDate(now)) + '</h1></section>';
  html += celebration(day, now, s) + readings(day, now) + rosary(now);
  return { html, title: t('Today') };
}

// ---------- The saint or feast of the day ----------
// Day keys of saints; other memorials (of Mary, of a church's dedication, Canada Day) are not titled as a saint's day.
const SAINT = /^(Sts?|Bl)[A-Z]|Martyrs|Saints|Founders|Kateri|JuanDiego|JohnBaptist/;
function celebration(day, now, s) {
  const C = data.celebrations || {}, card = (name, about) => '<h3>' + esc(name) + '</h3>' + (about ? '<p>' + esc(about) + '</p>' : '');
  let title, body;
  if (day && C[day.d]) {
    title = t('Feast of the day');
    body = card(C[day.d].name, C[day.d].about);
  } else if (day && day.s && day.s.some(k => C[k])) {
    const ks = day.s.filter(k => C[k]);
    title = t(!ks.every(k => SAINT.test(k)) ? 'Today in the Church' : ks.length > 1 ? 'Saints of the day' : 'Saint of the day');
    body = ks.map(k => card(C[k].name, C[k].about)).join('');
  } else {
    // No file for this year: the feasts and saints the app lists itself, or else the season.
    const up = day ? [] : upcoming(data.calendar, data.saints.saints, new Date(now.getFullYear(), now.getMonth(), now.getDate()), 1);
    title = t('Today in the Church');
    body = card(day ? dayName(day.d) : up.length ? up[0].name : t(s.name), s.about);
  }
  return '<div class="section-title"><h2>' + esc(title) + '</h2><a href="#/calendar">' + esc(t('Calendar')) + '</a></div>' +
    '<section class="card celebration">' + body + '</section>';
}

// ---------- The day's Mass readings ----------
const LABEL = { first: 'First reading', psalm: 'Psalm', second: 'Second reading', gospel: 'Gospel', palm: 'Gospel at the procession with palms', third: 'Third reading', fourth: 'Fourth reading', fifth: 'Fifth reading', sixth: 'Sixth reading', seventh: 'Seventh reading', epistle: 'Epistle' };
function readings(day, now) {
  const explained = adventMass(now) || christmasMass(now);
  const list = day && day.r.length ? '<dl class="reading-list">' + day.r.map(([k, ref]) => '<div><dt>' + esc(t(LABEL[k] || k)) + '</dt><dd>' +
    ref.split(' | ').map(x => esc(refShow(x))).join(' <span class="muted">' + esc(t('or')) + '</span> ') + '</dd></div>').join('') + '</dl>' : '';
  return '<div class="section-title"><h2>' + esc(t('Readings')) + '</h2><a href="#/readings">' + esc(t(explained ? 'Explained simply' : 'How to read them')) + '</a></div>' +
    '<section class="card">' + list +
    '<a class="btn soft block" href="' + esc(safeUrl(readingsUrl(now))) + '" target="_blank" rel="noopener">' + icon('book') + esc(t('Open today\'s readings')) + icon('external') + '</a></section>';
}

// ---------- The Rosary mysteries for the day ----------
function rosary(now) {
  const m = data.guides.rosary.mysteries[rosaryForDay(data.guides, now)];
  return '<div class="section-title"><h2>' + esc(t('Rosary')) + '</h2></div>' +
    '<section class="card"><h3>' + esc(t(m.name)) + '</h3><ol class="mystery-list">' + m.items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
    '<a class="btn soft block" href="#/rosary">' + icon('rosary') + esc(t('Pray the Rosary')) + '</a></section>';
}

// ---------- Names of the ordinary days ----------
// Weekdays and Sundays of the seasons have no entry in content/en/celebrations.json; their names are built from the
// day key the liturgy files use (OrdWeekday2Thursday, Lent3, ChristmasWeekdayJan4, FridayAfterAshWednesday ...).
const UNITS = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'];
const TEENS = ['Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth'];
const ordEn = n => n < 10 ? UNITS[n] : n < 20 ? TEENS[n - 10] : n % 10 ? (n < 30 ? 'Twenty-' : 'Thirty-') + UNITS[n % 10] : n < 30 ? 'Twentieth' : 'Thirtieth';
const FA_ORD = ['', 'اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم', 'یازدهم', 'دوازدهم', 'سیزدهم', 'چهاردهم', 'پانزدهم', 'شانزدهم', 'هفدهم', 'هجدهم', 'نوزدهم', 'بیستم'];
const FA_UNIT = ['', 'یکم', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم'];
const ordFa = n => n <= 20 ? FA_ORD[n] : n === 30 ? 'سی‌ام' : (n < 30 ? 'بیست' : 'سی') + ' و ' + FA_UNIT[n % 10];
const FA_DAY = { Sunday: 'یکشنبهٔ', Monday: 'دوشنبهٔ', Tuesday: 'سه‌شنبهٔ', Wednesday: 'چهارشنبهٔ', Thursday: 'پنجشنبهٔ', Friday: 'جمعهٔ', Saturday: 'شنبهٔ' };
const FA_SEASON = { Ord: 'زمان عادی', Advent: 'ایام انتظار میلاد', Lent: 'ایام روزهٔ بزرگ', Easter: 'زمان عید پاک' };
export function dayName(key) {
  const fa = isRTL(), ord = n => fa ? ordFa(n) : ordEn(n);
  let m = /^(Ord|Advent|Lent|Easter)Weekday(\d+)(\w+day)$/.exec(key);
  if (m) return fa ? FA_DAY[m[3]] + ' هفتهٔ ' + ord(+m[2]) + ' ' + FA_SEASON[m[1]] : m[3] + ' of the ' + ord(+m[2]) + ' Week ' + (m[1] === 'Ord' ? 'in Ordinary Time' : 'of ' + m[1]);
  if ((m = /^(OrdSunday|Advent|Lent|Easter)(\d+)$/.exec(key))) {
    const sea = m[1] === 'OrdSunday' ? 'Ord' : m[1], n = +m[2];
    const name = fa ? 'یکشنبهٔ ' + ord(n) + ' ' + FA_SEASON[sea] : ord(n) + ' Sunday ' + (sea === 'Ord' ? 'in Ordinary Time' : 'of ' + sea);
    return sea === 'Easter' && n === 2 ? name + (fa ? '، یکشنبهٔ رحمت الهی' : ', Divine Mercy Sunday') : name;
  }
  if ((m = /^AdventWeekdayDec(\d+)$/.exec(key))) return fa ? FA_SEASON.Advent + '، ' + m[1] + ' دسامبر' : 'Advent weekday, December ' + m[1];
  if ((m = /^ChristmasWeekdayDec(\d+)$/.exec(key))) return fa ? 'روز ' + ordFa(m[1] - 24) + ' از هشت روز میلاد' : ordEn(m[1] - 24) + ' Day in the Octave of Christmas';
  if ((m = /^ChristmasWeekdayJan(\d+)$/.exec(key))) return fa ? 'ایام میلاد، ' + m[1] + ' ژانویه' : 'Christmas weekday, January ' + m[1];
  if ((m = /^DayAfterEpiphany(\w+day)$/.exec(key))) return fa ? FA_DAY[m[1]] + ' پس از ظهور خداوند' : m[1] + ' after Epiphany';
  if ((m = /^(\w+day)AfterAshWednesday$/.exec(key))) return fa ? FA_DAY[m[1]] + ' پس از چهارشنبهٔ خاکستر' : m[1] + ' after Ash Wednesday';
  return ((data.celebrations || {})[key] || {}).name || '';
}
