# Texts review (session 8b)

A read of every text the player sees, English and Russian: the data (`data/*.js`), the mentor's hints, the atlas, the
cards, the town, the battle panel, the results and the start screen. What was checked: plain words a 10-year-old
understands, the school terms (Lgr22; the Russian school textbook), true facts, one name for one thing, Russian grammar
and plurals, short lines. Below is what changed; a text not listed was found fine.

## Facts

| Where | Was | Now | Why |
|---|---|---|---|
| Anomalocaris (`data/units.js`) | up to 1 m long | up to half a metre long | the measured fossils give 38–50 cm; 1 m is an old figure |
| Sulfur bacterium | makes sugar from hydrogen sulfide | gets energy from hydrogen sulfide to make sugar | the carbon of the sugar comes from CO₂; H₂S gives only the energy |
| Jaekelopterus | the largest arthropod ever | one of the largest arthropods ever | Arthropleura was about as big |
| Stromatolite | built by mats: the oldest traces of life | built by mats of bacteria: some of the oldest traces | the oldest is not sure; RU «матами» read as swearing → «цианобактериями» |
| Microworld's style (`data/kingdoms.js`) | needs no O₂ | hatches at any O₂ | amoebas and paramecia do breathe oxygen; only the game's O₂ limit of big creatures does not apply |
| The glaciation (`data/chapters.js`) | ice covers the poles | ice covers the South Pole | in the Ordovician only Gondwana, at the South Pole, had ice |
| Gene Spring (`data/objects.js`) | a warm spring that changes genes | a warm spring rich in minerals | nobody chooses a gene change (the mutation card says so) |
| Glucose, the Sugar card, the photosynthesis card | algae make sugar from light (, water and CO₂) | algae make it with the energy of light; use light to make sugar from water and CO₂ | light gives the energy, not the matter |
| The battle forecast's pH line (`sim/combat.js`) | a base quenches the acid | a base neutralises the acid | the school word; RU «гасит» → «нейтрализует» |
| Ammonia (RU) | «гасит кислоты» | «нейтрализует кислоты» | the same |

## One name for one thing

- **Вожак** with a capital letter everywhere in Russian (about 25 lines had «вожак»; the Incubator card showed both).
- **Гнездо** with a capital letter: «В Гнезде: {n}».
- **сахар** in lowercase inside a Russian sentence, as in all other lines («Нужно {n} сахара»).
- «Плыть к стражу» (was «к охране»), next to «Сразиться со стражем».
- «Защищаться» for the battle button Defend (was «Защита», the same word as the Defence number).
- The tutorial says **Capture** the Limestone Rock (was "Take"), as every other source text does.
- The atlas says **acidic** and **alkaline** body, as the battle panel does.
- A settlement is **started**, not "founded": a 4th-grader reads "Found a settlement" as the past of "find" (8 texts: the site card's button, the survival list, the result's ways, the mentor's mid-chapter hint).

## Russian grammar

- Names in templates stay in the nominative and the rest agrees with any gender: «Захвачено: {name}, {atoms} в день» (was «{name} теперь твой», wrong for «скала»), «Это твой источник…», «как только сюда встанет Вожак», «Выбран блок «{piece}»», «открыто здание «{b}»», «Молекула «{mol}» собрана», «Собери молекулу, чтобы открыть здание «{b}»».
- «Ожидание прервано в день {n}» (was «на дне {n}», which reads as "on the sea bottom"); «Наступило {cat}» (was «Пришло»).
- The capital's hint: «…расселяйся в места, которые останутся!» (was broken).
- Plural forms: «+{move} очко / очка / очков хода»; the atlas' "{n} more card(s)" has an English singular now too.
- Species: Арандаспис (was Аранаспис), Виваксия (was Викиксия), Йекелоптерус (was Джекелоптерус); the Leader name Tentacla is «Щупальчик» (was the plural «Щупальца»).
- Decomposers: «разлагают мёртвые останки, и их атомы снова кормят новую жизнь»; the nitrogen fact: «не могут усваивать его напрямую»; the Vent Bacteria atlas line names the building.

## Plainer English

- Spines: "a melee attacker is hurt by 15 % of the damage it deals" (was "takes back", which reads like "heals").
- Moult: "gets back 20 + 6 × Instinct Health" (was "heals … Instinct Health").
- Division: "get back 10 % of their dead each round" (was "win back … of the lost").
- Phosphorus: "there is more life where currents bring it" (was "life is thicker").
- The capital's hint is shorter (under 110 characters); the 7-day warning says "life stays in {will} of {k} biomes" (was "now {will} of {k} biomes").
- The settlement's survival line: "only {n} of the {m} needed creatures" ({m} is the number needed, not the number there).

## New texts of session 8b

The mistakes found by `tools/mistakes-check.js` brought new lines, written the same way (EN and RU): the Sugar the Algae
Garden needs ("Keep 5 Sugar for the Algae Garden: without it no new Sugar comes."), the Nest card's slider that keeps the
Sugar to start a settlement, the Exchange's warning on Sugar or Protein given for carbon and its reminder on carbon
given, the combat variant's line when the settlers' variant is still needed, the advice lines "Open … in the Evolution:
settlers for …" and "Hire settlers: …", and three mentor's hints (an unassembled blueprint, the Colony Centre, the last
Sugar before the garden).

## Left as is

- "Metabolism Exchange", "Thrifty Breathing", "Stagnant water" are hard words for grade 4, but each has its card that explains it.
- «Строматопора» for stromatoporoid (one genus's name, used as the group's) — short and known from school books.
