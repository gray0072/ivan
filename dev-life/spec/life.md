# Dev Life — the life simulation

Part of [SPEC.md](../SPEC.md). The meters, the routine, the body, money, home, the people and the events. Numbers here are the starting tuning; they live in `constants.js` and `data/`, and the bot ([SPEC.md › Testing](../SPEC.md#testing)) checks them.

## The meters

Every meter is **0–100 and higher is better** — so tiredness is shown as Energy, sleepiness as Rest, excess weight as Fitness (with the weight in kg beside it), stress as Calm. A meter has a colour band (≥ 70 green, 40–69 calm yellow, 20–39 amber, < 20 soft red — never alarming), a trend arrow from the last week, and a tooltip that says **why it moves** ("▲ sport 4 h/week, ▼ sitting 10 h/day, ▼ fast food").

| Group | Meter | What it is | Moves fast or slow |
|---|---|---|---|
| Body | ⚡ **Energy** | The day's fuel; sets how well the hero works and learns today | Fast (hours) |
| Body | 😴 **Rest** | The sleep balance; sleep debt pulls it down, it refills with good nights | Days |
| Body | 💪 **Fitness** | Shape and stamina; the weight in kg is shown with it | Weeks |
| Body | ❤️ **Health** | The base; sets the chance of illness and how fast the hero recovers | Months |
| Body | 🪑 **Back & Eyes** | Posture, eyes and wrists; from the workplace, sitting hours, breaks and sport | Weeks |
| Mind | 😊 **Mood** | Cheerfulness, joy of life | Days |
| Mind | 🧘 **Calm** | The opposite of stress; deadlines, overtime, money worries and conflicts lower it | Days–weeks |
| Mind | ✨ **Spark** | Inspiration and curiosity; new things raise it, routine and a boring job lower it; it speeds up learning and side projects | Weeks |
| People | 🤝 **Friends** | The social circle; time with friends and answered invitations | Weeks |
| People | 💞 **Love** | The relationship with the partner (once there is one) | Weeks |
| People | 🧸 **Kids** | The bond with each child (one meter per child, the HUD shows the lowest) | Weeks |

The HUD shows a compact column of the icons with their bars; the People group shows only what exists (no partner, no 💞).

**Derived values** (shown in tooltips and reports, not as meters):

- 🎯 **Focus** = f(Energy, Rest, Calm, the workplace's Focus, the PC's speed, noise at home). Multiplies the output of work, learning and side projects.
- 🔥 **Burnout risk** — rises while Calm, Rest and Mood stay below 35 together; shown as a small flame on the HUD when it is above half. At full it brings the *Burnout* card (see "Illness and burnout").
- ⚖️ **Weight** in kg and a gentle band (*Fit*, *OK*, *A bit heavy*, *Heavy*; never a number like BMI on screen for children — the band and the kg only).

### How the meters move

Each game hour the routine's current activity adds its effects (table below) scaled by the difficulty's drift; then slow effects apply once a day (food, home comfort, money worries, the workplace) and once a week (relationships, Spark's routine decay). The routine screen sums them into the **weekly arrows** shown next to each meter.

| Activity | ⚡ | 😴 | 💪 | ❤️ | 🪑 | 😊 | 🧘 | ✨ | 🤝 | 💞 / 🧸 | Other |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 😴 Sleep | ++ | ++ (to need ≈ 7.5 h; below it a debt) | | + | + | | + | | | | |
| 💼 Work | −− | | (−) sitting | | − sitting | ± job's fit | − stress of the job, −− overtime | ± job's novelty | + colleagues | | money, job skills, performance |
| 🚌 Commute | − | | + if by bike / walking | | | − long | − long | | | | |
| 📚 Learning | − | | | | − sitting | + | | ++ new, − if forced | | | skill XP |
| 🛠️ Side project | − | | | | − sitting | ++ | ± | +++ | | | portfolio, reputation, maybe money |
| 🏃 Sport | − now, + max | + (sleeps better) | +++ | ++ | ++ | + | ++ | | + team sport | | weight − |
| 👨‍👩‍👧 Family | − with small kids | | + walks, play | | | ++ | + | | | +++ | |
| 🍻 Friends | − | − late nights | | | | ++ | ++ | + | +++ | | money − |
| 🎮 Hobby & rest | + | | | | − if at a screen | ++ | ++ | + | | | |
| 🧹 Chores & meals | − | | | | | − if too many | − if too many | | | + shared | |

Diminishing returns everywhere: the 5th hour of sport in a day gives little, the 13th hour of work gives almost nothing but stress. A meter above 90 needs effort to stay there; a meter below 20 recovers faster once the cause is gone ("the body wants to heal").

## The routine

Two plans, **Weekday** and **Weekend**, each a 24-hour day. The screen shows the day as a **24-hour ring** (a clock face with coloured arcs) on a desktop and as a **list of sliders** (± 0.5 h steps) on a phone; dragging a border between two arcs moves an hour from one activity to the other.

- **Fixed by the situation** (grey, not draggable but explained): the job's **core hours** (a contract of 8 h; less is *slacking*, a performance risk; more is *overtime*, paid or not by the job — the Work row of a **weekday** is a slider from the core hours up to `OVERTIME_MAX_H` above them, never below, its note saying *N h of overtime*; the ready plan *Crunch* sets 3 h; [career.md › The current job](career.md#the-current-job) shows what overtime gives the performance), **commute** (from the job's place and the home; zero when remote), **chores & meals** (a minimum from the household: 1.5 h alone, 2.5 h with a partner, 4 h with a baby; lowered by what money buys, see "Money buys time").
- **Free hours** are split by the player between sleep, learning, side project, sport, family, friends and hobby & rest.
- **Choices inside an activity:** Learning — *which skills* (the skills in focus, taking turns) and *how* (see [career.md › Learning](career.md#learning)); Sport — *running*, *gym*, *cycling*, *swimming*, *yoga*, *football with friends* (each with its cost, equipment and its mix of Fitness, Back & Eyes, Calm, Friends); Hobby — *games* (needs the PC, Mood more with a better GPU), *series*, *reading*, *music*, *drawing*, *board games*; Side project — *open source*, *own app*, *freelance gig*, *blog / videos*.
- **Live preview:** while a slider moves, the weekly arrows next to each meter, the month's money and the skills' speed update at once — the core of "understanding how it acts on the hero".
- **A changed plan clears the old advice:** every change of the plans' hours (a slider, a ready plan, *Crunch*, a nudge's **Apply**, the weekday or the weekend) drops the gentle nudges shown and restarts every meter's count of falling weeks, so a nudge comes only from the trend of the new plan (`NUDGE_WEEKS` weeks of it; [SPEC.md › Idle play](../SPEC.md#idle-play)). A choice inside an activity (the skills in focus, which sport) leaves them.
- **Presets:** *Balanced*, *Crunch* (work 11 h, sleep 6 h), *Study sprint*, *Family first*, *Recovery* (sleep 9 h, sport, hobby, no overtime). The player can save two own presets.
- **Special days:** vacation (the routine is replaced by the trip's), sick days (bed), the exam session (chapter 1), a newborn's first months (sleep is broken: Rest's need is met at 60 % whatever the slider says).
  - **A vacation has a place** (`S.routine.special.place`, set by the card's choice: fx `special: { kind: 'vacation', days, place }`): `'sea'` (*A week by the sea*: the summer card, *Time off*), `'cabin'` (*A cheap cabin nearby*, the burnout card's long vacation, *You need a break*'s week off) or `'home'` (an old save's vacation). While a trip away lasts, **every hour** of it — the night too — is `S.now.place 'out'` with the trip's vignette (`TRIP_VIGNETTE`: `beach`, `cabin`; `Routine.trip`, `Routine.place`, `Routine.vignette`), and `S.now.trip` names the place: the HUD's *now* line starts with it (*🏖️ By the sea · 🎮 Hobby & rest until 22:00*, *🌲 At a cabin*, *🏡 Days off at home*) and the scene draws it ([screens.md › The main screen](screens.md#the-main-screen)). A stay at home keeps the home.
  - **Time off on purpose:** *Plan time off* in the 💼 job view's *Your moves* (an employee or a freelancer; off while days off are on) opens the card *Time off* (`time-off`, offered only): *A week by the sea*, *A cheap cabin nearby*, *Not now* — each with its cost and its pay (below).
  - **The pay of days off** (`Career.daysOffQuote` / `Career.daysOff`, [Money › Days off and pay](#money)): every vacation and illness choice of a card says it in its effects line, next to its cost.

## Body

### Food

A monthly choice (the Home tab), mixing allowed by sliders of shares:

| Food | Money/month (2010, alone) | Time | Effect |
|---|---|---|---|
| 🍜 Instant & fast food | 2 600 | 0.5 h/day | Fitness −, Health −, weight + |
| 🍳 Cooking at home | 2 000 | 1.5 h/day | Fitness +, Health +, Mood + if *cooking* is liked, Love + if together |
| 🥗 Healthy delivery | 5 500 | 0.2 h/day | Fitness +, Health + |
| 🍽️ The job's canteen | — (perk) | — | Health + on workdays |

The four sliders always make 100 %: moving one shares what is left among the others in the proportions they had when the drag began (in steps of `FOOD_STEP_PCT`), so one food can be set straight to 100 %; the tab is not redrawn while a finger holds a slider. Cooking is the cheapest and the healthiest but costs time; fast food buys an hour a day with money and health. A household of two pays about 1.7× the amount, a child adds about a third. The student years have their own cheaper choices (the canteen, [university.md › Money](university.md#money)).

Coffee is its own small line: none, instant, a coffee machine (bought once, Energy + in the mornings, Rest − if after 16:00 in the routine).

### Weight

The hero starts at 18, 180 cm and 70 kg (the dorm's fast food and the canteen are the first test). Each day: weight changes by (food's calorie level − the day's activity − the base) × a small factor; ±0.1 kg on a bad or good day at most. Age slows the base by a little each decade. The puppet's waist follows the weight. The band and the kg are shown in the Body tooltip and in the birthday report's chart; Fitness is the meter.

### Illness and burnout

Illness is never deadly and never long; it costs days and money, and it teaches. **Sick days cost pay** ([Money › Days off and pay](#money)): an employee gets **sick pay** — the first work day unpaid, then `SICK_PAY` (80 %) — and a freelancer none; every choice that keeps the hero home (*Take sick days*, *See a doctor*, *Rest and drink a lot*, COVID's, the burnout's *Talk to a doctor* — a sick leave, kind `recovery`) shows it: *Sick pay: you miss ≈ 3 040* / *No sick pay: you miss ≈ 9 000*. *Carry on as usual* keeps the pay and costs Calm and a longer cold.

| Card | When | What it does | Choices |
|---|---|---|---|
| 🤧 **A cold** | Random, more likely with low Health, low Rest, winter, small kids at kindergarten | 3–7 days of low Energy | *Work through it* (Calm −, longer illness), *Sick days* (performance a little −, faster), *See a doctor* (money, fastest) |
| 🤒 **The flu** | Rarer, winter, low Health | A week in bed (the routine replaced) | *Rest and fluids*, *See a doctor* |
| 😣 **Back pain** | Back & Eyes < 30 for weeks | Focus −, sport limited | *Physio* (money, a few weeks), *Better chair* (opens the shop), *Ignore* (it comes back) |
| 👓 **Tired eyes** | Back & Eyes low, many screen hours, age | Focus − in the evenings | *Glasses* (money once; the puppet wears them from then on), *Breaks every hour* (the routine's 20-20-20 rule: −0.3 h of work, Back & Eyes +) |
| 🩺 **Check-up** | Every 2 years, or after 40 every year | Shows Health's causes in plain words | *Go* (money, half a day, a hint of what to change, Health +) / *Skip* |
| 🦠 **COVID** | 2020–2022, chance by contact | 1–2 weeks | as the flu |
| 🔥 **Burnout** | Burnout risk full | The hero cannot work well: 2–4 weeks of *Recovery* routine forced, Spark falls | *Talk to a doctor* (sick leave, the job keeps the place), *Take a vacation* (money), *Quit and rest* (no salary, full recovery, then a job search) — after it, Burnout risk rises slower for two years ("lesson learned") |

## Money

One currency in the whole game, with no name and no sign: amounts are plain numbers grouped by thousands (`12 500`) with a small coin 🪙 where it helps, and their sizes are those of **Swedish kronor** in the game's year (SPEC "Settings › Money"). Salaries and prices follow the year (inflation at the difficulty's rate), so a 2040 coffee costs more than a 2010 one (≈ 25 in 2010, ≈ 45 in 2040 at 2 % a year) and the reports show both the nominal number and "in 2010 money".

Typical sizes (2010 money unless a year is given): a coffee in a café 25, a month's food for one 2 000, a phone plan 150–250, a gym 300 a month, a streaming service 80–100 a month, an online course 200–400 a month, a week's trip with friends 4 000–6 000, a small wedding 30 000 and a big one 150 000, kindergarten 1 600 a month per child (2020s), a used car 60 000 (2018), a dishwasher 4 500, a robot vacuum 2 500 (2016), a home robot 60 000 (2033, *forecast*). Salaries are in [career.md › Salaries](career.md#salaries), the homes below, the computer's parts in [computer.md](computer.md#examples-by-year-the-shops-typical-choices).

- **Student income** (chapter 1): the stipend by the last session's grades, the parents' monthly help, a student job's pay — see [university.md › Money](university.md#money).
- **Income:** salary (monthly; an offer and the job card show it **before tax**, as job ads say it, with *you get ≈ … after tax* beside it; the account and the Money tab count only the amount **after tax**, by one simple tax curve per country of residence in `constants.js`, see [career.md › Salaries](career.md#salaries)), overtime pay where the job pays it, bonuses after a good review, freelance and side-project income, the partner's salary (shared household money once living together, a setting *Shared / Separate*), interest and dividends, a one-time gift from parents in a hard month.
- **Days off and pay** (session 8; `sim/career.js` › `daysOffQuote`, `daysOff`; constants `VACATION_DAYS`, `WORKDAYS_MONTH`, `SICK_PAY`, `SICK_UNPAID_DAYS`). A day off counts only where the hero would have worked: an employee's work days are Monday to Friday, a day's pay is the month's salary after tax / `WORKDAYS_MONTH` (21.75).
  - **An employee** (a job with a salary: the founder of a funded startup and a part-time job too) has **25 paid vacation days a calendar year** (`S.career.vacation { y, used }`, counted on the hero: a new job in the year does not give new days). A vacation's work days take from them while they last; the days above are **unpaid**. A sick day: the first work day of an illness unpaid, then 80 % (*sick pay*). The pay missed waits in `S.job.cut` and comes off **the next salary** — the 💰 tab's out line *Less pay: unpaid days off and sick days* (`unpaid`), the feed *Salary +N, less M for days off without full pay*.
  - **A freelancer** has neither: a day off or a day in bed bills no hours (the month's `freelance` pay is smaller by itself). The quote: the plan's work hours on those days × the share clients pay (`freelanceGross`) × the rate, after the month's tax.
  - **A student job** pays only the hours worked (`University.jobHourPay`); a full-time student, an unemployed hero: no pay to lose.
  - **Shown everywhere the same number:** a card's choice with days off gets a line in its effects — *Paid: 5 of your 25 days left* (green), *Paid: 3 days, unpaid: 2 — you miss ≈ 4 900*, *Unpaid: you miss ≈ 12 400*, *Sick pay: you miss ≈ 3 040*, *No sick pay: you miss ≈ 9 000* (`Cards.daysOffText`); the feed says it when the days begin (*Paid vacation: 5 days, 20 left this year* / *Days off without pay: ≈ N less* / *Sick days: ≈ N less pay*); the autopilot's *Pick the answer that costs least* counts the pay missed with the money; the 💼 job view shows *Paid vacation: N of 25 days left this year* and *Sick pay: 80 % from the second day* (a freelancer: *none*, *none*).
  - **A freelancer's own insurance and pension:** a fixed line `cover` (*Own insurance and pension*, `FREELANCE_COVER` = 10 % of the month at the day plan before tax, `Career.coverMonth`), kept up to date every month and when the job changes; what a company pays for its people besides the salary. The 💰 tab's fixed costs say so under it; the money previews (the routine, an offer's week) count it with the freelance job, not with the plan.
- **Expenses:** home (rent or mortgage, utilities), food, transport, subscriptions (gym, courses, streaming, the internet line), kids (kindergarten, school, hobbies, clothes), **everyday costs** after the university (clothes, gifts, insurance, the small things: ≈ 2 000 a month for one, more with a partner, and about a third of the salary after tax above ≈ 15 000 — a bigger salary drifts into a bigger life; `LIVING_KR`), and the purchases.
- **Savings:** a *savings account* (safe, small interest), an *index fund* (average 7 %/year with the real dips of 2011, 2018, 2020, 2022 and invented ones after 2026; the game explains "time in the market"), an *emergency fund* goal (*3 months of expenses* is marked on the chart). No speculation, no crypto trading — crypto exists as a news event and a mining choice (see [computer.md › Mining](computer.md#mining-20172018)).
- **The index fund works like the savings** in the 💰 tab: **N into the fund** from the account and **N back to the account**, with the same steps as Move money (`MOVE_MONEY_STEPS`, the two biggest the money allows). Above the buttons a plain-words line says what it is (*small pieces of many big companies; about 7 % a year on average over many years, some years it falls; for money not needed for years*, the term *index fund* marked) and a card shows **Worth now**, **You put in** (`S.money.fundIn`: what went in, less the share of it taken out — a withdrawal takes its part of the put-in, so the gain stays in proportion; an old save starts it at the fund's value), **Grown by / Fallen by** (the difference and its %), **The market this year**, and a chart of **the market month by month** (green up, red down; `S.money.fundLog`: each month's return and what it did to the hero's fund, `FUND_LOG_MAX` kept, the last `FUND_CHART_MONTHS` shown; the market's month is logged with or without money in the fund — it is the world's, the same for every life of a seed). A hint under the buttons: bills take money from the savings first, then from the fund; taking it out after a fall makes the loss real. The sim is as before (`FUND_RETURN`, `FUND_YEARS`, `FUND_MONTH_SD`; the market dip cards of 2020 and 2022).
- **Debt:** only a **mortgage** (for a home) and a small **0 % installment** for a big purchase; no credit cards, no payday loans. If the account would go below zero, the purchase is refused and the cheapest life switches in ("Money is tight": food → cooking, subscriptions paused) until it is positive again; parents help once per chapter.
- **The mortgage in the 💰 tab:** what is left to pay back, the interest a year, the month to the bank, when it is paid off (*in N years (YYYY)*), the bank's letter when payments are missed, and **paying back early** from the account — **Pay 10 000 early**, **Pay 100 000 early**, **Pay 1 000 000 early** (`MORTGAGE_REPAY_STEPS`: the smallest always, a bigger one once the account has it, only the two biggest shown, as Move money); a step at least as big as what is left becomes **Pay off the last N** and closes the mortgage. **One way only**: money paid in does not come back. **The rule:** each month still pays back as much as before (`MORTGAGE_AMORT_YEAR` of the loans taken), so the interest part falls a little and the loan **ends sooner** (`Home.repayQuote(kr)` → the loan left, the new month, the months left; a line under the buttons per step: *100 000 early: N left, M a month, paid off in Y years*). Missed payments, if any, are paid first. A money line of its own (`repay`, "Mortgage paid early").
- **Lifestyle creep:** a new comfort gives Mood for a few months, then becomes the new normal (the daily Mood effect fades to a quarter) — shown in the tooltip ("The new sofa: you got used to it"). Cutting it back later costs Mood for a while. This is the lesson of "saving ↔ spending".
- **Money buys time:** dishwasher (−0.3 h chores), robot vacuum (−0.2 h), a cleaner every two weeks (−0.5 h, monthly cost), delivery food (see above), a home close to work (less commute), a home robot after 2033 (−1 h, expensive), a car (commute faster but Fitness −, money: its own view, [The garage](#the-garage); the 🏠 tab's *Money buys time* links to it).
- **A home rented out** brings the income line *Rent from your tenant* (`rental`, [Home › Renting your home out](#home)); **the cars' upkeep** is one fixed line *Car: upkeep* (`car`), its parts — insurance, fuel or charging, service, parking and tax — under the 💰 tab's fixed costs.

**Net worth** (`Money.worth()`) = the account + savings + the index fund + the market value of every home owned (`Home.homesValue()`: the one lived in and the ones kept) + the cars at their value now (`Garage.worth()`) − the mortgage left − the installments left: buying a flat moves money into the home, it does not make the hero poorer. The financial freedom and the cushion (the Money sector, the dreams) count only the money that can be spent — the account, savings and the fund — never the home.

The 💰 Money tab: the month's line (in, out, saved), a 12-month chart, the net worth over the whole life (with a line saying how much of it is the home minus the loan), the accounts with **Move money** (one tap moves 1 000; 10 000 once the account it comes from has that much, 100 000 likewise; only the two biggest steps show, `MOVE_MONEY_STEPS`), the fixed costs list with what each one gives; with a mortgage its card and *Pay … early* (above), after the savings the index fund with its card, its chart and its own in / out buttons (above). Net worth takes the missed mortgage payments off too.

## Home

| Home | Years open | Cost a month (2010 money, with utilities) | Space for the workplace | Notes |
|---|---|---|---|---|
| Dorm room (shared with Max) | start, while studying | 3 000 | A corner of a small desk | Noise (Max), Friends +, Calm −; the canteen next door |
| Shared flat with friends | 3rd year+ | 3 800 (a room each) | A small desk | More comfort, chores shared |
| Parents' place | any time (a fallback) | 0 | A kitchen table | Calm ±, Mood −, Love − (a partner far away), Friends − |
| Rented room in a flat | 2010+ | 4 500 | A small desk | Flatmates |
| Rented studio | 2011+ | 6 000 | A desk by the window | Alone: Calm +, chores all yours |
| Rented 2-room flat | 2013+ | 8 000 | A real desk in the bedroom | |
| Own flat (mortgage) | 2016+ | about the rent of the same flat: the loan's interest, paying it back, the building's fee | A study if 3 rooms | Price ≈ 1 800 000 for 2 rooms and ≈ 2 600 000 for 3 rooms (2016 money), a down payment of 15 % (≈ 270 000–390 000); Home + in the wheel, renovation choices; open to a single hero as to a couple (see "Buying with a mortgage") |
| Own 4-room flat | 2016+ | the same: the loan, the fee 4 200 | A study with a door | 98 m², the inner city, room for 5 (a kids' room with two beds); ≈ 3 300 000 (2016 money) |
| Own 5-room flat | 2018+ | the same: the loan, the fee 4 900 | A study with a door (and a tiled stove) | 124 m² in an old house in the centre (a shorter commute to a central office), room for 6 (the older child's room, the younger ones' room); ≈ 4 300 000 (2016 money), Mood a little + |
| Terraced house | 2018+ | the loan and the **upkeep 3 400** (2010 money): heating 1 200, repairs 900, the small garden and water 500, the row's association and insurance 800 | A study with a door | 112 m², two floors in a row of houses at the edge of the inner city (the commute of a flat), room for 4 (a kids' room with two beds), a small garden with a balcony over it; ≈ 1 650 000 (2010 money; ≈ 2 900 000 in 2018); Calm +, Kids +, chores +0.1 h a day |
| House with a garden | 2022+ | the loan and the **upkeep 4 500** (2010 money): heating 1 700, repairs 1 300, the garden and water 800, insurance and the road 700 — ≈ 20 000 a month with the mortgage in 2022 | A home office with a door | 140 m² in a suburb, room for 5, a garage (the first car of the 🚗 Garage parks in it); price ≈ 4 500 000 (2022 money), a down payment of 15 %; Kids' Mood +, chores +0.2 h a day, commute + |
| Big house with a big garden | 2026+ | the loan and the **upkeep 7 500** (2010 money): heating 2 800, repairs 2 400, the big garden and water 1 400, insurance and the road 900 | A home office with a door | 215 m² out of town, room for 6: the bedroom, the older child's room with a desk, the younger ones' room, the office, a living room with a fireplace, a dining kitchen, a two-car garage, a big garden with the swing and the grill; ≈ 4 200 000 (2010 money; ≈ 7 600 000 in 2026); Calm +, Kids ++, Mood +, Fitness +, chores +0.4 h a day, the longest commute |
| Abroad (a relocation offer) | 2017+ | as the city | as the home there | Salary +, Friends reset low, Spark ++, a language to learn |

The mortgage's interest follows the history: low through the 2010s, rising in 2022–2023 (the monthly cost of an own home ▲, a card), invented after 2026.

- **The commute** comes from the home's distance to the job: centre, inner city, suburb, out of town; and the means: walk, bike, transit, car. As built (`Home.commuteHours`): an office day's way there and back = the home's side (`HOME_JOB_H` by its district) + the office's side (`JOB_PLACE_H` by the job's district), × the office days' share for a hybrid job, 0 for a remote one, the classes' way by `HOME_CAMPUS_H`; × the means (`COMMUTE_MEANS_X`: walk and transit 1, bike 0.9, **car 0.6**). The routine rounds the day to half hours, so the car's factor is the one that takes a step off a typical way (1 h → 0.5 h, 1.5 h → 1 h, 2 h → 1 h); bought, it is the means at once (`S.home.commute.means = 'car'`, the plan fixed: the 🏠 tab and the 💼 job card show the new commute). A move picks the district's means (walk in the centre, the bike in the inner city, transit further out) unless there is a car; a stolen bike means transit until the next move. The 💼 job card and the offers' comparison count a job's commute a week the same way, from the home now (`Offers.commuteWeek` → `Home.commuteWeek`). Hours on screen keep their half hours (0.5 h is never rounded to 1 h).
- **Space matters:** a 1-room home with a baby gives Focus −− to work from home; a door to a study removes it. A home office is the big upgrade of chapter 4.
- **Renovation and furniture** (sofa, bed, mattress, kitchen) give Home comfort (a slow Mood and Calm effect) and Rest (the mattress).
- **Moving** is a card with the choices of available homes (more in the Home tab), costs a weekend and money, and changes the commute, the neighbours and the window's view.
- **Choosing a home** (the 🏠 tab's *Move* list): every home open now is compared with the one lived in, **▲ better / ▼ worse** with the difference — the cost a month (the rent, or the new loan and the fee; for the home now its fee and its part of the loan, `Home.monthlyNow`), the space in m² and the hero's rooms (a shared home is one room), the commute a workday from there to the job and the classes now by the means the hero would use there (`Home.commuteAt`), comfort with the furniture that comes along (`Home.comfortAt`), the place for work at home (kitchen table → corner → small desk → desk by the window → real desk in the bedroom → study with a door → home office), room for the family, and the home's own daily effects on the meters (its `mods` and noise) as ▲▼ chips.
- **Buying with a mortgage** is open to everyone with an income, alone or as a couple — no partner or wedding is needed (before, the only card that offered to buy came when the family outgrew the home). Its conditions (`Home.quote`): the **down payment** (`DOWN_SHARE`, 15 %), the deed's fee and the van in hand (the account, the savings, the fund, and what the own home would sell for unless kept), and **the bank's check** — money coming in every month (`Home.income`: the job's pay after tax, the partner's share, a student's money) and the homes' month after the move (this home's loan and fee, plus the loans of the homes kept) at most `MORTGAGE_INCOME_SHARE` (half) of it. A home that fails says why (*Not enough for the down payment* / *The bank lends only when money comes in every month (a job)* / *The bank says no: the homes would cost over half of your income a month*), and its button is off. In the 🏠 *Move* list a home to buy shows, besides the comparison, **the price, the down payment (15 %), the loan from the bank, the interest a year, the month to the bank (interest + paid back) and when it is paid off**, then the two conditions with ✓ / ✗ (*Needed now: the down payment, the fees, the move* — the sum; *The bank's check* — the homes' month of the most it allows, or *no income*); a line above the list says how buying works, and before 2016 that flats to buy come on the market then. *Buy and move* asks first with the same numbers. **The card** *A home of your own?* (`buy-home`, at most once a year, `BUY_CARD_COOLDOWN`): on the 1st, renting with a job, not tight and not having to move, when the cheapest home to buy that fits passes both conditions with `BUY_BUFFER_MONTHS` of its costs left — *Look at homes to buy* (the 🏠 tab), *Buy it and move* (that home), *Keep renting for now* (the autopilot's answer). Selling when moving away pays the home's part of the loan from the sale (below).
- **The houses' upkeep:** a house's `fee` is its upkeep a month, in parts (`HOMES.upkeep`: heating, repairs, the garden and the water, the rest), shown under the house in the *Move* list and on a house kept (*Upkeep a month*, the term *upkeep*); a bigger house costs more to heat and to mend and takes more chores (`mods.choresH`). The houses are drawn in `art/houses.js` (the terraced and the big one, by one builder from their rooms) and `art/homes.js` (the house with a garden).
- **Owning more than one home.** `S.home.owned` holds a record per home owned (`{ id, since, paid, loan }`: the price paid and the loan taken for it). Leaving an own home asks **Sell yours and move** (as before: it sells at the year's market price less the agent's `SELL_COST_SHARE`, its part of the loan paid off) or **Keep yours and move** (only when the money is there without the sale). A kept home stays the hero's: its building's fee goes on as a fixed line (`own:<id>`, "Home"), its value counts in net worth, it appears under *Your other homes* with its worth, its bills and its part of the loan, and **Sell for N** (a confirmation: the price, the agent's fee, the loan's part, what comes to the account); in the *Move* list it is *yours* — moving back in costs the van only. The mortgage stays **one loan** for all the homes (a home bought while another is kept adds its loan to it, at today's rate); a sale pays off that home's part, principal × its loan / Σ loans. Never lost: money tight for `HOME_TIGHT_DAYS` with a home kept sells that home first (before the cheaper-home card). Cards and the bot move as before (the own home sold).
- **Renting your home out** (session 8; `Home.letQuote`, `letOut`, `stopLet`, `tenants`, `rentIn`; constants `LET_*`). A home kept can be **rented out** from *Your other homes* (**Rent it out** asks first with the numbers). **The rent:** what the home would cost a new owner a month now — a loan of 85 % of today's price at today's interest, its paying back, the building's fee or the house's upkeep — **× 1.2** (`LET_RENT_X`), to the hundred: a bit above the mortgage, about the rent of a rented flat of its size (the own 2-room flat ≈ 9 700 in 2016 against the rented one's ≈ 9 000; higher when the interest is high). It is set when the tenant moves in and follows the market every January. **The tax and the upkeep** (an empty week now and then, small repairs) take **15 %** (`LET_COST_SHARE`), one simple rate; the rest comes to the account on every 1st as the income line *Rent from your tenant* (`rental`). **A tenant is found in about three weeks** (`LET_FIND_DAYS` 21: *Looking for a tenant: someone moves in about …*, **Stop renting** cancels it); then the home's row shows *Rented out: rental income +N a month*, what the tenant pays and what the tax and the upkeep take, and *Left after its costs* (the rent kept less its fee and its part of the loan: about nothing with a whole new loan, more as the loan is paid back). **Moving back** is closed while the tenant lives there (*Rented out: ask your tenant to leave first*); **Ask the tenant to leave** gives a month's notice (`LET_NOTICE_DAYS` 30), then the *Move* list opens it again. **Selling** a rented home sells it with the tenant, who stays with the new owner (the same price). **The bank's check** counts 70 % of the rent kept as income (`LET_BANK_SHARE`). The feed says when a tenant moves in and out. A gentle card now and then: *Your tenant calls* (`tenant-boiler`: the boiler is old — *Send a plumber today*, the autopilot's, or *Go and fix it yourself*). The bot's Saver keeps the old flat when it moves and rents it out.

## The garage

A view of its own in the 🏠 tab, **🚗 Garage** (`ui/garage.js`, the sim `sim/garage.js`, the cars `data/cars.js`, session 8). Until then a car was one helper that one either had or not; an old save's `car` helper becomes the used small car (bought when the helper was, its fixed line up to date).

- **Simple at first.** On top, the picture (below); then **Your way to work now** — on foot, by bike, by tram and bus or by car, its hours a workday and the tickets a month, a line on what a car would change (*By car the way would take 0.5 h a workday*). Without a car the view offers **one first step**, the used small car, with its price, its upkeep and what it does; the whole choice (**Other cars**) opens once the money for a new small car is there or a car is owned (`Garage.showroom`), and a line says so before.
- **The cars** (`CARS`, prices and upkeep a month in 2010 money, × the price index):

| Car | From | Price | Upkeep a month: insurance + fuel or charging + service + parking and tax | Seats | Value falls a year | Every day |
|---|---|---|---|---|---|---|
| Used small car | 2010 | 45 000 | 400 + 650 + 350 + 200 = **1 600** | 4 | 10 % | — |
| New small car | 2010 | 140 000 | 450 + 550 + 150 + 250 = **1 400** | 4 | 15 % | Calm +, Mood + |
| Family car (an estate: a big boot, a child's seat) | 2010 | 210 000 | 550 + 800 + 250 + 300 = **1 900** | 5 | 15 % | Calm +, Kids + (with kids) |
| Electric car | 2020 | 240 000 | 500 + 200 + 100 + 200 = **1 000** | 5 | 17 % | Calm +, Mood + |
| Premium car | 2010 | 400 000 | 900 + 900 + 500 + 400 = **2 700** | 5 | 18 % | Calm +, Mood ++ |

- **What every car does:** the way to work and to classes × `COMMUTE_MEANS_X.car` (0.6: 1 h → 0.5 h a workday, the plan fixed at once, the 💼 job card and the offers' comparison count it); no more Fitness from walking or cycling to work, and Fitness −0.03 a day for the sitting (`CAR_FITNESS_DAY`); a new car's joy (the general lifestyle creep), and a nicer car's own Mood fades to a quarter after four months (`CREEP_MONTHS`, `CREEP_KEEP`) while its Calm stays. A car with fewer seats than the people at home says *Too small for the family*.
- **Its value falls** by its rate a year from the price paid (never below 10 %, `CAR_VALUE_MIN`); **Sell for N** gets the value now; **Swap for it: N more** sells the first car at its value and buys the other (the difference paid). Every choice is asked first on a card with the numbers. The cars count in net worth at their value.
- **At most two cars** (`CARS_MAX`): the second is for a partner who lives with the hero and works (*A second car for N*; it is theirs: *Sam drives it to work*), Love + and Calm + a little a day (`CAR_SECOND_DAY`: their mornings are easier).
- **The comparison:** a car to swap for is compared with the car now, ▲ better / ▼ worse — the upkeep, the seats, the meters it moves; a first car shows the commute before and after.
- **The picture** (`render/garage.js`, like the desk close-up for the workplace, it changes with what is owned): the street side of the home in the hour's light and the season — a block of flats with the kerb (a carport over the spot once the best car is a family, electric or premium one), the terraced house in its row, the house with a garden and the big house with their garage doors open and the drive; the cars owned parked there (`art/cars.js`: the used car faded with a dent and a spot of rust, the new one bright, the estate with its roof rails, the electric one smooth with its charger on the wall, the premium one dark with chrome under the wall lamps); without a car the hero's way — the bus stop, the bike in its rack, the zebra crossing. The first car also stands in a house's garage in the scene.
- **The bot and the typical life:** a family buys a family car once it has three times its price (a smaller car swapped for it); the Spender buys the nicest car the money allows.

## People

### Friends

Friends is one meter for the circle, plus named friends who send cards: **Max** (from university), a friend from the first job, a neighbour, the partner's friends later. The circle shrinks slowly without time together (the meter decays), grows with time together, invitations answered and team sports. A move abroad or to another city halves it; it rebuilds.

### Partner

- **Meeting** — possible from chapter 1 when the hero has free evenings; through a card from one of: a classmate or a club's member at the university, a friend's party (needs Friends ≥ 40), a hobby club or team sport, a conference, a dating app (a setting in the Life tab: *Looking* / *Not looking*), a colleague (only from another team). The player names the partner and picks a look; the partner has an own job (a random field, their own salary and hours).
- **Stages:** dating → together → moving in (a card, a home choice) → engaged → wedding (a card: small / big, the money and the Friends effect) → kids (a joint decision, "Are we ready?" — its own question for a second and a third child, see "Kids" — shows the time and money it will take). Each stage needs Love above a threshold for some months; a student relationship that has not moved in may end kindly at graduation; nothing goes back past *together* except *a pause* before moving in ("We want different things" — the relationship ends kindly and the hero may meet someone again). After moving in there is no breakup: a low Love brings *A rough patch* cards (*Talk*, *A weekend away*, *Couples' counselling*), and Love always recovers with time together.
- **The partner's life:** their promotion, their own overtime, a relocation offer for them (the hero's choice), their wish for a holiday, their help when the hero is ill. Their work hours reduce the family hours available together.

### Kids

- **Up to three**, each a joint decision; the player names them.
- **The question, by the kids there are** (`data/events.js`, living together or married, Love ≥ 55, an evening, at most once a year each, never while a baby is on the way, the next one only once the youngest is a year old — `$expecting`, `$youngestAge`): no kids — **Are we ready?** (`ready-for-child`: the first child; *Yes, we are ready* / *In a year or two*); one kid — **A brother or a sister?** (`ready-for-second`: the partner watches the first child play and asks about a little brother or sister for them by name; two kids cost more free time and money: Calm a bit more ▼, the first child's bond ▲; *Yes, a second one* / *In a year or two*); two kids — **A third one?** (`ready-for-third`: both kids by name chase each other round the sofa; a big family; Calm ▼ more again; *Yes, a big family* / *Two is just right for now*). The picture of all three is the living room of an evening (`family`, `render/vignettes-home.js`): the hero and the partner on the sofa and **the kids there are at their real ages** on the rug (a baby on the play mat, a toddler at play, a schoolkid, a teen with the phone) — no child when there is none. The autopilot's *Say yes to a child* / *Not ready for children* answer all three.
- **Ages and needs:** baby (0–1: Rest −−, chores ++, a parental leave choice of 0–12 months: salary lower, Love and Kids ++, career pause), toddler (1–3: kindergarten costs, colds), school (7–15: homework help, school plays, hobbies that cost), teen (16–18: their own views; "teach me to code?"), adult (they leave home; visits).
- **The bond** grows with family hours and their events answered; a low bond is never punished, it shows as the kid's mood in the picture and their lines.
- **Bookend:** from 2035, when the oldest is 12 or older, the child asks to build their first PC together — the assembly mini-game with the hero as the teacher (the player explains each part with the Codex's cards as quiz answers). Without kids the same card comes from a niece or nephew, a neighbour's kid or a mentee.

### Parents

Send a monthly help in the student years ([university.md › Money](university.md#money)) and visit at the graduation; after it help once per chapter in a money-tight month; from chapter 6 they need help sometimes (a weekend, money, a hospital visit card). Never die in the game; they age in the photos.

### Pet

**Byte the cat** (or a dog) from a card or the Life tab: Mood +, Calm +, chores +0.2 h, a vet's cost; cards of its own (walking over the keyboard in a call, sleeping on the warm PC, knocking a glass onto the desk).

## Events

Event cards come from `data/events.js`: a title, a small drawing, a few lines, two or three choices, **each choice with its effects shown** (known numbers as ▲▼ on the meters and money; uncertain outcomes as "?" with the chance in words — *likely*, *maybe*, *a long shot*). A card that pauses waits; a card that does not (small ones) waits in the feed for a few game days and then the autopilot or *ignore* answers it.

### Kinds

| Kind | Examples | Comes from |
|---|---|---|
| **History** | the smartphone boom, the pandemic, ChatGPT | The year's list in [timeline.md](timeline.md) |
| **Market** | demand for a skill rises or falls, a hiring freeze, layoffs at the hero's company | [career.md › The market](career.md#the-market) |
| **Invitations** | an old friend's birthday, a wedding, a conference, a hackathon, a meetup, a trip with friends, a family dinner | Weighted by Friends, the year, the job |
| **Opportunities** | a freelance gig, a mentor offer, a talk at a meetup, an open-source project noticed, a recruiter's call, a friend's startup | Reputation, skills, Spark |
| **Mishaps** | coffee on the keyboard, the hard disk dies, a power cut in a deploy, a phishing e-mail, a stolen bike, a landlord who sells, a broken washing machine | Random, weighted by the state (no backup → the disk card teaches backups; no UPS → the power cut) |
| **Health** | the cold, the back, the check-up, burnout | Above |
| **Family** | the first word, the school play, the partner's promotion, parents' anniversary | The people's state |

### Examples with their outcomes

- **Max's birthday (Saturday evening).** *Go* — Friends ++, Mood +, money −, Rest − on Sunday; *maybe* he mentions a job at his company (an offer card later). *Send a gift* — money −, Friends +. *Skip* — nothing now, Friends − a little.
- **A conference in another city (2 days, Thursday–Friday).** *Go on the job's budget* (if the job has one) — Spark +++, a skill's XP, Reputation +; *likely* two new contacts (offers more likely for a year), *maybe* a partner met there. *Go on your own money* — the same, money −−. *Watch the videos later* — Spark + only.
- **A hackathon weekend.** *Join* — Rest −−, Spark +++, portfolio +, *a long shot* of a prize and a startup idea. *Pass*.
- **Coffee on the keyboard** (only with a keyboard on the desk). *Buy a new keyboard* — the wet one goes to the bin and the shop opens with keyboards. *Dry it for a day* — *maybe* it never comes back (to the bin). *Use the laptop's own keys* (only on a laptop) — the keyboard goes to the bin, Back & Eyes −.
- **The hard disk clicks** — offered when a drive of the computer in use really breaks ([computer.md › reliability](computer.md#what-the-computer-does-in-the-game)), never at random. If a backup exists — *Restore* (*Backed up before the disk died* achievement). If not — *Pay to rescue the files* (money −−) or *Let the files go*; either way the dead drive waits for a new one (the shop opens with the drives; the new one takes its place, the old one goes to the bin) and the Codex card *Backups: the 3-2-1 rule* opens.
- **Things the hero has.** A card that breaks, loses or sells a thing changes it for real: a stolen bike not bought again means the bus from now on (fx `commute`), a laptop left on a train and not found is gone (fx `loses`), the sofa or the cat's bed a card sells is then at home (fx `gets`). A card never offers to buy what the hero has (conditions `$owns` / `$ownsNone`): the noisy neighbour's *Buy noise-cancelling headphones* becomes *Put on your noise-cancelling headphones* when they are owned.
- **A phishing e-mail ("Your account is locked").** *Check the sender and report it* — Reputation + at work, the Codex's *Security* card; *Click* — a day of resetting passwords, Calm −; Security skill shows the right answer as likely.

### Never lost

The rules that make sliding down possible and losing impossible:

- No meter ends the game. At < 20 a meter brings help: a card with a cheap way back (a friend calls, a doctor's advice, the partner suggests a weekend, the parents invite).
- Nobody is expelled from the university: a failed exam has retakes, the worst is a repeated year (on Hard); dropping out is the player's own choice and the diploma can be finished later.
- Losing a job is a card with severance (two months' salary), the job search opened automatically, offers more frequent for a while, and unemployment money (half of the last net salary for six months).
- Money never goes below zero (see "Money"); a mortgage that cannot be paid is moved to a cheaper home by a card (*sell and rent*). **The worst case — the bank's letters and its sale.** The steps, in order: money tight → the cheapest life; the savings, then the fund, then the parents' help once a chapter pay the bills; tight for `HOME_TIGHT_DAYS` → a home kept is sold first, then the *cheaper home* card. Only a mortgage payment the money still cannot cover is **missed** (`Home.missed`, from the 1st's bills): the bank counts `BANK_GRACE_MONTHS` (3) — *A letter from the bank* at once (*N months left*, the sum missing; *Look at your money* / *Sell it yourself and rent*), again the next month, then *The bank's last letter* (the fine named; *Sell it yourself and rent* is the autopilot's answer); the 🏠 and 💰 tabs show the letter as a note. The account pays the missed sum back by itself every day above `TIGHT_OFF_KR` (and the savings and the fund on the 1st), which ends the count; selling a home pays it too. If it is still missing a month after the last letter, **the bank sells the home lived in** for `FORCED_SALE_SHARE` (10 %) less than its market price besides the agent's fee — the fine — takes its part of the loan and the missed payments from the sale and gives the rest to the hero, who moves to the cheapest rented home that fits the family (the parents' for one person when nothing is in reach), the van paid even without the money; the card *The bank sold your home* says the price, the fine, the loan paid and what came to the account. **Never lost:** the fine is never bigger than what the sale leaves after the loan, and a loan bigger than the sale's money is let go by the bank — no debt is left, nothing is paid out of the hero's pocket, and the life goes on renting. Selling it yourself before costs no fine.
- Skills rust but never go below half of their best level ("you remember how").
- Every chapter goal missed is shown as "not this time", with what would have helped.
