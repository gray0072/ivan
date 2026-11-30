# Dev Life — the career

Part of [SPEC.md](../SPEC.md). Skills, learning, the market, jobs, offers, interviews, reviews, the ladder, freelance, side projects and a startup. The student years before the first job — the subjects that feed the skills, student jobs, the internship, the diploma — are in [university.md](university.md); the skills start there from 0 (Fundamentals 1, English 2 from school).

## Skills

Each skill has a **level 0–10** (with XP inside a level) and a **best level** (rust never takes it below half of the best). Levels have names the player reads: 0 *none*, 1–2 *beginner*, 3–4 *junior*, 5–6 *middle*, 7–8 *senior*, 9 *expert*, 10 *guru*.

| Group | Skill | Notes |
|---|---|---|
| Base | 🧮 **Fundamentals** | Algorithms, data structures, how computers work. Never rusts. Speeds up every other tech skill a little and helps in interviews (every interview's questions include Fundamentals ones, and its level shows their likely answer); the 📚 tab says so under the skill and in its *Why?* |
| Tech | 🌐 **Web frontend** | jQuery → Angular → React → whatever 2030 brings; the stack's name follows the year in texts |
| Tech | 🗄️ **Backend** | PHP/Java/.NET → Node/Go → … |
| Tech | 📱 **Mobile** | Android/iOS from 2010; iOS needs a Mac (see [computer.md](computer.md)) |
| Tech | 🧾 **Databases** | SQL, then NoSQL, then vector databases |
| Tech | ☁️ **DevOps & Cloud** | Servers → cloud (2012+) → containers (2014+) → Kubernetes (2017+) |
| Tech | 📊 **Data & AI** | Statistics → ML (2014+) → deep learning (2016+, wants a GPU) → LLMs (2023+) |
| Tech | 🎮 **Game dev** | Engines; a passion field, low pay, high Spark |
| Tech | 🔐 **Security** | Rises in demand all along |
| Tech | 🔧 **Hardware** | Learned mainly from building PCs and reading the Codex (see [computer.md](computer.md)); opens embedded and IoT jobs, saves money on repairs |
| Tech | 🤖 **AI tools** | From 2022-11: working with assistants and, from 2025, agents; multiplies the output of every tech skill at work (×1.0 → ×1.6 at level 10) |
| Soft | 🗣️ **English** | Most docs, courses and conferences are in English: it speeds learning, opens international and remote jobs |
| Soft | 💬 **Communication** | Interviews, reviews, the partner's Love a little |
| Soft | 🧭 **Leadership** | Leads, managers, mentoring; needs people to lead (a lead role, mentoring) to grow past 4 |
| Soft | 📈 **Product & business** | Freelance prices, own product, startup, CTO |

### Learning

The routine's 📚 hours go to the **skills in focus**, in turns toward one level (below), by **a method** — the way picked in *How to learn*, one for all of them:

| Method | Cost | Speed | Notes |
|---|---|---|---|
| Free tutorials & docs | 0 | ×1 | ×1.3 with English ≥ 5 |
| Books | small (≈ 400 a book in 2014), once per level | ×1.2 | Fundamentals ×1.5 |
| Online course | monthly (≈ 300 in 2014) | ×1.6 | A certificate counts as portfolio for a junior |
| Mentor (Dana, or a colleague the hero asks) | time of theirs: a favour | ×1.8 | Needs a mentor first (see *A mentor* below); Leadership + for the mentor's side when the hero mentors others later |
| Bootcamp | big (≈ 50 000 in 2015), 3 months full time | ×3 | Replaces work: unpaid leave or between jobs |
| Master's degree (the optional two years after the four-year bachelor's) / evening university (to finish a dropped degree) | full time with a stipend, or part time in the evenings beside a job (no fee, as built); 2 years — chosen in the *Study* card of 💼 and 📚 ([university.md › Dropping out](university.md#student-life)) | ×1.4 on four skills at once, Fundamentals ×2 | Opens research and AI-lab jobs; the evening study gives the missing diploma |
| Conference / meetup | an event | burst of XP | Plus Spark and contacts |

**Skills in focus** (`S.learn.focus`, the ids in the order picked; session 8 replaced the old *Learning plan*, a queue of skills with target levels):

- **Picking.** A tap on a skill in 📚 *Your skills* **toggles** it: in focus (a ✓, the card tinted) or not; any number can be picked. The 🗓️ day plan's *Learning: which skills* is the same state (`Skills.toggle`): a folded row whose summary names the focus (*Web frontend, Backend +1*, or *all the skills you can learn now*), opened it shows a chip per open skill to tick (✓ on the picked ones, the accent border on the one learned now); a redraw while the time runs keeps it open. Only an open skill can be picked (not *AI tools* before 2022-11-30).
- **How the hours go** (`Skills.target`): **each learning hour goes to the lowest of the skills learned** — the lowest level, then the least share of that level's XP done, then the skills' list order (`SKILL_IDS`) on an exact tie. So the lagging skills get the hours first until they catch up, then all of them go round in turns hour by hour, and the picked skills end at one level and grow together. A skill at the top level (10) leaves the turns. The week's preview (`Skills.share`, the 🗓️ arrows' *+N XP a week* per skill) runs the same rule in half hours on a copy of the levels.
- **Nothing picked = all** (`Skills.pool`): with no skill in focus — or when every picked one is at the top level — the hours go by the same rule to **every skill that can be learned now**: open in the game's year and below 10, and learned at full speed on the hero's computer (`Computer.learnFit` = 1). A skill the computer slows (Mobile without a Mac, Game dev and Data & AI without a graphics card, DevOps without the RAM, from their years) is left out of "all" — the 📚 tab marks it *not in "all": your computer slows it* — and is learned (slowed) only when picked. When the computer slows every one of them, all of them count. **Up to level 5** (`SKILL_ALL_MAX`, *middle*; session 8 · group 7): without a pick a skill grows only to it — once every skill that can be learned is there (*Nothing is picked, and every skill is at level 5: without a pick they grow no further. Pick skills to learn more.*, `Skills.target` why `cap`) the 📚 hours teach nothing until skills are picked; going further (senior, expert, guru) needs a focus. The job's own XP (its stack, Communication, Leadership, Product) is not capped. Why: the hours spread in turns over fifteen skills kept them all growing together, so a life that never picked one ended near the top in all of them ([docs/balance](../docs/balance/README.md)).
- **A bootcamp** sends every hour to its own skill (the skill learned when it started) for its three months.
- **Shown:** the 📚 *Learning now* card says what is in focus (*In focus: Web frontend, Backend, Databases.* / *nothing picked, so all the skills you can learn now*), the skill learned now and why (*Learning now: Backend, the lowest of your focus.* · *…, the only skill in your focus.* · *… Nothing is picked, so the lowest of all your skills.* · *…, your bootcamp.* · the cap above) and the rule in plain words (*The hours go to the lowest of your picked skills first, then to each in turn.*); the same line stands under the 🗓️ list; the skill's chip *📚 now* in *Your skills*; the HUD's *now* line and the scene show the skill of the hour (`S.now.detail`); a skill's *Why?* says *Learned now* or *In focus*.
- **The way** (*How to learn*) is one for every skill (`Career.setMethod`); a way that is not open says why (a banner). Books are bought once per level **of each skill learned** (the lowest first; when one cannot be paid the way falls back to free tutorials); a course gives a certificate for each level from 3 of each skill learned.
- **An old save** (`Skills.ensure`, no version bump): the learning plan's skills become the focus (in its order), or, with no plan, the one skill learned then (`S.routine.choices.learn`, the default *Fundamentals* too); `S.learn.queue` and `S.routine.choices.learn` are dropped. A new life starts with nothing picked (all).
- The electives picked for a student lean to a skill in focus; the typical life of the chapter cheats (`Cheats.forward`) picks `TYPICAL_FOCUS` (web, backend, databases — the Balanced bot's) when nothing is picked.

**A student's hours** — while studying, the slider *Learning hours for the university* in the 🗓️ day plan splits the 📚 hours: that share goes to the university's subjects (the exams), the rest to the skills in focus by the rule above; a hint under the slider says it in hours ("A weekday: 3 h for the university's subjects (the exams), 3 h for your own skills: English, Web frontend"). *Learning now* shows the hours as *yours / for the university*, and when all of them go to the university it says so and points to the slider (not "no learning hours").

**A mentor** comes from work, two ways: **Dana**'s card at the first job (2014–2017, once; *Say yes* makes her the mentor for good), or **asking a colleague** — *Ask a colleague to mentor you* in 💼 *Your moves* and in 📚 under *How to learn*. It needs a job with colleagues (not freelance, not the own startup) and a month there; the chance (a word, `MENTOR_ASK`) grows with Communication, the performance and the job's growth; after a no the hero can ask again in three months. The colleague mentors while the hero works there: a new job or none ends it (a feed line). The 📚 tab says who the mentor is, or where one comes from, next to the Mentor way.

**Learning speed** = hours × method × Focus × Spark × (1 + Fundamentals/20) × the PC's fit (Data & AI wants a GPU from 2016, Mobile iOS wants a Mac, DevOps wants RAM for containers; a weak PC halves the speed and the tooltip says which part is missing).

**On the job** the hero learns the job's stack slowly (≈ a quarter of the speed of the same hours of study) and keeps it from rusting.

**Rust:** a skill unused (no job use, no study, no side project) for more than a year loses XP slowly, never below half the best level. Fundamentals, English (if used at all) and Hardware (if a PC is built every few years) do not rust.

## The market

`data/market.js` has, for each skill and year from 2010 to 2050, a **demand** (0.5–2.0) — the multiplier of salaries and of the number of offers that need that skill. Real trends to 2026, invented after (labelled *forecast* in the Market chart):

- Mobile rises 2010–2014, settles; Web frontend rises with the SPA years, flattens; Backend steady; DevOps & Cloud rises from 2013; Data & AI rises from 2015, jumps in 2023; Security rises slowly all along; Game dev low and steady; juniors' demand overall drops in 2023–2025.
- **Shocks** (events in [timeline.md](timeline.md)): the 2020 pandemic (a dip for three months, then a remote-hiring boom 2021), the 2022–2023 layoffs (all demand −20 % for a year, the hero's company may lay off), the AI era (Data & AI ×1.8, AI tools required in many offers from 2024, plain Web frontend −15 %).
- **Difficulty** scales the shocks (Easy halves them, Hard adds random smaller ones).

The 📈 Market view (in the 💼 Career tab): a line per skill over the years so far, the hero's levels as dots, *Hot* and *Cooling* tags, and a one-line news for each change ("Companies want cloud skills: DevOps & Cloud demand +15 %"). What the demand means level by level — the pay and the skills a junior, a middle, a senior and a lead are asked for now — is the Offers view's *Pay and skills by level* ([The 💼 Offers view](#the--offers-view)); each links to the other.

## Jobs

A job (`data/jobs.js` holds the company kinds and the offer templates) has:

| Field | Values and meaning |
|---|---|
| **Company kind** | Outsourcing agency, product company, startup, bank / enterprise, big tech, game studio, government / university, AI lab (2023+), own business; each with 7–16 invented company names (`COMPANY_KINDS[].names`, about 90 in all, never a real brand) |
| **Title** | Intern → Junior → Middle → Senior → then a branch: **Lead** → **Architect** / **Staff**, or **Lead** → **Manager** → **Head** → **CTO**; outside the ladder: freelancer, founder, teacher |
| **Salary** | Per month: base by title and year ("Salaries" below) × the stack's demand × the company kind × the city × the difficulty; the offer shows it before tax as job ads do, the account receives it after tax |
| **Hours** | Core hours (6–9 h) and the **overtime culture** (none / sometimes / often / crunch), paid or not |
| **Where** | Office, hybrid (2 or 3 days), remote (mostly from 2020; a few before); office's place for the commute. **The pandemic** (HISTORY `pandemic`, 2020-03-16) sends an office or hybrid job home: remote, no commute, the home desk's Back & Eyes weigh more (a feed line); when the offices open again (HISTORY `hybrid`, 2022-04-01) the company calls its people back as hybrid (2–3 days) by its kind — government and banks most, startups and own businesses least, a relocation abroad always — or stays remote (`PANDEMIC_HOME`) |
| **Stack** | 1–3 skills required with minimum levels; ✨ "nice to have" skills |
| **Education** | Some offers want a **diploma** (enterprise, government, some jobs abroad) or a **master's** (research, AI labs); the comparison shows ✔ / ✘; *with honours* is a small plus |
| **Equipment** | **Own PC (BYOD)** with minimum specs, or **a company laptop** of a tier (*weak*, *good*, *top*), or **an office desktop** (only at the office); the company's equipment replaces the hero's PC for work hours, so a weak one is Focus − |
| **Stress** | Base Calm effect per work hour |
| **Growth** | Speed of on-the-job learning, a mentor in the team, a learning budget per year, a conference a year |
| **Novelty** | Spark effect: new tech and interesting problems vs maintenance of an old system |
| **Stability** | Chance of the company closing or laying off in a year (startups high, government low) |
| **Perks** | Gym (Fitness + without money), canteen, health insurance, parental leave top-up, a four-day week (2030+), equity (startups: a lottery ticket that pays big in a few cases) |
| **Team** | A short line about the people: friendly, tense, distributed; Friends + for a friendly team |

### Salaries

The base salary by title and year, a month **before tax**, in the sizes of Swedish kronor (SPEC "Settings › Money"), on Medium, for a product company in the hero's medium-sized city with the stack's demand at 1.0. The tax curve of the home country leaves **≈ 76 %** of it up to about 50 000 and less above (a junior's 32 000 is ≈ 24 500 after tax, a senior's 65 000 ≈ 46 000); the account receives the amount after tax.

| Title | 2014 | 2020 | 2026 | Notes |
|---|---|---|---|---|
| Intern (summer) | 20 000 (2013) | 24 000 | 26 000 | A startup's ≈ 12 000; research unpaid |
| Part-time junior (16–20 h/week, while studying) | 15 000 (2013) | 18 000 | 20 000 | The 4th year's job |
| Junior | 32 000 | 36 000 | 40 000 | Few offers in 2023–2025 |
| Middle | 40 000 | 46 000 | 52 000 | |
| Senior | 48 000 | 57 000 | 65 000 | |
| Lead · Architect · Staff | 55 000 | 65 000 | 75 000 | |
| Manager | 58 000 | 68 000 | 80 000 | |
| Head | 65 000 | 78 000 | 95 000 | |
| CTO | 70 000 | 88 000 | 110 000 | A startup's CTO less, with equity |
| Teacher (a university lecturer) | 34 000 | 39 000 | 44 000 | Calm +, Spark + |
| Freelancer | 500 an hour | 650 | 800 | Billed hours only; no paid vacation, no sick pay, own insurance and pension (10 %) |
| Founder | 0–30 000 | 0–35 000 | 0–40 000 | Paid from the investors' money, if any |

- **Between the columns** the base grows smoothly; **after 2026** (*forecast*) it grows with the difficulty's inflation (2 % a year on Medium: CTO ≈ 151 000 in 2042), times the market's demand.
- **The multipliers:** the stack's demand 0.5–2.0 ([The market](#the-market)); the company kind (outsourcing agency ×0.9, startup ×0.9 with equity, bank / enterprise ×1.05, big tech ×1.3, game studio ×0.85, government / university ×0.85, AI lab ×1.4); the city (the home city ×1.0, a capital ×1.15, abroad by the country, e.g. ×1.6 for a US big-tech relocation); the difficulty (Easy +15 %, Hard −10 %).
- **Raises** at a review are 0–15 %, never above the title's base × 1.2 and never leaving the salary below its base × 0.85 (the yearly pay round); a new job usually pays 5–20 % more than the old one — the reason to look at offers.
- **Unemployment money** is half of the last salary after tax for six months; **severance** two months of salary.

### The current job

- **Performance** (0–100) grows with output: work hours × Focus × skill fit (the stack's levels vs the title's expectation) × the AI-tools multiplier; drops with slacking, a long illness without sick leave, burnout. Each work hour it moves a little toward a number (`Career.perfInfo`): 12 + 58 × Focus at work × the skills' fit × AI tools × the work computer, + overtime against the culture's expected hours (+5 an hour above, up to +15; −6 an hour below), + the time in the title (up to +6).
- **The job view shows what moves it** under the performance bar: *Where it is going* (that number, its word, ▲▼) and each part with its value and where to change it — 🎯 Focus at work (Energy, Rest and Calm from the 🗓️ day plan; the desk, the computer and a quiet home from 🛒; the lowest meter named; a company machine replaces the own PC), 🧩 the skills for the job (the stack's chips; *Put it in focus in 📚 Learn*), 🤖 AI tools, 💻 the computer worked on (when it is not neutral), ⏰ overtime (the team's expected hours against the plan's; *Move Work above the core hours in the 🗓️ Day plan* — the Work row of a weekday moves up to 6 h above the core, never below it), 📅 the time in the title — and a quick-boost note: the ready plan **Crunch** (3 h of overtime a weekday) raises it fast at the price of sleep, Rest, Calm, friends and family, and weeks of it lead to burnout. Only the **latest review of this job** is shown (its word, the raise, the month), not the older ones nor the last job's.
- **Every six months a review card:** the performance in words, then a raise (0–15 %), a bonus, a promotion offer, or a *let's improve* note with a plan (no firing from a review on Easy and Medium; on Hard, two bad reviews in a row bring a warning, the third a calm *Let's part ways* with severance).
- **Promotions** need performance ≥ 70 at a review, the next title's skill levels and, for Lead and up, Leadership and Communication. A promotion card shows the new duties: Lead has fewer coding hours (Spark −, Leadership ++), Manager almost none.
- **The next step** — a card per next title in the job view (*How to become Middle*), the conditions the review checks (`Career.promoInfo`, the same as `promoOptions`), each with ✓ / ✗ and the hero's number: the months in the title (`PROMO_MIN_MONTHS`: 18 as a junior, 24 as a middle …), the main stack skill's level (the title's `level`), the years of work (`years`; each great review among the last four counts half a year more), the title's soft skills (`needs`), the performance a review needs (70, 78 for Lead and up). All ✓: the next review offers it (its date shown); else where to grow (📚) and that another company may offer the title sooner once the skills fit.
- **Asking for a raise** is a button once a year: success by performance, the market's demand and an offer in hand (the counter-offer mechanic — taking a competing offer to the boss).
- **Days off** ([life.md › Money › Days off and pay](life.md#money)): the job card shows *Paid vacation: N of 25 days left this year* and *Sick pay: 80 % from the second day* (a freelancer: *none*, *none*, with *A day off or a day in bed bills no hours*); *Plan time off* in *Your moves* opens the *Time off* card, each trip with its cost and whether its days are paid.
- **Quitting** is a button: with a notice period of a month; a gap between jobs is a free time for learning or rest (no salary).
- **If you quit: what next** — beside *Quit* in *Your moves*, a folded card whose summary carries the key numbers (*a job in ≈ 3 weeks · freelance ≈ 70 300 a month · money for ≈ 13 months*), from `Career.quitOutlook()`: the last day after the notice; 🔎 *Look for a new job* — the same numbers as the 🎓 tab's *If you leave now* (`Offers.outlook({ first: OFFER_AFTER_JOB_DAYS })`: an offer every ≈ N days while looking without a job, the interview's chance, with a diploma when there is none, the pay of the title the skills fit, a job in about N weeks); 💻 *Work for yourself* — the rate *Go freelance* would set now and the month at the day plan the freelance job would leave (`Career.freelanceQuote()`: the freelance job put in place on a copy, `Routine.fix`, `freelanceGross` — the same number the job card and the comparison show once freelance, and the months then pay that on average), before and after tax, then *Own insurance and pension −N a month*, *Left after tax and them ≈ N* and *Paid vacation · Sick pay: none* (a day off or a day in bed bills no hours), or the month freelance opens; 🎓 *Back to the university* / *A master's degree* when the *Study* card offers it; 🌿 *Rest and learn* — the money (account + savings + fund), what a month costs (`Money.spendMonth`: the fixed lines, food, going out) and how many months it lasts. The quit card repeats the job, the freelance (with what is left after tax and the own insurance) and the money lines; the *Go freelance* card says it in plain words — paid only for the hours billed, no paid vacation, no sick pay, the own insurance and pension — and shows the rate, the month before and after tax, the insurance and pension a month with what is left, and *A week off or a week in bed: no pay for it*.

## Offers

- **Not while studying full time:** no offers come to a full-time student (or one on academic leave): a student job, the internship and the 4th year's part-time junior job are the work then ([university.md › Student jobs](university.md#student-jobs)); the evening study and a part-time master's get offers as a worker does.
- **Never the own company:** an offer never comes from the company the hero works at, nor from one whose offer already waits (`Offers.roll`).
- **Open to offers** — a switch in the 💼 tab's job view and at the top of its Offers view (one setting): off — rare recruiter calls only when Reputation is high; on — **an offer every 2–6 game weeks**, more with Reputation, contacts from conferences and the market's demand for the hero's skills. A job search costs time: each interview takes the evening or a day off. **The switch stays as the player set it**: a new job does not turn it off (losing or leaving a job turns it on). **Off is off without a job too**: no offers come then, only a recruiter's rare call, and that call waits in 💼 *Offers* instead of opening its card (the job view says the switch is off).
- An offer comes as a card that does not pause on *Important only* unless it beats the current job in money by > 20 % or matches a Life Dream (*Live abroad*, *Lead by 35*).
- **The comparison card** — two columns, the current job and the offer, row by row with ▲▼ coloured on the offer's side: salary (and *in a year* with the expected raise), hours and overtime, commute (hours per week), where, stack (with the hero's levels ✔ / ✘), equipment (with what it means for the hero's own PC), stress, growth, novelty, stability, perks, team; and below, the **effect on the week** — the routine's arrows recomputed for the new job, money per month. The requirements the hero does not meet are listed with what is missing ("Backend 6 — you have 5"; "Own PC with 16 GB RAM — you have 8"; "Mac for iOS"). **A freelancer has no salary**: the current column shows a month at the day plan's work hours × the share clients pay for on average (`FREELANCE_BILLED`'s middle × the stack's demand × reputation, as the month really pays) × the rate (`Career.freelanceGross`: ≈ 6 h × 22 days × 65 % × 800 ≈ 68 000 in 2026), with *N paid hours a month × rate* under it, no raise in a year; its **after tax** row takes off the own insurance and pension too (*less N of own insurance and pension*), so a freelancer's month and a job's compare honestly; the week's money and the 💼 job card (*A month at this pace*, then *Own insurance and pension* and *Left after tax and them*) use the same numbers. A row **Days off, illness, pension** (`cover`) says what a job pays besides the salary — *25 paid vacation days a year · Sick pay 80 % · Insurance and pension paid by the company* — against a freelancer's *No paid vacation, no sick pay · Own insurance and pension −N a month* (▲ on a job's side).
- **Choices:** *Apply* (starts the interview), *Ask for more* (a counter on salary or remote days, may lose the offer), *Decline*, *Keep for a week* (the offer waits 7 days in the 💼 tab, the comparison open there).
- **Offer shapes that make choices interesting:** a well-paid enterprise job with a top laptop, a legacy stack and a long commute; a startup with equity, crunch and new tech that wants the hero's own strong PC; a remote job abroad that needs English 6; a game studio that pays less with Spark +++; an AI lab that wants Data & AI 6 and a GPU with 16 GB.

### The 💼 Offers view

From the top: the interview going on, **Open to offers** and **the filter**, *Offers waiting*, *Filtered out (N)*, *Jobs to grow into*, *Pay and skills by level*.

- **The filter** — *Which new offers open a card*: one choice of `OFFER_FILTERS` (a 3 × 2 grid on a phone), kept in the save as `S.career.filter` (`'all'` for an old save): **All** · **Higher pay** (more than the job's salary, or a freelancer's month) · **Fewer hours** (the core hours + the overtime the culture expects, a week) · **Shorter commute** (hours a week, `Offers.commuteWeek`; a remote one always passes) · **Remote or hybrid** (not in the office every day) · **Better growth** (a higher title, or the same with more growth). It judges only the offers that come by themselves (`Offers.deliver`: the roll and the recruiter's call), never the internship's, Max's, a cheat's or one the hero applied for. An offer that does not pass opens no card, does not stop the time and never reaches the Bus `offer`; it waits in **Filtered out (N)** (folded, `S.career.filtered`, at most `OFFERS_MAX`, expiring as offers do) with its reason in the numbers compared (*Pay 43 600 — yours is 44 100*; *About 60 h of work a week — yours is 40 h*; *In the office, 5 days a week*; *Not a higher title; growth low — yours is medium*), a feed line *An offer from {company} did not pass your filter*, and a tap opens it as any offer (`Offers.unfilter`: into the offers waiting, the comparison). Without a job the filters that compare with it let every offer through (the hint says so).
- **Jobs to grow into** — the vacancies board (`Offers.board()`, `S.career.board`): `BOARD_SIZE` (3) job ads a step or two above the hero's title (or the job's, if higher: the next titles of the ladder, and one beyond), the first ones in the hero's directions (the job's main skill, then the best skills), **new on the 1st of every month** (sim/career.js rolls it at midnight). It is rolled by the same code as an offer, from a stream seeded by the life's seed and the month (`Rng.hash('board', S.seed, ym)`) with `S.rng` and `S.nextId` put back after it, so it is the same after a reload and never changes the life. Each vacancy shows the company, the title, where, the hours and the overtime, the pay before tax as a range (± `BOARD_PAY_SPREAD` around the offer's number), the stack and English with the hero's levels ✓ / ✗, the education it asks, and **what is missing** (`Offers.vacancy`: `Offers.missing` and the years of work the title's offers come after, *Work experience 4 years — you have 1.7*). **Apply for this job** opens when every line is at most `BOARD_APPLY_GAP` (1) short and no offer from that company waits: the vacancy becomes a real offer (`Offers.boardApply`, source `board`, a week to answer) and its comparison opens — the interview's chance is the real one (`Offers.chance`), lower when a skill is short. Once a month per vacancy (*You applied*).
- **Pay and skills by level** — for the hero's directions (chips when there are two or three, `Offers.directions()`), the ladder's first steps **Junior · Middle · Senior · Team lead** (`Offers.slices(skill)`): the pay range an offer of that title in that direction brings now (`tplPay` over the templates whose main skill it is: the title's base × the stack's demand × the company kind × the difficulty × abroad, the AI line's variant, the jitter's ends — the offers rolled fall inside it), the main skill's levels asked, the skills at least `SLICE_SHARE` of them ask (and the lead's soft skills), English, how many in 10 want a diploma, the years of work the offers of that title come after (✓ / ✗ against the hero's), *you are here* on the hero's title; a chip is ✓ when the hero's level meets every offer, ~ some, ✗ none. Above it the direction's demand now in plain words (*Backend now: demand 1.15, companies want it more than usual. It moves the pay by about ×1.03.*) with **See it on the market chart** (the 📈 view with that skill drawn, `MarketChart.focus`); the chart links back (*Pay and skills by level*).

### Interviews

An interview is a small card sequence (1 round on Easy, 2 on Medium, 3 on Hard):

1. **A chat** — Communication and Calm decide the impression (shown as a bar).
2. **Questions** (Medium and Hard) — 2–3 short multiple-choice questions from `data/questions.js`, by the job's stack and the year, simple and friendly ("Which way is faster to find a name in a sorted list of a million: reading from the start, or halving the list each time?"; "What does RAM hold when the computer is switched off?"). The hero's level of the skill **highlights the likely answer** at higher levels (a senior "knows"); a wrong answer lowers the chance, never ends it.
3. **The result** — the chance is shown before the start (*likely*, *maybe*, *a long shot*); preparation (a weekend of study before, a book) raises it. A refusal is a kind card with what would help ("They wanted more Backend").

## Side projects, freelance and an own product

- **Open source** — Reputation and portfolio, Spark; *maybe* a star moment (a card: the project gets popular, offers more likely, a conference talk invitation).
- **Own app** — portfolio; after enough hours a **launch** card: users grow by the app's quality (the skills used), Product, the market of its year; small monthly income, sometimes larger; it can be sold, closed or grown into a startup.
- **Freelance gigs** — cards with a client, a fee, a deadline in hours and a needed skill; done in side-project hours; money and portfolio; a late gig is Calm − and Reputation −. Full-time **freelancer** is a career choice from chapter 2 (income varies, the hero sets the hours). Its trade (session 8, [docs/balance/README.md](../docs/balance/README.md)): paid for the hours billed only — the share clients pay is `FREELANCE_BILLED` (45–85 %) × the stack's demand × the reputation (`FREELANCE_REP_X`: × 0.85 at 0 to × 1.25 at 100) — **no paid vacation and no sick pay** (a day off bills no hours), and **its own insurance and pension** (`FREELANCE_COVER`, a fixed money line of 10 % of the month before tax). The rate starts at the year's freelancer base × the best skill's level and **grows each January** to the year's rate for the skill then, never down (*New clients pay more: your rate is N an hour*). Measured: at its 6 h a day it earns ≈ × 0.83–0.93 of a comparable employee's money a year, ≈ × 1.07–1.20 an hour; at 8 h ≈ × 1.0–1.17 (`tools/freelance-check.js`).
- **Blog / videos** — Reputation, Communication; slow money from chapter 3.
- **Startup** — from Max's card (chapter 3 or 5) or the own app's growth: the hero leaves the job (or goes part-time), sets the hours (crunch likely), money from savings and investors' cards; three years of yearly cards — growth, a pivot, an acquisition offer, a closure. A closure is never a loss: the hero gets Product +, Leadership +, Reputation + and goes back to the market with a Founder title that some offers love.
  - **As built** (`Career.startupTurn`, the cards `startup-*` of `data/events.js`): every yearly turn is a card, never only a feed line — *Investors for {company}* (a salary from now), *A new idea for {company}*, *A buyer for {company}* and *{company} closes*. **A sale needs the hero's yes**: the buyer's card pauses the game with the share's money and two choices, *Sell your share* (the money as a `sale` line, Reputation +10, the job ends: *the startup was bought* in the profile) and *Keep building* (it goes on; its next yearly turn is a last one — sold or closed); while it waits, no new turn comes. The third year's turn is the last: a buyer or the end. The 💼 job view says that once a year a card tells how it goes, and *A buyer waits for your answer* while one does. (Before this, a turn was only a feed line and a sale happened by itself.)

## Reputation

A hidden 0–100 number shown as stars in the profile: grows with good reviews, conference talks, open source, blog, a startup; makes offers come more often and better; makes interviews easier. The **profile** (a page like a CV in the 💼 tab) lists the jobs, the skills, the portfolio and the talks — a nice thing to read in the Memoir.
