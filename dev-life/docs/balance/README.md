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

## Open for the next pass

- Workaholic's net worth (≈ 70 M nominal, ≈ 37 M in 2010 money) comes much from freelance gigs on weekends and the fund;
  a gig's rate (`GIG.rate`) may be generous.
- Do nothing spends almost nothing (a shared flat at 50) and has "Money is tight" ≈ 950 days in a life — the student
  years and the first months of jobs; worth a look at what makes it tight with millions saved (cash on the account
  only, no rule moves money).
- Homebody's lowest career over Do nothing is a few hundred kronor on two seeds; a Do nothing that never asks for
  more stays senior too.
- Back & Eyes is the lowest meter of most policies (16) — the chair and the breaks are rarely bought by the bots.
