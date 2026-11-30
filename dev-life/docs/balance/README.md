# Dev Life — the balance: what was tuned and why

The starting point of the next balance pass. [report.md](report.md) and the `*.svg` charts here are **generated** by
`node dev-life/tools/balance-report.js` (every policy of `tools/life-bot.js` for the whole story on seeds 1–3 on
Medium, Balanced and Do nothing on Easy and Hard too; ≈ 1 minute) and rewritten by each run; this file is written by
hand. The promises are those of [SPEC.md › Testing](../../SPEC.md#testing); `tools/life-bot.js --years 32` checks them on
one seed, the report on every seed.

## How to work

1. Run the report (`--seeds 1-5` for a closer look), read the failing promise and the policy's chapter table.
2. Find the mechanism with a probe in the life's context (`life()` of `tools/life-bot.js` takes a `watch` code;
   `tools/card-stats.js` for the cards). A number that runs away is a sim bug before it is a balance question.
3. Change one number (or a rule, commented `BALANCE (session N · A)` in `sim/`), rerun, write the decision below.

## Session 6 (track A): the decisions

| What | Before → after | Why |
|---|---|---|
| An own app's users (`SIDE_APP.cap`, `sim/career.js`) | grew 2–12 % a month for ever → level off at `cap` 4 000 × the app's quality | **A bug:** Balanced's app compounded to ≈ 2 M a month by 2030 and a net worth of ≈ 1e16 at 50 (seed 3: 1.5e16). Now ≈ 8 000 a month (2010 money) at quality 1; `PATH_FOUNDER_USERS` 20 000 → 5 000 to stay reachable. The bot fails a life above `NET_WORTH_CAP` (100 M) |
| The fund's monthly wobble (`sim/money.js`) | drawn from the life's own random stream → one stream by the seed and the month | Two lives of one seed saw different markets, so the fund's luck decided "the highest net worth" (Saver beat Workaholic on seed 2). The market is the world's, not the life's |
| Everyday costs (`LIVING_KR`, a fixed line `living`) | none → 2 000 a month (2010 money, × 1.5 with a partner) + 35 % of the salary after tax above 15 000 | A developer spent 10–40 000 of 50–200 000 a month: every life saved 70–90 %, ended with 15–50 M and the Money sector at 10 from 25 on. Now 35–50 % is saved; a bigger salary drifts into a bigger life. **Needs a text:** the 💰 tab shows the line as "Other" until `ui/tabs/money.js` LINE_KEYS gets `living: 'Everyday costs'` (+ RU, SV) |
| The Money sector (`WHEEL_MONEY_*`, `sim/goals.js`) | 10 × (1 − e^(−cushion ÷ 9)) → 5 × (1 − e^(−cushion ÷ 6)) + 5 × min(1, freedom ÷ 2) | The cushion alone saturates in a year. Half of the sector is the cushion, half the financial freedom (savings × 4 % ÷ a year's spending, `FREEDOM_RATE`); 10 needs the savings to pay for the life twice over. At 50: Spender ≈ 6.5, Do nothing ≈ 7, Learner and Homebody ≈ 8, Balanced and Saver ≈ 10, Workaholic 10 |
| Salaries after 2026 (`SALARY_FORECAST_REAL`) | inflation + 1 % → inflation alone (2 %/yr on Medium) | CTO 110 000 in 2026 → ≈ 151 000 in 2042 (≈ 181 000 at the band's top, × 1.2), not 214 000. The spec's table rises ≈ 2–4 % a year to 2026; the invented future stays plain |
| The band's floor (`SALARY_BAND_FLOOR`, `sim/career.js` review) | none → a review keeps the salary at ≥ 0.85 × its title's base | "Student job, no study" on seed 2 sat at 42 300 as a middle from 2020 to 2042 (× 0.69 of its band): 'improve' reviews give no raise. A yearly pay round keeps a weak performer in the band |
| Burnout (`BURNOUT_OVERTIME`, `BURNOUT_LESSON_*`) | 0.6 a day per overtime hour, lesson 1 year × 0.5 → 0.52, lesson 2 years × 0.3 | Workaholic (3 h overtime every weekday for 28 years) burned out 12–13 times; now 1–3. **A knife's edge:** the weekday rise (3 × 0.52 − 1) against the weekend's fall makes 0.5 give none and 0.55 six — measure over 5 seeds before moving it |
| The Crunch preset | weekday friends 0.5, weekend study 2 / side 0 / friends 1 → weekday friends 0, weekend study 1.5 / side 2 / friends 0.5 | Workaholic had more friends' hours (≈ 525 a year) than Learner or Homebody: weekends were free. Crunch now costs people: Workaholic has the lowest Friends + Love & Family clearly (≈ 5.4 vs ≥ 8) |
| The bot's Homebody (`tools/life-bot.js`) | the life block's policy replaced the career block's (Object.assign) → both merged | Its "no to a lead promotion" was lost, so Homebody reached CTO. Now: the Family first preset after the university (the sport kept), says no to lead and above, and moves to a calmer (or remote) job of the same title — Homebody ends senior, with the best Mood + Calm |
| The bot's Workaholic | no investing, opensource side project → freelance on the crunch weekends, the money above 3 months of costs into the fund (its dream *Financial freedom*) | A money-maximiser invests; with Balanced's fund (and its app) it was not the richest |
| The bot's Learner | single for life → says yes to love | A learner has evenings for a partner; it was the loneliest policy, not Workaholic |
| `DAY_SECONDS` | [0, 2, 1, 0.4] — unchanged | Measured: a year at ▶ 12.2 min on the clock; ≈ 18 decisions a year; the story ≈ 7.1 h at mixed speeds (5–8 h promised); 20–40 min ≈ 1.5–3 years. Chapters 6–7 are 90–100 min without ⏭ (the spec's 40–80): their calm years are what ⏭ is for |

## The promise table (seeds 1–3, Medium, after session 6)

| Promise | Margin |
|---|---|
| Balanced the highest Life Balance | ≈ 66 vs Spender ≈ 58–60 |
| Workaholic the highest net worth at 50 | ≈ 65–76 M vs Balanced ≈ 33–42 M |
| Workaholic the lowest Friends + Love & Family | ≈ 5.4 vs ≥ 8.0 |
| Learner the highest skills | 119 vs ≈ 65 |
| Homebody the best Mood + Calm | ≈ 160 vs ≤ 151 |
| Homebody the lowest career | senior ≈ 107 500 vs Do nothing senior ≈ 108 100 (thin: Do nothing is a senior too on 2 seeds) |
| Salaries in their band | 0 months outside 0.75–1.25 |
| Workaholic burnouts 1–5 | 2, 3, 2 |
| The Money sector spread | 6.0–10, 6.8–10, 6.6–10 |
| Do nothing alive and well | a job 100 %, no meter at 0, the lowest meter 16 (Back & Eyes) |
| Easy › Medium › Hard (Life Balance) | Balanced ≈ 72 › 66 › 58, Do nothing ≈ 48 › 43 › 41 |

## After session 7: the pandemic and net worth

| What | Before → after | Why |
|---|---|---|
| The pandemic (`PANDEMIC_HOME`, `sim/career.js` › lockdown) | an office job kept commuting through 2020–2022 → office and hybrid jobs go remote from HISTORY `pandemic` to `hybrid`, then hybrid by the company kind's chance or remote for good | spec/timeline.md › chapter 4. With a baby and no study door the remote days cost Focus (`HOME_BABY_FOCUS`), so a family's career in the lockdown is a little slower |
| The home desk (`DESK_HOME_WORK_X` 0.5) | the desk's daily Back & Eyes the same for every job → × (1 + 0.5 × the share of work days at home) | The home office matters when work is there. Measured: no promise moved (Saver's skills on seed 3 were 49 with the factor at 0 too) |
| Net worth (`Money.worth`) | cash + savings + fund − the mortgage → + the own home's market value | A bought flat showed ≈ −900 000. The richest at 50 is still Workaholic (seed 3: 51.3 M vs Balanced's 49.3 M with its house — the thinnest margin now). The cushion and the financial freedom keep counting only cash + savings + fund |
| The bot's Saver | its weekend study stayed on Fundamentals at 10 (lost hours) → moves to its job's stack, else Backend / Databases / DevOps | Seed 3 tied Homebody at 51 skills before; the pandemic's different path left Saver at 49, below Homebody. Now Saver ≈ 59, Homebody ≈ 49 |

## Session 8: paid days off and a fair freelance

The player's note: freelance paid more than a job and had no commute, with nothing against it. Measured with
`tools/freelance-check.js` (the Balanced life of seeds 1–3; one stays employed, the other goes freelance in September
2018 and stays; the work money after tax a year — salary, bonus, paid overtime, freelance pay — less the pay cut for
unpaid days and sick days and the own insurance and pension):

| What | Before → after | Why |
|---|---|---|
| Paid vacation (`VACATION_DAYS` 25 a calendar year) | every day off paid in full → an employee's work days off come out of 25 paid days; above them a day's pay (`net(salary) / WORKDAYS_MONTH`) comes off the next salary | A Swedish-like year. The bot's lives take 0–4 days off a year (a cabin), so for an employee nothing changes but the words on the cards; a freelancer's days off already billed no hours — now every card says so with the money |
| Sick pay (`SICK_UNPAID_DAYS` 1, `SICK_PAY` 0.8) | a sick day paid in full → the first work day unpaid, then 80 % | An employee loses ≈ 1 % of the year's pay to colds (Balanced ≈ 6 sick days a year); a freelancer all of those days |
| Own insurance and pension (`FREELANCE_COVER` 0.1) | none → a fixed line `cover`, 10 % of the freelance month before tax | What a company pays besides the salary (the occupational pension, the insurances); ≈ 16 % of the freelancer's money after tax |
| The freelance rate | set once when going freelance, never again (a bug: the money fell behind inflation and the market, × 0.6 of a job by 2025) → each January the year's rate for the best skill, never less than before | New clients pay this year's price. *More skill, a higher rate* (the job view) is true now |
| The reputation's part of the billed share (`FREELANCE_REP_X` 0.85–1.25) | 0.9–1.1 → 0.85–1.25 | With the costs above a strong name (reputation 80–100, reached in 2–4 years) must still pay a little more an hour than a job; a new freelancer earns less than before |

The result (8 years from September 2018, the freelancer at its 6 h a day, the employee at 8 h and a commute):

| Seed | Before: the freelancer × the employee (first 3 years · 8 years · an hour) | After |
|---|---|---|
| 1 | × 1.03–1.08 · × 0.81 · × 1.05 | × 0.85–0.99 · × 0.84 · × 1.09 |
| 2 | × 1.03–1.09 · × 0.81 · × 1.04 | × 0.90–1.0 · × 0.83 · × 1.07 |
| 3 (the employee a middle at first) | × 1.23–1.30 · × 0.89 · × 1.15 | × 1.13–1.22 · × 0.93 · × 1.20 |

At the same 8 hours a day (`--hours 8`) the freelancer earns × 1.02, 1.02, 1.17 of the employee. So freelance is no
free win: at its default hours it pays less a month than a job (it buys two free hours a day and no commute), an hour
a little more once the name is strong, and it carries the risks (an uneven month, `FREELANCE_BILLED` 45–85 %, no paid
days off, no sick pay, no reviews). The check fails when the freelancer earns more than × 1.15 of the employee at its
default hours, or less than × 0.9 of the employee's money an hour. The bot's Homebody now also says no to an offer of a
lead title or above while it has no job (it already said no to such a promotion): after this change's chaos seed 1 laid
it off in 2024 and the autopilot took the best offer, a lead's.

## Open for the next pass

- Workaholic's net worth (≈ 70 M nominal, ≈ 37 M in 2010 money) comes much from freelance gigs on weekends and the fund;
  a gig's rate (`GIG.rate`) may be generous.
- Do nothing spends almost nothing (a shared flat at 50) and has "Money is tight" ≈ 950 days in a life — the student
  years and the first months of jobs; worth a look at what makes it tight with millions saved (cash on the account
  only, no rule moves money).
- Homebody's lowest career over Do nothing is a few hundred kronor on two seeds; a Do nothing that never asks for
  more stays senior too.
- Back & Eyes is the lowest meter of most policies (16) — the chair and the breaks are rarely bought by the bots.
