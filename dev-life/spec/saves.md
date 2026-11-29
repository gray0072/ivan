# Dev Life — saves and the Life Gallery

Part of [SPEC.md](../SPEC.md). How a running life is saved so the player can **switch the phone off at any moment, come back and continue exactly there**, and how finished lives are kept in the **Life Gallery**. The code lives in `sim/save.js` (what a save holds, the slots, the migrations), `core/storage.js` (the prefixed `localStorage` access) and `ui/gallery.js`; the checker is `tools/save-check.js`.

## The promise

**Nothing a player did is ever lost, and nothing has to be done to keep it.** No *Save* button: a phone locked mid-card, an app swiped away, a battery dead, a child's time limit closing the browser, an update reloading the page — the next start shows **Continue** and puts the player back at the same game minute, on the same card or the same step of the PC assembly, **paused**, with one line saying where they were.

## What a save holds

The save is the **whole sim state** plus what the screen needs to look the same:

- **The life:** the date and the clock, the hero (meters, body, skills, money, the routine, the university or the job, the home, the computers and the desk, the people), the market's state, the goals' progress, the autopilot's rules, the difficulty, the *cheated* flag;
- **The randomness:** the seeded RNG's state, so a resumed life plays on exactly as it would have ([SPEC.md › Testing](../SPEC.md#testing): determinism);
- **What is waiting:** the open card (its id and its rolled values — the same choices and chances come back), the cards queued, the offers kept for a week, the boxes not yet assembled;
- **Where the player was:** the open tab, the PC assembly's step and the parts already placed, the open Dictionary entry — the scroll and the bubble are not kept;
- **This year's log** in detail (days' aggregates), the past years as compact monthly series (see "Size").

It never holds translated text: names of things are ids, the Memoir and the Life Feed are rebuilt from facts, so a save shows in whatever language is chosen.

## When it is saved

| Moment | Why |
|---|---|
| **Every 5 real seconds while the time runs**, if anything changed | A phone that is killed without warning (iOS does it) loses at most 5 seconds |
| **At once after every decision** — a card answered, a purchase, a slider released, a job taken, an assembly step done, a setting changed | A decision is never asked twice |
| **When the page is hidden** — `visibilitychange` to *hidden*, `pagehide`, `freeze` | The phone locks, the app switches, the tab closes; these are the last moments a page reliably gets on mobile, so the write is **synchronous** (`localStorage`), never an async one that may not finish |
| **Before an update reloads the page** (`update.js` waits for an idle moment, the game saves first) | A new version never costs progress |
| **On every birthday**, into the birthday slot (below) | A safe point a year apart |

**The time stops when the page is hidden:** the game pauses itself on *hidden* and stays paused on return (with *Life goes on while I'm away* on, the away time is simulated then, see [SPEC.md › Time and length](../SPEC.md#time-and-length)).

**While away** (built in session 5): with the setting on, **Continue** on Welcome back — and coming back to a page that was hidden — lives the time since the last save when it is at least `WHILE_AWAY_MIN_SECONDS` (2 minutes, so a reload never does): the time away runs as at ▶ and at most `WHILE_AWAY_MAX_DAYS` (a game month), a chunk a frame (`Save.awayStep`, the page stays responsive), with every card answered as the autopilot would (its rule, else the card's `auto` choice, else its `ignore` one); a card that always pauses with no standing answer (a real decision) stops the run and waits for the player. The birthday slot is written on a birthday passed. Then the **"While you were away"** card: the dates, the meters that moved (▲▼), the money's change, the cards the autopilot answered and the Life feed's newest lines; the game stays paused.

## Slots and safety

- **Two rotating slots**, `devLife.life.v1.a` and `.b`: each save writes the older one, with a **sequence number** and a **checksum**; loading takes the newest slot whose checksum is right. A write cut in half (the battery died during it) leaves the other slot whole.
- **The birthday slot**, `devLife.life.v1.bday`: the state at the last birthday. If both rotating slots are broken, the game loads it and says so kindly: *"We couldn't read the last save, so we went back to your birthday, 30 August 2013."*
- **The log**, `devLife.life.v1.log`: the past years' compact series, written once a year (on the birthday) — not every 5 seconds.
- **Versions:** every save has a `version`; a newer game reads every older save through `sim/save.js`'s migrations, step by step, then fills in what a new life has and the old save lacks (`Save.fill`); a field the code does not know (a save from a newer version on an older cached copy) is kept as it is and written back, never dropped. **v0** is the first skeleton's save (no `v`, the desk's first ids `dorm-desk` / `wooden-chair`), **v1** the contract's state. `tools/saves/` keeps a save of each version written by the code of its time (`v0-…`, `v1-…` of the chapter-1 and the career code, a slot and an export file); a new version adds one.
- **A slot is whole** when it parses, is this game's, its sum matches and it holds a life's shape (the clock, the hero, the meters, the money, the routine, the cards, the skills); else the next one is tried — the other slot, then the birthday slot.
- **Two tabs:** a second tab or window with the game sees the life open elsewhere (a heartbeat key `devLife.lock` = `{ tab, at }` every `LOCK_HEARTBEAT_MS`, stale after `LOCK_STALE_MS`, and the `storage` event) and shows *"Dev Life is open in another tab"* with **Use here** — taking over reads the life again from the slots (Welcome back); the other tab's next heartbeat fails, it stops, writes nothing more and says *"This tab stopped saving: the life went on in another tab"* (with its own Use here). A tab that opened while another lived takes the life by itself once that one's heartbeat is gone (closed, or a page that died without `pagehide`); a page lets its lock go on `pagehide`. `Save.write()` refuses while another live tab holds the lock, so two tabs never write the same life.
- **Storage is shared** with every app on the origin (`AGENTS.md`): only keys starting with `devLife.` are ever written or removed, never `localStorage.clear()`. A **quota error** makes room step by step in the game's own keys, trying the write again after each: the birthday slot is dropped, then the year log's older years are made smaller (all but the newest `SAVE_LOG_KEEP_YEARS` keep a month a quarter, then none), then the oldest Gallery life's photos are dropped (the album only; a Gallery whose sum cannot be checked is left alone); a banner says once that older details were made smaller. If it still fails, a calm banner says the device's storage is full and offers **Export life** (below) — the game keeps running and keeps trying, and the last good save still loads. The rotating slots and other apps' keys are never touched.

### Size

The origin's `localStorage` (about 5 MB on most browsers) is shared with every game on it, so Dev Life keeps under **about 1 MB** in all: the running life's state ≤ 150 KB (three copies: a, b, bday), the log ≤ 200 KB (32 years × monthly values of the meters, money and hours), the Life Gallery ≤ 300 KB, the Codex, the Dictionary and the settings a few KB. `tools/save-check.js` measures a life at 2042 and fails above the budget.

## Coming back

Opening the game with a life running shows the **Welcome back** screen over the paused scene, drawn as it was:

```
   Welcome back, Alex!
   Tue 3 Feb 2013 · 14:20 · 2nd year
   You stopped before the Databases exam (tomorrow, likely Good).

                [ ▶ Continue ]          ← Space / Enter; on a phone also fullscreen
   Life Gallery · New life · Settings
```

- One tap continues: on a phone the same tap goes fullscreen (`docs/mobile.md`); the game comes back **paused** on the card or the tab it was on; ▶ starts the time.
- **New life** with a life running asks first: *"Start a new life? Alex's life (2013, age 20) will end."* with **Save Alex to the Gallery as unfinished** checked by default.
- **Export life** (pause menu → Settings): downloads the save as a file `dev-life-alex-2013-02-03.json` — the life, its sum, the past years' log, the Codex and the Dictionary; **Import life** on the start screen loads such a file (checked: this game's, the sum, a life's shape; migrated; then asks before replacing a running life); taking it writes its past years and merges its Codex and Dictionary into the ones the device keeps (`Save.adopt`). Without a Google account this is the way to move a life to another device; signed in, the cloud save does it by itself ([cloud-save.md](cloud-save.md)) — a life taken from the cloud says **Saved on another device at …** on Welcome back (`Save.lastLoad.cloud`).

## The Life Gallery

A finished life is kept forever in the **Life Gallery** (`devLife.gallery`), opened from the start screen, the pause menu and 🎯 Goals.

### What goes in

- **A finished life** — at the **50th birthday** (the story's end), after the party and the Memoir, the life is added to the Gallery by itself: *"Alex's life is in the Gallery."* A life that goes on (*Keep living*) updates its entry at 2050 or when the player ends it.
- **An unfinished life** — when a new life replaces it (the checkbox above) or by **Save to Gallery** in the pause menu at any time from the age of 30: marked *unfinished*, with the age it reached; it can later be continued only if it is still the running life.
- **Cheated lives** are kept too, marked 🧪, and are left out of the records.

### An entry

Small (≈ 10 KB) because everything is kept as facts and drawn again, never as images:

- the hero's look at 18 and at 50 (the puppet's parameters), the name, the start, the difficulty, the dates played;
- the **title of the life** (*The Balanced Architect*, *The Family Hacker*…), the **Life Balance** score and the **wheel of life** at 50 with its shape over the years;
- key numbers: the top job title, the best skills, net worth in 2010 money, the people at the 50th party (partner, kids, friends), weight at 18 and 50, the sports kept, the conferences talked at, the countries lived in;
- the **PCs built**, by their parts' ids (drawn in a row, from the old laptop to the last build), and the Codex's and the Dictionary's counts;
- the **Life Dreams** fulfilled, the chapter goals' ★, the achievements;
- the **photo album** — one photo a year as a scene description (the event, the place, who was there), redrawn on demand;
- the **Memoir's facts**, so the Memoir reads again in any language.

### The Gallery screen

- **Cards** in a grid, the newest first: the hero's portrait at 50 (and 18 on hover or a tap), the name, the title of the life, the years, the Life Balance, ★ and the dreams' icons; tags *unfinished*, 🧪, the difficulty.
- **Open** a card → the Memoir of that life (the book, [screens.md › The Memoir](screens.md#the-memoir)) and the album.
- **Compare** two lives side by side: the wheels overlaid, the key numbers with ▲▼, the hours of a life by activity (*"Life 2: 3 000 more hours with the family, 1 800 fewer at work"*).
- **Records** across the Gallery (without 🧪): the best Life Balance, the most dreams fulfilled, the most friends at the party, the most PCs built, the highest title — each with the life that holds it.
- **Save picture** — the card drawn as a PNG (the portrait, the wheel, the title, the key numbers) to download or share through the phone's share sheet (`navigator.share` with a file where supported).
- **Delete** with a confirmation. The Gallery keeps up to **30** lives; the 31st asks which one to remove.
- The Gallery is never touched by *New life*, by an update or by a broken life save; it has its own key and its own checksum. A deleted life's id is remembered with the time in the box's `gone` (at most `GALLERY_GONE_MAX`), so the cloud save never brings it back from another device ([cloud-save.md](cloud-save.md)).

## Testing the saves

`tools/save-check.js` (headless, Node, about a minute; `--years 4` for a quick run):

- runs a **whole life 2010 → 2042** with a seed, **saves and reloads at random moments** into a fresh context (mid-card, in an exam session, right after every birthday with the birthday slot written) and checks that the reloaded life agrees with the uninterrupted one at every stop and ends **identical** (the state's hash and the year log);
- **cuts a write in half**, breaks a sum, puts another game's envelope or a slot with no life in it, and checks the other slot loads; breaks both and checks the birthday slot; blocked storage never throws;
- loads every save of `tools/saves/` through the migrations, runs a year on and reloads it the same; a newer version's unknown fields are kept;
- **exports** the life in 2026, **imports** it into an empty device (its log, Codex and Dictionary taken in) and runs it on to 2042 as the same life; refuses what is not a life;
- fills the device (other apps' keys around it) until a write fails: room made step by step, the last good save loads, the log and the Gallery still read, no other app's key touched;
- two tabs on one storage (the lock), a month **While away** (in chunks the same as at once, the summary), and **the sizes** at 2014, 2026 and 2042 against the budget (a 2042 life: the state ≈ 42 K characters, the log ≈ 70 K, every key ≈ 200 K).

In the browser, `tools/saves-browser.js` (`node --experimental-websocket tools/cdp.js dev-life/tools/saves-browser.js <out-dir> --limit 120`): a second tab shows *open in another tab*, its Use here takes over and the first tab stops saving; While away after a reload with a faked time away shows the summary card. `tools/play-check.js` covers the reload into Welcome back on the same card; hide the page — the game is paused.
