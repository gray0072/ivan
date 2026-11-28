# Dev Life — the contracts

Part of [SPEC.md](../SPEC.md), written in session 1 by the integrator ([plan.md › Rules](plan.md#rules-that-make-parallel-work-safe)). Everything the parallel tracks share: the files and their owners, the globals, the state, time, the events, the data formats, the effects, the save, the texts, the UI and drawing APIs, the fixtures, the sections of the shared files. **Frozen for a session**: a track that finds a contract wrong does not change it — it works around it with a `// CONTRACT:` note and says so in its report; the integrator changes this file between sessions. The code that already implements a contract is named in each part — read it, it is short.

Settled before the data (SPEC.md › Open questions): **money** is one currency in Swedish-kronor magnitudes, written as plain numbers with no currency sign (`3 420`); **PC parts** have real model names of the top brands; **the university** is a 4-year bachelor's with an optional 2-year master's.

## 1. Files, globals, owners

Plain scripts, not modules (docs/code-layout.md). **Each file declares exactly one global** (plus small helpers named below), a top-level `const` — or `let` for the state `S`. Names: `data/` tables in `UPPER_SNAKE`, modules in `PascalCase`, a UI module's name ends in `UI`/`Tab`/`View` when a sim or data name is taken. A new global name needs the integrator (collisions are silent across plain scripts). `index.html` lists every file below in this order, each with `?v=N`; tracks never add a `<script>` and never bump `?v=N`.

| File | Global | Owner (S = session, A–D = track) |
|---|---|---|
| `data/icons.js`, `core/icons.js` | `ICONS`, `Icons` | generated: `node tools/icons-build.js dev-life` (integrator runs it) |
| `constants.js` | many consts, in sections (§ 16) | sections' owners |
| `data/meters.js` | `METERS`, `ACTIVITIES`, `METER_IDS`, `ACTIVITY_IDS` | integrator |
| `data/eras.js` | `CHAPTERS`, `HISTORY`, `INFLATION` | integrator (chapters) → S4·B |
| `data/market.js` | `MARKET` | S3·A |
| `data/university.js` | `UNI` | S2·A |
| `data/skills.js` | `SKILLS`, `SKILL_IDS`, `SKILL_LEVEL_NAMES` · `SKILL_FIELDS` | integrator (the list, frozen ids) · S3·A (`SKILL_FIELDS`, its own section) |
| `data/jobs.js` | `COMPANY_KINDS`, `TITLES`, `OFFER_TEMPLATES`, `PERKS` | S3·A |
| `data/parts.js` | `PARTS`, `MACHINES`, `TYPICAL_PC`, `PRICE_SPIKES` | S3·B |
| `data/desk.js` | `DESK_ITEMS` | S3·B |
| `data/homes.js` | `HOMES` | S4·A |
| `data/events.js` | `EVENT_CARDS` | S2·B (student section), S4·B (other section) |
| `data/questions.js` | `QUESTIONS` | S3·A |
| `data/codex.js` | `CODEX` | S4·B |
| `data/glossary.js` | `GLOSSARY` | S2·B (uni, money, health section), S4·B (other section) |
| `data/goals.js` | `WHEEL`, `WHEEL_IDS`, `DREAMS`, `CHAPTER_GOALS`, `ACHIEVEMENTS` | integrator (wheel) → S4·B |
| `data/lang-ru.js`, `data/lang-sv.js` | `TEXT_RU`, `TEXT_SV` | sections' owners |
| `core/bus.js` | `Bus` | integrator |
| `core/rng.js` | `Rng` | integrator |
| `core/calendar.js` | `Cal` | integrator |
| `core/storage.js` | `KEYS`, `KEY_PREFIX`, `Store` | integrator → S5·B |
| `core/i18n.js` | `I18N`, `tr`, `fmtNum`, `fmtMoney`, `fmtDelta`, `fmtDate`, `fmtDateLong`, `fmtMonth`, `fmtTime`, `monthShort`, `weekdayShort`, `LANGS` | integrator |
| `core/audio.js` | `AudioEngine` | S5·D |
| `core/cursor.js` | — (self-starting) | integrator |
| `core/update.js` | `AppUpdate` | integrator (S7) |
| `sim/state.js` | `S`, `State` | integrator |
| `sim/clock.js` `routine.js` `meters.js` `body.js` `money.js` `skills.js` `events.js` `yearlog.js` `save.js` | `Clock` `Routine` `Meters` `Body` `Money` `Skills` `Events` `YearLog` `Save` | S1·A (body's illness/burnout S4·A, yearlog's closing S5·A, save hardened S5·B) |
| `sim/university.js` | `University` | S2·A |
| `sim/market.js` `career.js` `offers.js` | `Market` `Career` `Offers` | S3·A |
| `sim/computer.js` | `Computer` | S3·B |
| `sim/people.js` `home.js` `autopilot.js` | `People` `Home` `Autopilot` | S4·A |
| `sim/goals.js` `gallery.js` | `Goals` `Gallery` | S5·A |
| `sim/cheats.js` | `Cheats` | integrator |
| `art/palette.js` `hero.js` | `Palette` `HeroArt` | S1·B (hero's aging and clothes S4·D) |
| `art/rooms.js` | `RoomsArt` | S1·B dorm → S2·C dorm + shared flat → S4·D the rest |
| `art/furniture.js` `people.js` | `FurnitureArt` `PeopleArt` | S4·D |
| `art/pc-parts.js` `city.js` | `PartsArt` `CityArt` | S3·D |
| `art/flag-*.svg` | — | integrator (copied from `assets/`) |
| `render/scene.js` | `Scene` | S1·B → S2·C |
| `render/vignettes.js` | `Vignettes` | S2·C (student places) + S3·D (work and life places) |
| `render/desk.js` `assembly.js` | `DeskView` `AssemblyView` | S4·C |
| `render/photo.js` | `Photo` | S5·C |
| `ui/glossary.js` | `Glossary`, `trh` | integrator wrote `plain`/`html`/`trh` → S2·D |
| `ui/why.js` `card.js` `tabs.js` `hud.js` `routine.js` `start.js` `pause.js` `tabs/uni.js` `tabs/money.js` | `Why` `Cards` `Tabs` `HUD` `RoutineUI` `StartScreen` `PauseMenu` `UniTab` `MoneyTab` | S2·D |
| `ui/tabs/career.js` `tabs/learn.js` `offer-compare.js` `interview.js` `profile.js` `market-chart.js` | `CareerTab` `LearnTab` `OfferCompare` `InterviewUI` `Profile` `MarketChart` | S3·C |
| `ui/tabs/pc.js` `shop.js` `assembly.js` `codex.js` | `PcTab` `Shop` `AssemblyUI` `CodexUI` | S4·C |
| `ui/tabs/life.js` | `LifeTab` | S4·D (the 🏠 tab: people, home) |
| `ui/tabs/goals.js` `birthday.js` `memoir.js` `gallery.js` | `GoalsTab` `Birthday` `Memoir` `GalleryUI` | S5·C |
| `ui/sounds.js` | `Sounds` | S5·D |
| `game.js` | `Game` | integrator |
| `tools/sim-files.js` | (Node module) | integrator → S1·A |
| `tools/fixtures/*.js`, `tools/fixtures-check.js` | `FIXTURES` (on `globalThis`) | integrator → S3·A (`make-fixtures.js` generates them) |
| `tools/life-bot.js` `save-check.js` | — | S1·A (save-check S5·B) |
| `tools/terms-check.js` · `make-fixtures.js` · `parts-check.js` · `balance-report.js` | — | S2·B · S3·A · S3·B · S6·A |

Every stub already holds its header (what it does, its owner, its contract part) and the API it will offer. **A file is written only by its owner**; everything else is read-only for a track.

## 2. The ground rules of the code

- **sim/ never touches the DOM, the canvas, audio or `tr()`**, and never reads the settings: it changes `S`, emits `Bus` events and returns data. Everything in `constants.js`, `data/`, `core/bus|rng|calendar|storage.js` and `sim/` runs in Node (§ 14). A sim file may use `Cal`, `Rng`, `Bus`, `Store` (only `save.js`, `yearlog.js`, `gallery.js`) and the data tables.
- **render/ and ui/ never write `S`** — they read it and call sim functions to act (`Events.choose`, `Routine.set` …). The one exception is `S.ui` (where the player was), written by the screens.
- **The sim works on the global `S`** (the repo's style). Functions take no state argument; a pure preview takes explicit inputs (`Routine.preview(plans)`). The bot and the fixtures set `S = …` and call the same functions.
- **Randomness (core/rng.js):** every random choice of the sim goes through `Rng.float / int / range / chance / pick / weighted / normal / shuffle`, which read and advance `S.rng` (a uint32 in the state, mulberry32). **`Math.random()` never appears in sim/.** render/ and ui/ never call those (a drawing would change the life): they use `Rng.stream(seed)`, an independent generator — seed it from ids and days (`Rng.stream(Rng.hash('weather', day))`) so a picture is the same every time. `Rng.hash(...)` is FNV-1a 32-bit. The same seed and the same inputs must give the same life (the bot runs twice and compares).
- **Real time stays out of the sim.** `Date.now()` is used only by game.js (the seed of a new life), the save envelope's `savedAt` and the tab lock.
- **Constants:** every tuning number in `constants.js` (§ 16), in the owner's section; data tables in `data/`. A purely visual constant (a colour, a sprite size) may stay in its art/render module.
- **Headers:** every file starts with a comment: what it is, who uses it, its owner. LF line endings, no inline scripts or styles, every visible text through `tr()`.

## 3. Time

Implemented in `core/calendar.js` (`Cal`), `sim/state.js`, `game.js`.

- **`S.hour`** — whole game hours since **2010-01-01 00:00** (an integer; 1 Sep 2010 08:00 = 5840). No time zones, no daylight saving, no JS `Date`. **`S.frac`** 0..1 is the screen's minute inside the hour (written by game.js, saved, never read by the sim).
- **The step is one hour.** `Clock.step()` runs the hour `[S.hour, S.hour + 1)` and then increments `S.hour`. The order inside a step is fixed: routine (the activity of this hour → `S.now`) → meters → body → money → skills → university / career → people → events → goals → year log. At `S.hour % 24 === 0` the day's work runs before the hour (daily effects, then `day`); on Monday 00:00 the week's; on the 1st 00:00 the month's (the old month closes first); on the hero's birthday 00:00 the birthday's.
- **Days:** `Cal.dayOfHour(h)`, `Cal.date(day)` → `{ y, m, d, dow, doy }`, weeks start on **Monday (dow 0)**, `Cal.isWeekend(day)` (dow 5, 6). `Cal.at(hour)` adds `h` and `day`. `Cal.hourOf(y, m, d, h)`, `Cal.parse('2014-06' | '2022-11-30')`, `Cal.ym(hour)` → `'2016-03'`, `Cal.monthIndex(hour)` (0 = Jan 2010), `Cal.yearF(hour)` (2016.2, for curves), `Cal.season(m)`, `Cal.age(born, hour)`, `Cal.birthday(born, n)`.
- **Dates in data/** are strings: `'YYYY'`, `'YYYY-MM'`, `'YYYY-MM-DD'`; `from` is inclusive from its first day, `to` inclusive to its last day.
- **The start:** `START_DATE` = 1 Sep 2010 08:00, the hero 18 (`DEFAULT_BIRTH` **30 August 1992**: 18 two days before the first day; the start screen accepts any birth date 1991-09-02 … 1992-09-01, which keeps 18 on the first day). The story ends on the **50th birthday** (`STORY_END_AGE`): 30 August 2042 by default, from September 2041 to 1 September 2042 for another birth date.
- **Speeds** (`constants.js › time`): `DAY_SECONDS = [0, 2, 1, 0.4]` real seconds per game day for ⏸ ▶ ▶▶ ▶▶▶. game.js turns real seconds into `S.frac` and calls `Clock.advance(whole hours)`; `Clock.advance` stops early when a card that pauses opens and returns the hours done. ⏭ calls `Clock.nextEvent(maxHours)`.
- **Chapters:** `S.chapter` 1..7 by `CHAPTERS[n].from/to` (data/eras.js); the clock emits `chapter` when it changes.

## 4. The state `S`

The one source: `sim/state.js` → `State.newLife(opts)`; read it — the comments give every field's meaning and unit. Plain JSON only (no class instances, no `undefined`, no functions, no `Infinity`), so a save is `JSON.stringify(S)`. Ids, never translated text. Top level:

```js
{
  v: 1, seed, rng,                       // rng: the uint32 state of Rng (§ 2)
  difficulty: 'easy' | 'medium' | 'hard', difficultyLog: [{ from: hour, level }], cheated: false, start: 'freshman',
  hour, frac, chapter,                   // § 3
  hero:    { name, born: { y, m, d }, look: { body: 'a'|'b', skin: 0..4, hair: 'short'|'long'|…, hairColor: 0..5, eyes, beard }, heightCm, weightKg, glasses },
  meters:  { energy, rest, fitness, health, back, mood, calm, spark, friends, love },   // 0..100; love null without a partner
  body:    { sleepDebt, burnout, lessonUntil, illness: null | { id, from, until, treated }, sickDaysYear, sports: { kind: { since, hoursYear } }, checkup },
  calc:    { focus, weightBand, burnoutHot, weekly: { meterId: per week } },   // derived each hour, for the screens
  now:     { act, until: hour, place: 'home' | 'out', vignette: id | null, detail: subject / skill / sport kind | null },
  routine: { plans: { weekday: { activityId: hours }, weekend: {…} }, choices: { learn, method, uniShare, sport, hobby, side },
             preset, own: [null, null], special: null | { kind, from, until } },
  money:   { cash, savings, fund, priceIndex, fixed: [{ id, kind, amount, ref }], month: { ym, in: { line: kr }, out: {…} },
             history: [{ ym, in, out, cash, worth }] (≤ 24), installments, mortgage, tight, shared, gifts },
  skills:  { skillId: { lvl: 0..10, xp, best, used: hour | null } },
  learn:   { queue: [{ skill, target, method }], owned: {}, certificates: [] },
  uni:     { status, degree, year, term, phase, subjects: [{ id, progress, attendance, grade, tries }], debts, grades, avg,
             stipend: { level: 'none'|'social'|'base'|'increased'|'named', until }, background, parentsHelp, job, clubs,
             electives, projects, thesis, internship, exchange, contest, diploma },
  job:     null | offer (§ 9) + { performance: 0..100, since, nextReview },
  career:  { history: [{ title, kind, company, from, to, why }], reputation: 0..100, portfolio: [{ kind, id, hour }], talks,
             openToOffers, offers: [offer], interview, raiseAsked, side, unemployed },
  market:  { demand: { skillId: 0.5..2 }, juniors, shocks, news },
  home:    { id, since, comfort, furniture: [ids], food: { fast, cook, canteen, delivery } (shares, sum 1), coffee, helpers: [ids],
             commute: { dist, means }, abroad },
  computer:{ machines: [{ id, model, kind, origin, since, built, parts: { slot: id | [ids] }, wear: { partId: 0..1 }, perf }],
             main, orders, boxes, assembly, backup: 'none'|'external'|'nas'|'cloud', ups, mining },
  desk:    { items: { desk, chair, monitor, arm, keyboard, mouse, lamp, headphones, webcam }, extras: [ids] },
  people:  { partner: null | { name, look, stage, since, met, job: { field, salary, hours } }, kids: [{ id, name, born, look, bond }],
             friends: [{ id, name, bond, since }], parents: { helped, needs }, pet, looking, mentor },
  events:  { open: instance | null, queue: [instance], later: [{ card, at }], seen: { cardId: n }, last: { cardId: hour }, feed: [entry] },
  autopilot: { on, rules: [] },
  goals:   { dreams: [ids] (3), dreamsSetChapter, chapter: { n, career, health, life }, stars, dreamsDone, achievements, album, wheel: { wheelId: 0..10 }, records },
  log:     { from, hours: { activityId: h }, money: { in, out }, sick, cards, months },   // this year only (§ 11)
  flags: {}, ui: { tab, dict, shop }, nextId
}
```

- **Machine parts** use slots `cpu, board, ram: [ids], storage: [ids], gpu, psu, case, cooler, fans: [ids], screen` (a laptop's own screen). `perf = { build, multi, load, gfx, quiet }` is cached by `Computer` against the year's need, **1 = enough**; until S3·B, the numbers written by `State` / the fixtures stand.
- **New fields:** a track that needs one adds it in its own module (an `ensure()` run by its first function: `S.uni.exchange = S.uni.exchange || null`) under the key its area owns, marks it `// CONTRACT:` and reports it; the integrator moves it into `newLife` between sessions. Never rename or remove a field.
- `State.id(prefix)` → `'c12'` (instances, offers, machines); `State.age()`; `State.clone()`.

## 5. Meters, activities, skills, the wheel

Ids are frozen (`data/meters.js`, `data/skills.js`, `data/goals.js`):

- **Meters:** `energy rest fitness health back mood calm spark friends love kids` — `kids` is not in `S.meters`: it is each child's `bond`, the HUD shows the lowest. Colour bands ≥ 70 / 40–69 / 20–39 / < 20.
- **Activities** (the routine's keys, hours a day, 0.5 steps, **each plan sums to 24**): `sleep classes work commute study side sport family friends hobby chores`. `classes`, `work`, `commute`, `chores` are fixed by the situation (grey); `classes` set below the timetable is skipping. `work` is any job, the student job included. `place: 'home'` activities happen in the room `room` of the home's layout; `'out'` ones in a vignette (`S.now.vignette`).
- **Skills:** `fund web backend mobile db devops data gamedev security hardware ai english comm lead product`; level 0..10 with `xp` inside the level, `SKILL_LEVEL_NAMES[lvl]` the plain name. `ai` opens on 2022-11-30.
- **The wheel:** `career money health mind love friends growth home`, each 0..10.

## 6. Money

- **Whole kronor**, Swedish magnitudes (SPEC.md › Settings › Money), shown with `fmtMoney(n)` → `48 200` (no-break space, no sign; the UI adds a small 🪙 where it helps) and `fmtDelta(n)` → `+26 400` / `−120`. No decimals anywhere in the state. Sizes for scale (2010 money): the dorm 3 000 a month, parents' help 4 500 (*Modest*; *Generous* 7 000, *None* 0; −500 each study year), the base stipend 1 500, the starting savings 6 000, food for one 1 500–2 600, the first PC ≈ 9 000 (2011).
- **Salaries are before tax** where the player compares them: an offer's and `S.job`'s `salary`, the partner's `job.salary`. The account receives the amount **after tax**, by one simple tax curve in `constants.js › sim · money` (S1·A, `Money.net(gross)`: ≈ 76 % up to about 50 000, less above — a junior's 32 000 → ≈ 24 500). `S.money.month.in.salary`, the feed's *Salary +{n}* and every money chart are after tax. Stipends, parents' help and student jobs' pay are as received.
- **Two kinds of price.** Prices of living (`rent`, food, subscriptions, salaries' bases, fx `money`) are written in **2010 money** and multiplied by `S.money.priceIndex` when applied (`Money.price(kr2010)`). **Parts and desk items** carry their **nominal** price curve of the real shop (`price: [[year, kr], …]`) and are not inflated.
- Income lines (`S.money.month.in` keys): `salary stipend parents job freelance side partner interest bonus gift benefit severance sale`; expense lines (`out`): `rent home utilities food transport phone internet sub course kids pet insurance mortgage installment purchase fun books vacation doctor` — or the id of a fixed line. A new line id is fine; the 💰 tab shows unknown ones under "Other".
- Money never goes below 0 (`Money.spend` refuses and sets `tight`).

## 7. Conditions

Used by cards (`when.if`, `choices[].needs`), homes (`needs`), goals (`test`). A list of triples, all must hold:

```js
[['uni.status', '==', 'studying'], ['meters.friends', '<', 60], ['$age', '>=', 20], ['$has', 'partner'], ['$skill.backend', '>=', 4]]
```

- **Left side:** a dotted path into `S` (`'money.cash'`, `'people.kids.length'`) or a derived value: `$age $year $month $dow $hourOfDay $chapter $student $employed $title $focus $worth $monthIncome $skill.<id> $kids $partnerStage $homeKind`, and `$has` with `partner kids pet car backup ups diploma master desktop mac`.
- **Ops:** `== != < <= > >= in` (right side a list) `!in`; `['$has', 'x']` and `['$not', 'x']` take one argument.
- **Any-of:** `['$any', [cond], [cond], …]`.
- `Events.test(conds)` (S1·A) evaluates them; an unknown `$name` is false and logged once (`console.warn`), never a crash.

## 8. Effects (`fx`) and passive effects (`mods`)

**`fx`** — a one-time change, applied by `Events.apply(fx, why)` (S1·A); every module that changes the life for a reason uses it, so the card, the Why? sheet and the feed show the same numbers:

```js
fx: {
  energy: -10, mood: 5, friends: 8,      // any meter id: points, clamped 0..100 (love: no-op without a partner)
  kids: 5,                               // every child's bond
  money: -800,                           // kr in 2010 money (× priceIndex); moneyNow: -800 is as it is
  xp: { fund: 40, comm: 20 },            // skill XP
  subject: { calculus: 10 },             // university subjects' progress (points)
  perf: 5, rep: 2, weightKg: 0.5, burnout: -20, sleepDebt: -2,
  hours: 4,                              // free hours this takes (taken from hobby, then friends, then sleep)
  flag: { firstPc: true },
  queue: [{ card: 'max-job-offer', days: 14 }],   // a card later (S.events.later)
  codex: 'backups', term: 'stipend', achieve: 'backup-saved',
  illness: 'cold', special: { kind: 'sick', days: 3 },
  feed: ['Max liked the gift', {}],      // an extra Life feed line (English key, params)
  open: 'shop:keyboard'                  // after the card the UI opens a place: emits `open` (§ 10)
}
```

- On a card the effects are **shown before the choice**: meters as ▲▲ / ▲ / ▼ / ▼▼ by size (`|d| ≥ FX_BIG` → double, constants.js › ui), money as a number, XP as the skill's icon with +, `hours` as time. **`odds`** are uncertain outcomes: `[{ p: 0.3, fx: {…}, text: 'Max mentions a job at his company.' }]` shown as "?" with a chance word — *likely* (p ≥ 0.7), *maybe* (0.35–0.69), *a long shot* (< 0.35). The sim rolls them with `Rng.chance(p)` when the choice is made, each independently.
- **`mods`** — what something does **while it is there** (a desk item, a home, a perk, a job's office), summed by the sim each hour or day:

```js
mods: { day: { back: 0.3, mood: 0.1 },   // meter points a day (desk items: a day at the desk)
        focus: 0.05,                     // + to the Focus multiplier
        learn: 0.05, side: 0.1,          // + to learning / side-project speed
        choresH: -0.3, commuteH: -0.2,   // hours a day
        noise: -1, comfort: 5, fitnessAtWork: 0.1 }
```

## 9. Data formats

Each `data/*.js` file's header gives its entry format; the formats there **are the contract**. In short:

- **`CHAPTERS`** `{ n, id, name, from, to, goals: { career, health, life } }` · **`HISTORY`** `{ id, at, forecast, card, market: { skill: +0.15 }, prices: { gpu: 1.6 }, until, opens, remote }` · **`INFLATION`** `{ year: rate }`.
- **`MARKET`** `{ demand: { skill: [[year, value], …] }, juniors: [[year, value]], shocks: [{ id, from, months, all, skills, layoffs }], forecastFrom }` — linear between keyframes, the last held.
- **`UNI`** `{ calendar: [{ phase, term, from: 'MM-DD', to }], years: { n: { classesH, subjects, electives, project } }, subjects: { id: { name, skills: { skill: share }, session: 'jan'|'jun', hardness, elective } }, stipend, jobs, clubs, thesisTopics }` — first-year ids `prog-basics calculus discrete architecture english` are written.
- **`SKILLS`** `{ id, group: 'base'|'tech'|'soft', icon, name, opens, rusts, stack: [[year, 'React']] }`.
- **`COMPANY_KINDS`** ids `agency product startup enterprise bigtech gamedev gov ailab own` · **`TITLES`** ids `intern junior middle senior lead architect staff manager head cto freelancer founder teacher` · **`OFFER_TEMPLATES`**, **`PERKS`** (ids `gym canteen insurance parental fourday equity learning conference`).
- **`PARTS`** `{ id, kind, name (real model name, never through tr()), brand, from, to, price: [[year, kr]] (nominal), tier, codex, …kind fields }`, kinds `cpu board ram storage gpu psu case cooler fans monitor keyboard mouse headset webcam mic ups backup router screen` · **`MACHINES`** (ready laptops, Macs, shop builds; `name` through tr()) · **`TYPICAL_PC`** · **`PRICE_SPIKES`**.
- **`DESK_ITEMS`** `{ id, slot, name, from, to, price, tier, mods, art }`, slots `desk chair monitor arm keyboard mouse lamp headphones webcam` (+ `extras`: plants, shelf, whiteboard, panels, rug, decor).
- **`HOMES`** `{ id, name, from, to, needs, rent (2010 money), buy, rooms: [room kinds], space, door, dist, shared, mods, art }`, room kinds `bed desk kitchen living kids study garden`, dist `campus centre inner suburb out`.
- **`EVENT_CARDS`** — below. **`QUESTIONS`** `{ id, skill, levels: [min, max], from, to, q, a: [..], right, why }`.
- **`CODEX`** `{ id: { kind, part, from, art, terms, en: { title, what, analogy, numbers, history, tip }, ru, sv } }` and **`GLOSSARY`** `{ id: { group, from, codex, related, en: { name, short, long, example }, ru: { name, real, … }, sv } }` carry their three languages inside (long texts), **not** the language tables.
- **`WHEEL`**, **`DREAMS`** (ids `lead35 home family marathon dream-pc cushion talk app abroad teach freedom no-burnout`), **`CHAPTER_GOALS`**, **`ACHIEVEMENTS`**.

### Event cards

```js
{ id: 'max-birthday', kind: 'invite', tags: ['student'], art: 'party', pause: 'important',
  title: "Max's birthday", text: 'Max invites you to his [[dorm|dorm]] party on Saturday.',
  when: { from: '2010-09', to: '2014-06', on: 'day', dow: [5], hours: [18, 21], if: [['$student', '==', true]],
          chance: 0.004, cooldownDays: 300, once: false, weight: 1 },
  wait: 3, ignore: 'skip',
  params: { gift: ['int', 150, 300] },
  choices: [
    { id: 'go', label: 'Go to the party', fx: { friends: 8, mood: 4, money: -200, rest: -4 },
      odds: [{ p: 0.3, fx: { queue: [{ card: 'max-job-tip', days: 20 }] }, text: 'Max may mention a job at his company.' }], auto: true },
    { id: 'gift', label: 'Send a gift', fx: { friends: 3, money: '-{gift}' } },
    { id: 'skip', label: 'Stay home', fx: { friends: -2 } } ] }
```

- `pause`: `'always'` (a real decision), `'important'` (pauses on the *Important only* setting), `'never'` (waits in the feed `wait` days, then the autopilot or `ignore` answers). `on` is a hook the sim fires: `day` (default) `week` `month` `birthday` `examEve` `session` `graduation` `jobStart` `review` `move` …; a scripted card uses `at: 'YYYY-MM-DD'`.
- `params` are rolled when the card comes (`['int', a, b]`, `['range', a, b]`, `['pick', [..]]`) and kept in the instance; texts use them as `{gift}`, fx values as the string `'-{gift}'`.
- **An instance** (in `S.events.open / queue`): `{ iid: 'c12', id, at: hour, params: {…}, from: 'roll' | 'script' | 'fx' | 'cheat' }` — what a save keeps; the card looks the same after a reload.
- `title`, `text`, `label`, `odds[].text` go through `tr()` and live in the `events` sections of the language tables; `[[term]]` marks are allowed in `title`/`text`, never in `label` (spec/words.md).
- A UI-made card (an exam, the comparison, a review) uses the same look through `Cards.open(spec)` (§ 12).

### Offers

An offer (rolled by `Offers.roll()`, kept in `S.career.offers`, copied into `S.job` when taken — see the fixtures):

```js
{ id: 'o31', tpl: 'product-junior-web', kind: 'product', company: 'Lumen Apps', title: 'junior',
  salary: 34700,                        // a month BEFORE tax, this year's money (spec/career.md › Salaries)
  hours: 8, overtime: 'none'|'sometimes'|'often'|'crunch', overtimePaid: false,
  where: 'office'|'hybrid'|'remote', officeDays: 5, dist: 'inner', abroad: false,
  stack: [{ skill: 'web', min: 3 }], nice: ['devops'],
  equipment: { kind: 'byod'|'laptop'|'desktop', tier: 'weak'|'good'|'top'|null, minRamGB, model },
  stress: 0.4, growth: 0.6, novelty: 0.5, stability: 0.85,   // 0..1
  perks: ['canteen'], team: 'friendly'|'tense'|'distributed', needs: { diploma, master, english }, expires: hour | null }
```

Company names are proper names (not translated), from a list in `data/jobs.js`.

## 10. Events of the Bus

`Bus.on(type, fn)` → an unsubscribe function, `fn(data, type)`; `Bus.on('*', …)` hears all; `Bus.emit(type, data)`; `Bus.mute(true/false)` (nested) silences a fast-forward; `Bus.clear()`. Payloads are plain data with ids, never text. Emitters below; listeners: `ui/sounds.js`, `ui/hud.js` (banners, pop-ups), `render/scene.js`, `game.js` (pauses, autosave), the tools.

| Event | Payload | From |
|---|---|---|
| `lifeStart` | `{ hour }` | game.js, the bot |
| `hour` | `{ hour }` | Clock |
| `activity` | `{ act, prev, until, place, vignette }` | Clock (when `S.now.act` changes) |
| `day` · `week` · `month` | `{ day, dow }` · `{ day }` · `{ ym }` (the month that began) | Clock |
| `birthday` | `{ age }` | Clock |
| `chapter` | `{ n }` | Clock |
| `pop` | `{ kind: 'meter'|'money'|'skill', id, sign: 1 | -1 }` | Clock (at most one per kind an hour: the scene's icons over the hero) |
| `meterLow` | `{ meter, value }` | Meters (crossing below 20) |
| `money` | `{ line, kr, cash }` | Money (every add / spend) |
| `payday` | `{ lines: { salary: kr, … } }` | Money (the coins into the jar) |
| `tight` | `{ on }` | Money |
| `skillUp` · `skillRust` | `{ skill, level }` | Skills |
| `cardOpen` | `{ iid, id, pause: 'always'|'important'|'never' }` | Events |
| `cardDone` | `{ iid, id, choice, auto }` | Events |
| `feed` | `{ entry }` | Events |
| `open` | `{ what: 'shop'|'tab'|'codex'|'dict', arg }` | Events (fx.open) |
| `exam` · `stipend` · `graduation` | `{ subject, grade, try }` · `{ level }` · `{ honours }` | University |
| `offer` · `jobStart` · `review` · `promotion` · `jobLost` | `{ offer }` · `{ offer }` · `{ result, raise }` · `{ title }` · `{ why }` | Offers, Career |
| `illness` · `recovered` · `burnout` | `{ id }` · `{ id }` · `{}` | Body |
| `purchase` · `delivery` · `boot` | `{ kind, id, kr }` · `{ box }` · `{ ok, post }` | Computer, Money |
| `move` · `partner` · `kid` · `pet` | `{ home }` · `{ stage }` · `{ id }` · `{ kind }` | Home, People |
| `goal` · `dream` · `achievement` | `{ id, kind }` · `{ id }` · `{ id }` | Goals |
| `save` · `saveFailed` | `{ slot }` · `{ why: 'quota'|'blocked' }` | Save |
| `speed` | `{ speed }` | game.js |
| `cheat` | `{ text }` (an English key) | Cheats |

A new event: emit it, mark `// CONTRACT:` and report it.

**The Life feed** — `S.events.feed`, newest last, at most `FEED_MAX`: `{ h: hour, k: 'money'|'skill'|'card'|'uni'|'job'|'life'|'family'|'market'|'auto'|'health', t: 'Salary +{n}', p: { n: 26400 }, undo: null | { card, choice } }`. `t` is an **English key** translated on display (`tr(t, p)`); params named `skill`, `meter`, `home`, `card`, `subject`, `part`, `title` hold **ids** the UI turns into names, numbers are formatted by the UI. The sim writes feed keys only through `Events.feed(k, t, p)`, so the keys sit in the sim's source (the owner adds them to its `sim`/area section of the language tables).

## 11. Saves and storage

`core/storage.js`: `Store.get/set/remove/json/setJson/keys/size/clearOwn`, every key `devLife.…` (Store refuses others), a failed `set` returns false with `Store.lastError = 'quota' | 'blocked'`; in Node `Store.use(Store.memory(quota))`.

| Key (`KEYS`) | Holds |
|---|---|
| `devLife.life.v1.a` / `.b` | the running life, two rotating slots: an envelope |
| `devLife.life.v1.bday` | the envelope of the last birthday |
| `devLife.life.v1.log` | `{ v: 1, sum, years: [compact year] }` — the past years (YearLog), written on the birthday |
| `devLife.lock` | `{ tab: id, at: ms }` — the open tab's heartbeat (`LOCK_HEARTBEAT_MS`, stale after `LOCK_STALE_MS`) |
| `devLife.gallery` | `{ v: 1, sum, lives: [entry] }` (S5·A defines the entry, ≈ 10 KB) |
| `devLife.codex` · `devLife.dictionary` | `{ opened: [ids] }` · `{ met: { id: hour }, opened: [ids] }` — kept across lives |
| `devLife.settings` | `{ speed: 1, autoPause: 'all'|'important'|'none', whileAway: false, bubbles: true, simple: false, units: 'metric'|'imperial', music: true }` |
| `devLife.difficulty` · `devLife.sound` · `devLife.lang` | `'medium'` · `'on'|'off'` · `'en'|'ru'|'sv'` |

**The envelope (save format v1):**

```js
{ game: 'dev-life', v: 1, seq: 41, savedAt: 1764331200000, sum: 'a3f09c1e', state: S }
// sum = Rng.hash(JSON.stringify(state)).toString(16).padStart(8, '0'), checked on load
```

- `Save.write()` writes the slot with the lower `seq` (or the empty one); `Save.load()` takes the highest `seq` whose JSON parses and whose `sum` matches, else the birthday slot (and says so), else null.
- `v` is the state's version (`State.VERSION`); `Save.migrations[v](state) → state` lifts v to v + 1 step by step. Fields the code does not know are kept and written back.
- **Export file** `dev-life-<name>-<yyyy-mm-dd>.json`: `{ game: 'dev-life', v: 1, exportedAt, state, log: [years] }`.
- The sim saves nothing by itself: game.js calls `Save.write()` every `AUTOSAVE_SECONDS`, after every decision and on `visibilitychange`/`pagehide`/`freeze` (synchronous). The bot and save-check call it directly.

## 12. Texts, terms, the UI

**Texts** (`core/i18n.js`): every visible text is `tr('English text', { params })`; the tables `TEXT_RU`/`TEXT_SV` are keyed by the English. `I18N.set(lang)`, `I18N.onChange(fn)` (a screen redraws), `I18N.applyDom()` for `[data-i18n]`/`[data-i18n-title]` in index.html, `I18N.buildPickers(root)` fills `.langPick` with EN · RU · SV. Formats: `fmtNum`, `fmtMoney`, `fmtDelta`, `fmtDate(hour)` → *Mon 14 Mar 2016*, `fmtDateLong(hour)` → *1 September 2010*, `fmtMonth(hour)` → *March 2016*, `fmtTime(hour, frac)` → *21:40*. Texts from `data/` go through `tr(entry.name)` — `tools/i18n-check.js` cannot see them, so their owner adds them to its sections by hand (and `terms-check.js` checks the marks). An id never reaches the screen.

**Terms** (spec/words.md): `[[stipend]]` shows the term's name in the current language, `[[the stipend's|stipend]]` the given words. `ui/glossary.js` (working now): `Glossary.html(text)` → escaped HTML with `<span class="term" data-term="id">…</span>`, `Glossary.plain(text)` → the words without marks (a canvas, a `title`), `trh(key, params)` = `Glossary.html(tr(key, params))` — **use `trh` for every text put into `innerHTML`** (it also escapes). S2·D adds the bubble (a tap on `.term`), the ✨ and the Dictionary.

**Icons:** type the emoji or arrow in the text as usual — the Icons engine draws it in the page. On a canvas use `Icons.draw(ctx, char, x, y, size, color)` or `Icons.drawText(ctx, text, x, y, color)`; never `fillText` a symbol, never a symbol in CSS `content`. The integrator runs `tools/icons-build.js` at the merge.

**The roots** (in index.html; a module creates its own DOM inside its root, nothing else):

| Root | Module |
|---|---|
| `#scene` (canvas) | `Scene` |
| `#hud` · `#banner` | `HUD` |
| `#tabbar` · `#sheet` | `Tabs` (the open tab's `render(el)` gets a child of `#sheet`) |
| `#screen` | full screens: `Shop`, `AssemblyUI`, `CodexUI`, `Birthday`, `Memoir`, `GalleryUI` (one at a time) |
| `#cards` | `Cards` (also `OfferCompare`, `InterviewUI` through it) |
| `#pop` | `Why` sheets, `Glossary` bubbles and the Dictionary |
| `#overlay > #start` · `#pause` | `StartScreen` · `PauseMenu` |

**The flow** (game.js, integrator): `Game.setSpeed(0..3)`, `Game.pause()`, `Game.resume()`, `Game.speed`; the screens call these, never change the speed themselves. A card that pauses: game.js sees `cardOpen`, pauses by the setting and calls `Cards.show(S.events.open)`. Space / Enter click the visible `#overlay` `button.primary`; on a card only a harmless one (*OK*, *Later*) is `primary`.

**Tabs** (`ui/tabs.js`):

```js
Tabs.register({ id: 'uni', icon: '🎓', title: 'University', order: 20,
  visible: () => S.uni.status === 'studying',   // in place of 'career'
  render(el) { … },                             // builds the tab into el (texts through trh)
  refresh(el) { … } });                         // a few times a second while open (numbers only)
Tabs.open('uni'); Tabs.close(); Tabs.current    // S.ui.tab follows
```

Tab ids and order: `day` (ui/routine.js) 10, `uni` 20, `career` 20, `learn` 30, `pc` 40, `life` 50, `money` 60, `goals` 70. A tab file registers itself at load (`Tabs.register` runs when the script loads, after `ui/tabs.js`).

**Cards** (`ui/card.js`):

```js
Cards.show(instance);                           // a data/events.js card: a choice calls Events.choose(iid, choiceId)
const close = Cards.open({ title, text, params, art,
  choices: [{ label, fx, odds, disabled: 'why not', primary: false, onPick() { … } }], wide: false });
Cards.fxHtml(fx, odds) → html                   // the effects line, the same everywhere
```

**Why?** (`ui/why.js`): `Why.register(kind, (arg) => ({ title, rows: [{ text, params, value }], fix: { label, run } }))`, `Why.open(kind, arg)`. Kinds: `meter` (arg a meter id; rows from `Meters.causes(id)`), `money` (`Money.monthLines()`), `chance`, `part`, `skill`. The sim provides the numbers as English keys + params; the sheet translates.

**HUD:** `HUD.init()`, `HUD.update(S)` (called every frame by game.js; redraws only what changed), `HUD.banner(text, params)`.

## 13. Drawing

The scene draws **from a view**, not from the sim: `Scene.view(S)` is the only reader of `S` in render/, so a fixture is all a frame needs.

```js
Scene.attach(canvas)               // sizes it to the window × devicePixelRatio, keeps it sized; draws in CSS px
Scene.view(S) → { hourF: 21.67, date: { y, m, d, dow }, season, weather: 'clear'|'rain'|'snow'|'cloudy', year,
                  homeId, now: S.now, hero: HeroArt.params(S, pose), others: [PeopleArt params], desk: S.desk.items,
                  pc: { kind, glow: 0..1 }, lights: { lamp: 0..1, monitor: 0..1 }, pops: [{ icon, sign, t }] }
Scene.frame(S, dtReal)             // one frame (game.js each frame; a steps file once)
Scene.pick(x, y) → 'desk' | 'window' | 'hero' | null
```

- **Units: metres.** A home layout and the hero are in metres; a `scale` is **px per metre**. A pose's feet stand at (x, y).
- `Palette.at(hourF, season)` → `{ sky, skyLow, wall, wallShade, floor, ink, light, lamp, glow, night }` (colours, `night` 0..1), `Palette.mix(a, b, t)`.
- `HeroArt.draw(ctx, x, y, scale, p)`, `p = { pose, t (s), facing: 1|-1, age, heightCm, weightKg, look, glasses, clothes: 'hoodie'|'shirt'|'sweats'|'suit'|'pyjamas'|'sport'|'coat', mood }`; poses `sleep desk read walk stand sit run eat play cheer phone`; `HeroArt.params(S, pose)` from the state (age from `Cal.age`, clothes from the year, the activity and the season).
- `RoomsArt.layout(homeId) → { w, h, rooms: [{ id, kind, x, y, w, h }], window: { room, x, y, w, h }, spots: { act: { room, x, y, pose } } }` (every activity with `place: 'home'` has a spot), `RoomsArt.draw(ctx, layout, cam, light)` with `cam = { x, y, scale }`.
- `Vignettes.draw(ctx, rect, id, view, t)` (ids `lecture exam campus-cafe it-club office meeting gym park cafe conference kindergarten train`), `CityArt.draw(ctx, rect, { year, hourF, season, weather, seed })`, `FurnitureArt.draw(ctx, id, x, y, scale, opts)`, `PartsArt.draw(ctx, partOrId, x, y, w, h, { view: 'shop'|'desk'|'assembly'|'codex' })`, `PeopleArt.draw(ctx, x, y, scale, { who, age, look, pose, t })`, `DeskView.draw(ctx, rect, S, t)`, `AssemblyView.draw(ctx, rect, asm, t)` / `hit(x, y)`, `Photo.draw(ctx, rect, photo)`.
- **Unknown ids draw something neutral** (a part by its kind, an item by its slot, a home as one room) — the fixtures use ids data/ does not define yet.
- Cache sprites (an offscreen canvas per drawing and size); redraw at a capped rate when nothing moves (spec/screens.md › Performance). Weather and cosmetic variety come from `Rng.stream` (§ 2).

## 14. Node: loading the sim

`tools/sim-files.js` lists the files Node loads, in index.html's order — `constants.js`, `data/` (without the icons and, unless asked, the language tables), `core/bus|rng|calendar|storage.js`, every `sim/` file — and runs them into one `vm` context, where the files' top-level `const`/`let` are shared as in the page:

```js
const { load } = require('./sim-files');                 // from dev-life/tools/
const ctx = load({ texts: true, fixtures: true, storage: true, overrides: { DAY_SECONDS: '[0, 1, 1, 1]' } });
ctx.run("S = State.newLife({ seed: 7 }); Clock.advance(24 * 365)");
console.log(ctx.run('S.money.cash'));
```

`texts` adds the language tables and `core/i18n.js` (`tr`, the formats); `fixtures` adds `tools/fixtures/*.js`; `storage` an in-memory `localStorage` (a number = its quota in characters); `overrides` replaces a `const NAME = …;` line for a trial. A new sim file goes into `SIM` there and into index.html in the same change. Long runs: `os.setPriority(BELOW_NORMAL)` and a wall-clock limit (docs/testing.md).

## 15. Fixtures

`tools/fixtures/*.js` — hand-written sample states, each a function on `globalThis.FIXTURES` that builds on `State.newLife` (so the shape stays the contract's) and returns a fresh state:

| Name | Moment | What is in it |
|---|---|---|
| `dorm-2010` | Wed 13 Oct 2010 21:30, ch 1 | 18, studying at the dorm desk on the old laptop, Max, first semester, no stipend yet, *Modest* parents (4 500), 3 550 left of the 6 000 |
| `flat-2016` | Mon 14 Mar 2016 21:40, ch 2 | 23, junior web dev (BYOD, 34 700 before tax, 26 400 after), rented studio (6 700), the first PC (the 2011 build) upgraded to 16 GB, dating Sam, a backend course — spec/screens.md's main screen (🪙 48 200) |
| `family-2025` | Wed 18 Jun 2025 19:12, ch 5 | 32, lead (hybrid, company laptop, 73 000 before tax), married, Mia 1, Byte, own 3-room flat (mortgage 13 500 a month) with a study, the 2020 build, AI tools 4 |
| `house-2038` | Sat 2 Oct 2038 10:24, ch 7 | 46, remote architect at big tech (124 000 before tax), house with a garden, Mia 14, Leo 11, a 2036 workstation of invented models, AR glasses, out running (vignette `park`) |

- **Node:** `load({ fixtures: true }).run("S = FIXTURES['flat-2016']()")`. **Browser** (a `tools/cdp.js` steps file): `await ev(fs.readFileSync('<repo>/dev-life/tools/fixtures/flat-2016.js', 'utf8')); await ev("S = FIXTURES['flat-2016'](); Scene.frame(S, 0)")` — or any UI module's render.
- `node dev-life/tools/fixtures-check.js` checks every fixture against `State.newLife`'s shape, the 24-hour plans and the meters' range, prints a line about each and lists the ids still **waiting for data**. These ids must be defined by their owners (or the fixture changed by the integrator):
  - **S3·B, parts:** `i5-2500k asus-p8z68-v vengeance-ddr3-4g crucial-m4-128 wd-blue-1t radeon-hd-6870 corsair-cx500 fractal-define-r3 cm-hyper-212-evo` (spec/computer.md's 2011 build) · `ryzen7-3700x msi-b550-tomahawk gskill-ddr4-16g samsung-980-pro-1t rtx-3070 corsair-rm750x fractal-meshify-c noctua-nh-u12s noctua-a12x25` (the 2020 build) · `ryzen9-13950x asus-proart-x1070 kingston-ddr6-64g samsung-1290-pro-8t rtx-8080 seasonic-prime-1000 fractal-north-xl noctua-nh-d17` (2036, invented, *forecast*).
  - **S3·B, desk:** (`small-desk stool ceiling-light earbuds` are written) `office-chair-basic dell-u2414h membrane-keyboard basic-mouse desk-lamp closed-headphones standing-desk ergonomic-chair top-ergonomic-chair dual-27-qhd dual-arm mechanical-keyboard vertical-mouse split-keyboard nc-headphones webcam-1080 webcam-4k ar-glasses window-place`; extras `plant-small plant-big poster-space family-photo cat-bed shelf-books whiteboard acoustic-panels`.
  - **S4·A, homes:** `rented-studio own-flat-3 house-garden`. **S3·A:** company kinds and titles as in § 9.
- From session 3 `tools/make-fixtures.js` writes them from bot lives at the same moments, keeping the names.

## 16. The shared files and their sections

`constants.js`, `styles.css`, `data/lang-ru.js`, `data/lang-sv.js` are split by marked sections (`// ── university · owner: session 2 · track A ──`), with blank lines between them. **A track writes only inside its own section** (git then merges the branches without conflicts). A language table's key may stand only **once in the whole table**: search before adding; a word two areas need goes to `common` (S2·D) — ask in the report if `common` is not yours.

| Section | constants.js | styles.css | lang-ru / lang-sv |
|---|---|---|---|
| integrator | `time`, `difficulty`, `state` | `base`, `start` (until S2·D) | `basics` (meters, activities), `start` (until S2·D), `skills` (→ S3·A), `cheats`; the months in `common` |
| S1·A core sim | `sim · clock and routine`, `· meters and body`, `· money`, `· skills and learning`, `· events engine`, `· save and year log` | — | `sim` (the core's feed lines) |
| S1·B → S2·C scene | `scene timing` | `scene` | — |
| S2·A university | `university` | — | `university` |
| S2·B words and cards | — | — | `events · student cards` |
| S2·D UI kit | `ui` | `common`, `hud`, `card`, `routine`, `tabs`, `why and glossary`, `pause` | `common`, `hud`, `card`, `routine`, `tabs`, `why and glossary`, `pause and settings`, `start` |
| S3·A career | `career, offers and market` | — | `career`, `skills` |
| S3·B computer | `computer and desk` | — | `computer` |
| S3·C career UI | — | `career-ui` | `career-ui` |
| S4·A life | `life: people, home, illness, autopilot` | — | `life` |
| S4·B timeline | — | — | `timeline`, `events · history, market, life and mishap cards` |
| S4·C PC building | — | `pc` | `pc-ui` |
| S4·D homes and family | — | `life-tab` | `life-tab` |
| S5·A goals | `goals and the Gallery` | — | `goals and the Gallery` |
| S5·C reports | — | `reports` | `reports` |
| S5·D sound | `sound` | — | — |
| S6·A balance | **all of `constants.js`** (that session only) | | |
| S6·B texts · S6·C phones | | **all of `styles.css`** (S6·C) | **all of both tables** (S6·B) |

`data/events.js` and `data/glossary.js` have two marked sections each (S2·B / S4·B) in the same way.

## 17. Known gaps and decisions to make

- **Not in SPEC.md › Files, added by the skeleton:** `data/meters.js` (the shared ids), `core/calendar.js`, `core/cursor.js` (docs/mobile.md), `core/update.js` (docs/pwa.md puts it in `core/`, SPEC.md in the root), `sim/cheats.js`, `ui/tabs.js` (the tab host), `ui/tabs/life.js`, `tools/fixtures-check.js`, `devLife.lang` (the remembered language) — now in SPEC.md › Files. SPEC.md's "art/ … icons" is the Icons engine in `data/icons.js` + `core/icons.js`.
- **The Life feed's keys** are English texts in the sim's source but not inside a literal `tr()`, so `tools/i18n-check.js` does not see them; `terms-check.js` (S2·B) should also list feed keys missing from the tables (they are the string literals passed to `Events.feed`).
- **The money's numbers** in `constants.js › state` and the data seeds follow the specs' tables (dorm 3 000, parents' help 7 000 / 4 500 / 0 −500 a year, savings 6 000); the tax curve, the stipend and the prices of living are the owners' sections to write.
