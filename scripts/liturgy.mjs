// Builds content/liturgy/<year>.json: for each day of a year, the day's celebration in the liturgical calendar of
// Canada, the saints remembered that day, its colour and the citations of the Mass readings.
//
// Source: the Liturgical Calendar API by John Romano D'Orazio and contributors (Apache License 2.0),
// https://litcal.johnromanodorazio.com and https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI.
// On a memorial the API gives the memorial's own readings, while the readings heard at Mass are usually the
// weekday's, so those come from the project's weekday lectionary files.
//
// Run: node scripts/liturgy.mjs 2027 2032   (first and last civil year; needs the internet)
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = 'https://litcal.johnromanodorazio.com/api/dev/calendar/nation/CA/';
const COMMIT = '2cce12cc15be8f38a3775770defe386d94ebca02';
const LECTIONARY = 'https://raw.githubusercontent.com/Liturgical-Calendar/LiturgicalCalendarAPI/' + COMMIT + '/jsondata/sourcedata/rite/roman/lectionary/';
const WEEKDAY_BOOKS = ['feriale_per_annum_I', 'feriale_per_annum_II', 'feriale_tempus_adventus', 'feriale_tempus_nativitatis', 'feriale_tempus_paschatis', 'feriale_tempus_quadragesimae'];
const root = fileURLToPath(new URL('..', import.meta.url));

// Celebrations that are not the whole Church's day: a church's own dedication, and the bishop's morning Mass.
const SKIP = new Set(['DedicationUnknown', 'HolyThursChrism']);
// Memorials whose readings the Lectionary gives as their own, used in place of the weekday's.
const PROPER = new Set(['MaryMotherChurch', 'StBarnabasAp', 'StMartha', 'BeheadingJohnBaptist', 'OurLadyOfSorrows', 'GuardianAngels', 'ImmaculateHeart']);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY = /^(OrdWeekday|AdventWeekday|LentWeekday|EasterWeekday)(\d+)(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)$/;
export const isPattern = k => WEEKDAY.test(k) || /^(OrdSunday|Advent|Lent|Easter)\d+$/.test(k) || /^(AdventWeekdayDec|ChristmasWeekdayDec|ChristmasWeekdayJan)\d+$/.test(k) ||
  /^DayAfterEpiphany(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)$/.test(k) || /^(Thursday|Friday|Saturday)AfterAshWednesday$/.test(k);
const LABEL = { first_reading: 'first', second_reading: 'second', third_reading: 'third', fourth_reading: 'fourth', fifth_reading: 'fifth', sixth_reading: 'sixth', seventh_reading: 'seventh', epistle: 'epistle', gospel: 'gospel', palm_gospel: 'palm' };

const get = async url => {
  const r = await fetch(url, { headers: { Accept: 'application/json', 'Accept-Language': 'en-CA' } });
  if (!r.ok) throw new Error(url + ' answered ' + r.status);
  return r.json();
};

// [[label, citation], ...] in the order of the Mass. "A|B" means either one may be read.
function readings(r) {
  if (!r || typeof r !== 'object') return [];
  if (!('gospel' in r)) r = r.day || r[Object.keys(r)[0]];
  return Object.entries(r).filter(([k, v]) => v && (LABEL[k] || k.startsWith('responsorial_psalm')))
    .map(([k, v]) => [LABEL[k] || 'psalm', v.split('|').map(s => s.trim()).join(' | ')]);
}

const iso = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const weekday = s => new Date(s + 'T00:00:00Z').getUTCDay();

// The weekday a memorial falls on, which the calendar does not list: named from the other days of its week.
function weekdayKey(date, byDate, epiphany, baptism) {
  const [, m, dd] = date.split('-').map(Number), wd = weekday(date);
  if (m === 12 && dd >= 17 && dd <= 24) return 'AdventWeekdayDec' + dd;
  if (m === 12 && dd >= 29) return 'ChristmasWeekdayDec' + dd;
  if (m === 1 && date < baptism) return date < epiphany ? 'ChristmasWeekdayJan' + dd : 'DayAfterEpiphany' + DAYS[wd];
  for (let k = 1; k <= 6; k++) for (const other of [addDays(date, -k), addDays(date, k)]) {
    // Only days in the same Sunday-to-Saturday week share the week's number.
    if (Math.abs(weekday(other) - wd) !== k) continue;
    for (const e of byDate[other] || []) {
      const x = WEEKDAY.exec(e.event_key);
      if (x) return x[1] + x[2] + DAYS[wd];
    }
    if ((byDate[other] || []).some(e => /AfterAshWednesday$|^AshWednesday$/.test(e.event_key))) return DAYS[wd] + 'AfterAshWednesday';
  }
  return null;
}

async function build(year, tables) {
  const cal = await get(API + year + '?year_type=CIVIL');
  const events = cal.litcal.filter(e => !e.is_vigil_mass && !SKIP.has(e.event_key) && e.year === year);
  const byDate = {};
  for (const e of events) (byDate[e.date.slice(0, 10)] = byDate[e.date.slice(0, 10)] || []).push(e);
  const dateOf = k => (events.find(e => e.event_key === k) || {}).date.slice(0, 10);
  const epiphany = dateOf('Epiphany'), baptism = dateOf('BaptismLord');
  const per = tables[year % 2 ? 'feriale_per_annum_I' : 'feriale_per_annum_II'];
  const weekdayReadings = k => per[k] || WEEKDAY_BOOKS.slice(2).map(b => tables[b][k]).find(Boolean);
  const days = {}, problems = [];
  for (let date = year + '-01-01'; date <= year + '-12-31'; date = addDays(date, 1)) {
    const evs = (byDate[date] || []).slice().sort((a, b) => b.grade - a.grade);
    if (!evs.length) { problems.push(date + ' has no celebration'); continue; }
    const high = evs.find(e => e.grade >= 4);
    const saints = high ? [] : evs.filter(e => e.grade >= 1 && !isPattern(e.event_key));
    let day = high || evs.find(e => isPattern(e.event_key));
    let key = day ? day.event_key : weekdayKey(date, byDate, epiphany, baptism);
    if (!key) { problems.push(date + ': no weekday found for ' + evs.map(e => e.event_key).join(', ')); continue; }
    const memorial = saints.find(e => e.grade === 3);
    let r;
    if (high) r = readings(high.readings);
    else if (memorial && PROPER.has(memorial.event_key)) r = readings(memorial.readings);
    else r = readings(day ? day.readings : weekdayReadings(key));
    if (!r.length) problems.push(date + ': no readings for ' + key);
    const colour = ((memorial || high || day || evs[0]).color || [])[0] || 'green';
    const entry = { d: key, c: colour === 'purple' ? 'violet' : colour, r };
    const s = [...new Set(saints.map(e => e.event_key.replace(/^SatMemBVM\d+$/, 'SatMemBVM')))];
    if (s.length) entry.s = s;
    days[date.slice(5)] = entry;
  }
  return { days, problems };
}

const [first, last] = process.argv.slice(2).map(Number);
if (!first) { console.error('usage: node scripts/liturgy.mjs <first year> [last year]'); process.exit(2); }
const tables = Object.fromEntries(await Promise.all(WEEKDAY_BOOKS.map(async b => [b, await get(LECTIONARY + b + '/en.json')])));
const named = JSON.parse(readFileSync(root + 'content/en/celebrations.json', 'utf8'));
mkdirSync(root + 'content/liturgy', { recursive: true });
let bad = 0;
for (let y = first; y <= (last || first); y++) {
  const { days, problems } = await build(y, tables);
  const keys = new Set(Object.values(days).flatMap(x => [x.d, ...(x.s || [])]).filter(k => !isPattern(k)));
  for (const k of keys) if (!named[k]) problems.push(k + ' has no entry in content/en/celebrations.json');
  problems.forEach(p => console.error(y + ' ' + p));
  bad += problems.length;
  writeFileSync(root + 'content/liturgy/' + y + '.json', JSON.stringify({ year: y, source: 'Liturgical Calendar API (Apache-2.0), national calendar of Canada', days }) + '\n');
  console.log('wrote content/liturgy/' + y + '.json');
}
process.exit(bad ? 1 : 0);
