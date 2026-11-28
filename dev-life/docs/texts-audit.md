# Dev Life — texts audit (session 6 · track B)

Every text the player reads was checked against [spec/words.md](../spec/words.md) in EN, RU and SV: the language
tables (all sections but `reports`), the 📖 Dictionary (`data/glossary.js`), the Hardware Codex (`data/codex.js`) and
the English of `data/*.js`. The checks after it: `node tools/i18n-check.js dev-life` and
`node dev-life/tools/terms-check.js` pass with 0 errors and 0 warnings; `node dev-life/tools/life-bot.js --years 4 --twice`
passes (only texts changed, not the cards' logic).

## What changed, by category

| Category | Edits | What |
|---|---|---|
| RU without the hero's gender | ≈ 140 | No «собрал(а)», «уволился(-лась)», «Открыт(а)», «ты застрял», «сам(а)»: the Memoir's facts and the achievements as nouns and passives («Магистратура окончена.», «Первый компьютер собран своими руками.»), the job's end as nouns («переход на новую работу»), «Готовность к предложениям», the start screen's «Игра ждёт на карточке…». The partner has any gender too («Твоему партнёру дали повышение»). The 63 life titles: «Архитектор в балансе», «Тимлид — душа компании», «… с копилкой» (no gendered adjective). |
| Plurals after a number | 23 | The game has no plural forms, so RU never puts a noun after a number param: «возраст {age}», «пользователей: {n}», «дней до доставки: {n}», «опыт +{n}»; SV the same where the count can be 1 («dagar kvar: {n}», «delar: {n}»). |
| Terms: one word everywhere | ≈ 110 | Each term is named as the Dictionary names it. SV: stipend = *stipendium* (not *studiebidrag* / *bidrag*), club = *förening*, case = *chassi* (not *låda*, which stays the delivery box), VRAM = *grafikminne*, laptop = *laptop*, raise = *löneökning*, honours = *med beröm*, defence = *redovisning*, middle = *Mellannivå*, the Dictionary = *Ordlistan*. RU: savings = «накопления», thesis = «дипломная работа» (not «диплом», which is the diploma), review = «оценка работы» (not «ревью»), check-up = «медосмотр», emergency fund = «финансовая подушка», «общежитие» (not «общага»). Plain RU names for two terms: relocation = «Переезд ради работы», legacy code = «Старый код». |
| Grammar | ≈ 85 | RU params in the right case («Компания {company} отозвала…», «навык «{skill}»» instead of a declined skill name, «Продано за {n}: {part}»), months from `fmtMonth` (nominative) no longer after «с» / «в»; SV agreement and word order («ett spelsläpp», «Grå veckor», «Tre månaders studier»). |
| Style: plain and natural | ≈ 175 | Calques and jargon out (RU «выкатывать», «майнеры», «апгрейды», «топовый»; SV «Gruvarbetarna», «blädderblock»). `real` (the English word in brackets) set to null in about 50 Dictionary entries where developers do not use the English word (RU «Монитор», «Корпус», «Конференция»…). |
| Typography and numbers | 75 | SV quotes ”…” everywhere (68 texts), times 10:15 not 10.15, the 20-20-20 rule's «20 футов» / «20 fot» that the translations had dropped. |
| English in data/ | 25 | The interview questions mark their terms where the bubble does not give the answer away (RAM, server, API, database, backup, container, cloud, SSD, AI assistant, deadline, junior, app store), meters' Calm marks [[stress]]; wording: «An own home» → «Your own home», «Launch your own app», «at your parents'», «Dad got…», «Making coins needs…», «Work well from home: two good reviews». Each changed key renamed in both tables in the same commit. |
| Stale keys | 1 | «Your open-source project got popular» (used nowhere). No other unused key; the near-duplicates across sections (*Close* / *close*, *Medium* / *medium*) are different words in RU and SV and stay. |

## The term-consistency check

`tools/terms-check.js` now also checks every translation (tables, Dictionary, Codex), as warnings: a mark whose
English words name the term must name it in RU / SV by the Dictionary's name (any grammatical form), its `real` word
or a plain synonym words.md allows (`SYNONYMS`: RU «младший / старший разработчик», «срок», «ошибка», SV «bildskärm» …);
RU quotes «…», SV ”…”, no SV comma before *och* / *eller* in a list, no RU «(а)» forms, no RU noun after a number param.
`node dev-life/tools/terms-check.js --terms` prints the table: of 186 terms, 115 are marked with their own words in
the texts (214 marks per language) and all of them now agree with the Dictionary — e.g. *stipend* «стипендию,
социальная стипендия» / «stipendium, socialt stipendium»; *exam session* «сессия, сессии» / «tentaperiod(en)»;
*junior* «джуниор(ам, ов)» / «junior, juniorutvecklare, juniorer»; *GPU* «видеокарт(ы, ах)» / «grafikkort».

## For the integrator

**UI literals to reword** (in `ui/`, `sim/`; not this track's files):

| Where | Now | Proposed EN | RU | SV |
|---|---|---|---|---|
| `ui/tabs/life.js:316` | `{n} days left` (an illness: "1 days left") | `n === 1 ? '1 day left' : '{n} days left'` | «остался 1 день» / «дней осталось: {n}» | «1 dag kvar» / «dagar kvar: {n}» |
| `ui/shop.js:429`, `ui/tabs/pc.js:275` | `{n} parts` ("1 parts") | `n === 1 ? '1 part' : '{n} parts'` | «1 деталь» / «деталей: {n}» | «1 del» / «delar: {n}» |
| `ui/tabs/life.js:288` | `{n} people, {close} close` ("1 people") | `People: {n}, close: {close}` | «людей: {n}, близких: {close}» | «personer: {n}, nära: {close}» |
| `sim/people.js:226` | `{kid} moved out to a first own home` | `{kid} moved out to a home of their own` | «{kid} переезжает в своё первое жильё» | «{kid} har flyttat till ett eget hem» |

**Held back on purpose:** the market's news lines (`data/market.js`: «AI assistants change the work: plain web jobs
fewer» → «…: fewer plain web jobs», and marks for [[remote]] / [[layoff]]) — the Life feed keeps a news line as its
English text in the save, so a rename would show old saves' lines in English; worth doing together with a save
migration. The chapter name *Merge Request* stays English in RU and SV (a name), though a child will not know it.

**Docs that quote the old English:** the Life Dream *An own home* / *Launch an own app* in `dev-life/SPEC.md`,
`README*.md` and `spec/timeline.md` (now *Your own home*, *Launch your own app*), *Thrive remote* in
`spec/timeline.md` (now *Work well from home: two good reviews*), the question «Which is faster…» in
`spec/career.md` (now «Which way is faster…»).

**Versions:** the changed data files (`lang-ru.js`, `lang-sv.js`, `glossary.js`, `codex.js`, `events.js`, `goals.js`,
`eras.js`, `meters.js`, `questions.js`) need their `?v=N` bumped and `sw.js` rebuilt at the merge.
