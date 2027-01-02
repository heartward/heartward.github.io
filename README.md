# RCIA Companion

A free, offline companion for people walking the journey into the Catholic faith (RCIA), and for those who come back to it.

Live at **https://rcia.app** (deployed from `main` after the checks pass; public, no sign-in). **https://heartward.github.io** (GitHub Pages, deployed from `main`) keeps serving the same code. A browser keeps saved data per address, so on heartward.github.io the Me tab has a Move to rcia.app button that opens rcia.app with the saved data in the link fragment, which no server receives. rcia.app takes it straight away when nothing is saved there, and otherwise asks whether to merge or replace.

## What is inside

- **First start**: the app asks for a name and email, kept on the phone only; the name heads Journey. Change them in Me, Name and email (`#/profile`).
- **Today**: the date, the feast or saint of the day with a short explanation (the Canadian calendar), the day's Mass readings and the Rosary mysteries of the day. Nothing about class progress.
- **Journey**: the person's name (with Catechumen or Candidate once chosen in the rites page), a countdown to Easter Sunday and the road to Easter, following the Symbolon sessions in four stages with their rites. Also what is next, this week's practice, the seasonal companions, anniversaries, the Bible study, faith and reason, questions, glossary and saints. Each session has a lesson, a reflection, prayers, sources and a private journal. After Easter: a first-year path and a welcome-back path.
- **Prayers** (`#/prayers`): the everyday prayers first (Sign of the Cross, Our Father, Hail Mary, Glory Be, the creeds), more prayers by kind, each with a practice mode, and the Rosary, Stations of the Cross and the Evening Examen.
- **Sacraments** (`#/sacraments`): the seven sacraments in their three groups, each explained on its own page (`#/sacrament/<id>`), with the Mass guide (when to sit, stand or kneel, the people's spoken parts and an at-Mass view, `#/mass-at`) and the Confession guide with an examination of conscience.
- **Me**: name and email, sacrament dates and anniversaries, patron saint, sponsor, keepsake, getting involved, parish info, settings (text size, light or dark, accent color: blue, wine, violet, gold or green), backup and a QR code to share the app.
- **This week** (`#/week`): for the current class, a memory verse (Douay-Rheims, public domain) with flashcards and audio, a Bible study with questions and notes, a review quiz, discussion questions to send to a sponsor, this Sunday's Gospel with a Lectio Divina guide, a saint of the week with a small action, and a weekly challenge. Plus a first Confession preparation page.
- **Between classes** (`#/daily-week/<session>` and `#/daily/<session>/<day>`): seven short days for every session, shown on Journey as "Today's step". Day 1 is the day after class and Day 7 is class day. Each day has a reading, something to think about with a journal line, a prayer and a small thing to do, and one of seven kinds: look back, Scripture, watch or listen (a video or podcast from a trusted Catholic teacher, with a summary for offline days), think it through (faith and reason, linked to the questions section), a story of a saint or convert, live it, and get ready for class (questions to bring). Set your class day in the week plan.
- **Advent companion** (`#/advent`): shown on Journey from the First Sunday of Advent. A short step for every day (Scripture, think, pray, do), following the Church's Advent calendar: weeks 1 to 3 by weekday, December 17 to 24 by date, Sunday Gospels by the A/B/C cycle. An Advent wreath that lights one candle per week (and the Christ candle at Christmas), the O Antiphons (December 17 to 23), feast notes and ways to keep Advent in Canada. Content in `content/en/advent.json` and `content/fa/advent.json`, code in `js/views/season.js`, progress in `state.seasons`.
- **Lent companion** (`#/lent`): shown on Journey from Ash Wednesday to Holy Saturday (then an Easter card through Divine Mercy Sunday). A step for every one of the 46 days (Ash Wednesday days `a-3..a-6`, weeks `w1..w5`, Holy Week `h-0..h-6`), with the Scrutiny Gospels on Sundays 3 to 5; prayer, fasting and almsgiving marked each day, my Lenten promises, a forty-day grid, the Church's practices as kept in Canada (CCCB, Share Lent), the rites for the elect and the Triduum. Content in `content/en/lent.json` and `content/fa/lent.json`.
- **Listen**: read-aloud for prayers, lessons and the Rosary using the phone's own voice, with a "say it after me" mode for memorizing.
- **Share with your class**: a welcome page (`#/welcome`) with a QR code and link for sponsors and classmates.
- **Search** across everything, offline.

## How it works

- Plain HTML, CSS and JavaScript modules. No build step, no server, no accounts, no ads.
- Personal data stays in the browser (`localStorage`). Settings has Save backup / Restore.
- Reminders are calendar files (`.ics`) that the phone's own calendar runs.
- A service worker caches everything, so the app works offline and can be added to the home screen.

## Files

| Path | What it holds |
| --- | --- |
| `index.html`, `css/styles.css` | Page shell and design |
| `js/main.js` | Routes and app chrome |
| `js/views/*.js` | One file per section: today, journey, pray (Prayers), learn (Sacraments), me, search |
| `js/speech.js` | Read-aloud (Web Speech API, no server) |
| `js/liturgy.js` | Easter date, moveable feasts and seasons, computed on the device |
| `js/i18n-es.js` | Spanish menu text (switched off for now: set `SPANISH = true` in `js/store.js` to bring it back) |
| `content/en/sessions.json` | Stages, rites and sessions. `status` is `draft` (written) or `outline` |
| `content/en/bible.json` | Bible study: guide, method, reading plans (My RCIA road, Mark, The big story) and the topic series (`kind: "topic"`: freedom, prayer, Mary, sacraments, virtue, parables, healing). Each study names a `prayer` (an id in prayers.json); `related` lists the library studies shown with each RCIA session. All studies are in one library at `#/bible-all`, with a filter per series and a search by title or passage. When you add a study, add its passage to `content/en/scripture.json` and `content/fa/passages.json` |
| `content/en/study.json` | Per-session memory verse, Bible study, quiz and discussion; weekly challenges, saint actions, Lectio Divina and first Confession guides |
| `content/en/daily.json`, `content/fa/daily.json` | The seven-day plans for every session (`js/views/daily.js`). Written in `kind` order: remember, scripture, watch, reason, story, live, class. `ref` is the modern verse reference used for Persian and the NRSV link; `dr` is the Douay-Rheims reference when its numbering differs (Psalms, a few others) |
| `content/en/prayers.json` | Prayers with category, text, meaning and sources |
| `content/en/guides.json` | Mass, basics, confession and Rosary guides |
| `content/en/sacraments.json` | The seven sacraments: group, what each is, its sign, who celebrates and receives it, what it gives, how it is celebrated, Scripture and Catechism |
| `content/en/celebrations.json` | The name and a short explanation of every feast and saint's day in the calendar, by the day keys of `content/liturgy/` |
| `content/liturgy/<year>.json`, `scripts/liturgy.mjs` | Each day of the year: the Church's day, its colour, its Mass reading citations and the saints kept that day, for the national calendar of Canada. Made by `node scripts/liturgy.mjs 2027 2032` from the [Liturgical Calendar API](https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI) (Apache-2.0); run it again with later years before 2032 ends. On a year with no file, Today shows the season and a link to the readings |
| `content/en/faq.json`, `glossary.json`, `saints.json`, `calendar.json`, `paths.json` | Questions, words, saints, feasts, and the first-year, welcome-back and get-involved paths |
| `content/es/prayers.json` | Spanish prayer texts |
| `js/i18n-fa.js` | Persian (فارسی) menu text, Bible book names and chart labels |
| `content/fa/*.json` | Persian translations of the content, keyed by the English text. Any text not in the map (for example a lesson edited later in English) shows in English until it is translated |
| `content/bible-fa/*.json` | The Old Persian Version (ترجمه قدیم, 1895, public domain), 66 books, from the eBible.org text (BibleNLP corpus) with verses missing there filled from a second copy. Joel 3:21, Malachi 4:4-6 and Ezekiel 25:5 were missing in both and were typed in; please check them against a printed copy |
| `content/fa/passages.json` | Bible study passages in the Old Persian Version, generated from `content/bible-fa` |
| `fonts/` | Vazirmatn, the Persian font, bundled so it works offline (SIL Open Font License) |
| `content/parish.json` | Settings for one parish (see below) |
| `scripts/check.mjs`, `tests/` | Content checks, the smoke test and the deploy receiver's test (see Checks and deploy) |
| `deploy/`, `scripts/deploy.sh`, `scripts/check-live.sh` | Publishing to rcia.app and checking the live site |

## Persian

Settings has a language switch: English or فارسی. Persian turns the whole app right to left, uses Persian digits and the Vazirmatn font, and shows dates on the Gregorian calendar with Persian month names (the Church year follows it). Prayers have a فارسی / English toggle. Read-aloud speaks Persian only when the phone has a Persian voice.

When English content changes, add the new English text and its Persian to the matching `content/fa/*.json` file. Bible references keep their English form in the data (it finds the passage and builds the NRSV link); the Persian is only for display.

## Setting it up for a parish

Fork the repo and edit `content/parish.json`:

```json
{
  "name": "St. Mary's",
  "program": "Symbolon",
  "meets": "Tuesdays at 7 pm, parish hall",
  "welcome": "We are glad you are here.",
  "contacts": [{ "name": "Ana", "role": "RCIA coordinator", "phone": "555-0100", "email": "rcia@example.org" }],
  "notes": { "sym1-03": "Bring a Bible to class this week." },
  "order": ["s01", "sym1-01", "s03"]
}
```

`name` shows under the app name in the top bar; a parish name the person enters under Me, My parish takes its place. `notes` adds a parish note to a session by its id. `order` (optional) lists session ids in your parish's order; sessions not listed are hidden.

After changing any file, bump `CACHE` in `sw.js` (for example `heartward-v4`) so returning visitors get the update.

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Checks and deploy

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and on `main`:

- `npm run check`: every JSON file parses, the ids content files point at exist (session stages and prayers, the prayer of each Bible study and plan day), `sw.js` lists every file the app runs on and each listed file exists, `deploy/site-files` ships all of them, and every script parses.
- `npm run lint`: ShellCheck on the shell scripts, and actionlint on the workflow.
- `npm run test:deploy`: the server's deploy receiver (needs Linux, as on the server).
- `npm run smoke`: Playwright opens the app on a phone-sized Chromium, draws each main tab and a lesson, and fails on any error. `BASE_URL=https://rcia.app npm run smoke` runs it against the live site, except `tests/move.spec.mjs`, which serves both addresses from this checkout and is skipped there.

To run them locally: `npm ci`, `npx playwright install chromium`, then the commands above.

After every merge to `main`:

- **deploy**, once the checks pass, sends the site's files (`deploy/site-files`) as a tar over SSH to the staging server. The deploy key there may run only `deploy/rcia-receive`, which unpacks the upload into a new release folder and switches `current` to it, keeping the last three. Caddy serves `current` at rcia.app with its own certificates, and www.rcia.app redirects there. The job then checks that rcia.app answers without a redirect and serves this commit's files (`scripts/check-live.sh`), and runs the smoke test against it. The key and server address live in the `staging` environment, which only `main` can use.
- **mirror** pushes `main` to a private copy on git.boredgoose.ca (fast-forward only). Its key lives in the `gitlab-mirror` environment.

Setting up a server once, as root: copy `deploy/setup-server.sh`, `deploy/rcia-receive` and `deploy/rcia.app.caddy` to one folder and run `./setup-server.sh '<deploy public key>'`. It creates the deploy user, the site's folder and the Caddy site, and reloads Caddy only if the whole configuration validates. `deploy/cloudflare-dns.sh` points the domain's A, AAAA and www records at the server in Cloudflare (DNS only).

Content is a draft and should be reviewed by a catechist or priest before sharing widely.
