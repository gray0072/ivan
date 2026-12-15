# Sky Hub — playtest round 4 (2026-12-11)

Part of [SPEC.md](../SPEC.md): read its core first. What was changed in round 4 and its second iteration, and why. The rules themselves are in the area files; this is the history of the decisions. Keep this file in sync with the code, like `SPEC.md`.

## Playtest round 4 (2026-12-11)

What was changed and why (details are in the sections above; the numbers are in `constants.js`). Five tracks.

**C · The first minutes (a beginner must not lose the game for no reason)**

- The clock stops while a tool is in the hand and the airport does not run yet (`Month.held`; released by the speed button, 1–4, Space; ⏸ in the HUD): a month of building costs 3–4 M of upkeep, and a beginner needs half a minute per action. A speed above 1× is reset to 1× when a task appears in the tray (`SPEED_ON_TASK`).
- On Hard the starting money is a little short for the smallest airport: `startLoan` computes the loan that is needed (10–20 M), and the Hard card and "How to play" name it; a refusal for lack of money names the shortfall and the bank's offer; the first such shortfall in a game is a hint with a button to Finance.
- Confirmation of costly actions ("Build for X?", ✔ / ✖, Enter / Esc): dragging, buying or demolishing that costs more than `CONFIRM_SHARE` of the money, or leaves less than the reserve; the bulldozer works by rectangle, with a hint "what and how much comes back".
- **Move is free** (`MOVE_SHARE` 0): the first runway is placed "by eye" through the middle of the site and cost 15 % for a mistake; now a mistake is fixed for free (only new fill is paid for), and the runway keeps its surface age (a free move must not be a free repair); a runway and a terminal cannot be moved while aircraft are near (`MOVE_BUSY_STATES`), but can always be moved at night ("Move tonight").
- The runway ghost explains the price of the place: the noise zone, houses, "turned: about M" / "a turned runway needs more land", Neighbours points, the edge of the site and the wind; "How to play" and the hints have five lines of land rules; a terminal that will not earn is orange, with the reason; one's own land is lighter, the camera covers the whole site; the "Hard" badge of a site → "Tricky map" (it was confused with the difficulty), for countries — "Good for a first game" / "A tougher start".
- The first-flight ask names what is built, what is missing and what is built but does not work; the night report and the dismissal screen say why the airport did not open.

**A · Runways, wind, market**

- Flights go only to runways whose taxiway reaches a stand (`Runways.serves`): a runway "to nowhere" added no flights but counted as capacity. The bottleneck line also sees the played day (`Market.queue()`: the queue at the threshold, the average delay, aircraft waiting on the taxiway). The rank estimate under growth ("…if the growth continues"): "not growing" only on a stop or a fall.
- The crosswind is counted honestly: gale hours go into the figure (`tools/wind-check.js` checks it against played days), the warning is not hidden when both axes are bad, and it says what a second runway on another axis gives and what a parallel one gives (it does not help); the wind rose, the red alert, the banner in advance and a cross on a closed runway in the game. Losses from the sky (ash, crosswind, gale) hit the mood and "Passengers" at `LOST_SKY_K` 0.3: this is not the airport's fault.
- Hills under the approach — with numbers and "Movements an hour" on the runway card; "Buy N tiles and lengthen" — one button instead of a hunt for land; asks and airlines that need a runway that does not fit on this map (valley, island) are dropped, not left hanging for ever (`Runways.canReach`, `Asks.feasible`).
- The capital of Iceland (`early2`): a second runway from rank 3 (the wind closes one runway on a quarter of the days; the bot showed no measurable gain). `RECLAIM_RANK` = 3 in the code — SPEC and README said "rank 4".

**B · Money**

- Payback (`Invest`) counts flights only from airlines that will really come, and only if the resource is named a bottleneck (a stand that is not crowded brings nothing); averages over 12 months instead of the last month (the estimate jumped from 0.7 to 114 months in neighbouring months); "if an airline comes" when the payback is faster than 6 months; "Expand" counts the added wages; the airline's offer shows "≈ X a month now, Y in season".
- Loan: the limit is at most `loanYears` years of annual profit (8 / 6 / 4.5) and 20 % of the value of what is built at ranks ≤ 3 — "a loan to the limit" grew to 4 bn at 13 M passengers; Finance says how many years of profit the loan will become and why the limit fell; warnings before rank 4 (the rate) and rank 3 (the PSO grant).
- Bankruptcy without cheating: a small deficit and the month that closes the season do not count; the first red month is forgiven while the bank still lends; at a zero limit there is no grace, and the letter says so; the letter says how much is missing and when the plus comes; "You could sell" — the cheapest sufficient item first; the checkpoint is "healthy" only if the debt is 0 and there is money for a month (a dawn with 0.3 M and a loan "to the limit" dismissed again); the warning "money runs out in …" with a "Take a loan" button.
- High charges are now felt: `CHARGE_MOOD.high` −11 (was −4); every charges row has "mood N". Finance: "Result of running the airport" and a second line of the graph; the "This month" column before the day is played — last month as an estimate.

**D · What the game tells the player**

- Why airlines do not come and do not grow — directly (`Airlines.holdBack`: the duty officer's share, limits 5 % / 3 %; the rule did not change); "Who comes if…" is grouped by kind, long-haul flights are no longer in 24th place; "Not served a day" by segment and a "👥 N" mark on the terminal buttons; "short of" is grouped by terminal.
- Asks of any rank except the first are postponed after 12 months without movement (`ASK_STALE_RANK` 4 → 1: the ask about snow ploughs took a place for three years); asks about a meter show "now X of Y".
- The meter popup explains what the meter gives, why it fell and how to raise it; the night report — a letter from the neighbours with a breakdown and actions, "court" on the runway buttons, one line about the airlines instead of ten; the rank thresholds and the newspapers go by site, not a fixed 30 M; the big programmes are announced at rank 5, with numbers and payback; in the Ops centre — "tasks a day by hand" and an explanation of "Efficiency".

**E · Airlines**

- 47 → 95 airlines (89 real and 6 invented; round 5 removed the invented ones — 89 remain; by kind now: national 6, regional 14, network 16, lcc 14, charter 10, longhaul 16, cargo 7, business 6): more variety of offers in each country and for each kind. The kind shares (`AIRLINE_KINDS[k].share`) are recomputed so that a kind's weight does not grow with the number of companies; a company has its own `share`; a flight number does not repeat within a day for legs of one prefix. The number of shop and café brands is in `data/brands.js`.

**F · Shop brands**

- 30 → 64 chains (`data/brands.js`): first the local ones of each country, then real international ones (KFC, Subway, Domino's, Segafredo Zanetti, Swarovski, Pandora, Lindt); no invented ones were needed. The new chains pay `spend` a fifth less than their analogues (×0.8), so that full places in large terminals add a little to revenue, not a lot. Still, a large terminal fills up more fully (20–25 places of 30 instead of 9–12): the rent of large terminals roughly doubled, shop-spend rose about 20 %; the levers are `BRAND_SAME_KIND` and the `spend` of the new chains. The chain choice list on the terminal card is no longer cut to 10 rows. A new tool `tools/brands-check.js` (the fields, sign contrast ≥ 2.2, uniqueness of names, minimums by kind and country and place size).

**Discrepancies fixed in this revision:** `RECLAIM_RANK` 3 (was 4); `rankK` of Iceland 0.6 and Greece 0.82 (were 0.72 and 0.88).

### Second iteration of round 4 (2026-12-11)

A second pass over the same three areas plus the airlines and brands screen. The rules are in the sections above (marked "second iteration"); here is what was changed and why, and what was decided or left. The numbers are in `constants.js`.

**G · Money**

- **Payback now counts what can be checked.** The first pass promised a small terminal +23 M a month where the branches of the same game measured −2 … +2. Now: "the terminal is short" — by a window of 12 nights (`Invest.shortYear`, `game.stats.shortHist`, `INVEST_SHORT_MONTHS` 3 of 12 nights, `INVEST_SHORT_HISTORY` 6); the flights of a new building are the airlines that will come because of it, plus `INVEST_BLOCKED` (0.35) × the flights of the stuck ones and the shops of its own kind (`INVEST_SHOPS_SHARE`); the profit is at most `INVEST_EARN_SHARE` (40 %) of the airport's earnings (`Loans.earnings()`, floor `INVEST_EARN_FLOOR` 15 M × price); "first year {money} a month" (`INVEST_RAMP` 0.5); double traffic with the same ceilings, "Not short now"; energy in the price of a terminal and of "Expand". The offer card: when `full` — `INVEST_FULL_SHARE` (0.3) of the flights, otherwise growth `INVEST_GROWTH` (1.4); the fee is split into landing (by mass) and passenger (by seats). A new tool `tools/payback-check.js`.
- **Grants are not earnings.** `Finance.ops(e, withPso)` without `grant` and `pso`: the loan limit and the "Result of running the airport" line (with the graph) no longer count the owner's one-off grants and the state grant; `Debt.outlook` counts `pso` backwards while it is paid. A grace month only if the room in the loan is at least `DEBT_GRACE_ROOM` (0.5) × the hole. "You could sell": terminals have `loses` (flights a day), such sales go after the sales without losses, with a red caption "loses N flights a day".
- **A rate at the limit** (`Loans.zoneK`, `LOAN_ZONE_FROM` 0.6, `LOAN_ZONE_K` 0.5): from rank 4 a loan above 60 % of the bank's limit pays more, up to ×1.5 right at the limit. The reason: a loan always taken to the limit and never repaid reached rank 6 earlier than a careful one (es.coast Hard: 67 and 67 months without the surcharge, 69 and 69 with 0.5, 70 and 67 with 0.8 — but 0.8 cost the careful bot of gr.island Hard 15 months). The Hard card and "How to play" say that the first loan is only a start ("Later you will borrow much more … up to {y} years of it"; the bot borrows 190–200 M by rank 3).

**H · Time and the beginner**

- **The clock and its reason.** The clock stops while a tool is in the hand; a speed releases it only until the tool or the ghost changes (`Month.hand` / `Month.toolPicked`; `run.holdOff` is reset when a tool is picked). Only the pace chip says the reason (`PACE_WHY.start|hold|holdTouch`; on a phone without Space — "tap a speed"); the banners "The clock waits…" and the bottom bar `#startHold` are removed; while the clock waits, the speed in the HUD is not highlighted; `Pace.mode()` knows the airport's night with flights (`'night'`).
- **The refusal and the hint.** `cantBuild { tool, reason, detail, short }`: `reason` is plain text, `detail` is with ": N tiles"; the banner shows `detail`, the "strip" hint compares `reason` (before, with the tile count it did not fire). "terminal: no road (draw one to the highway)".
- **Move of a new object under construction is free**, keeping the nights that remain; the block stays only for a growing terminal and a runway being lengthened (`growing(b)`).
- **Confirmations** (`confirmKind`, `CONFIRM_SHARE`, `CONFIRM_KEEP` 10 M): single costly buildings on desktop, a partial build "Build N of M tiles for X?".
- **Hints.** "rules" — `HINT_RULES_MS` 10 s, hidden at the next action, two lines on a phone; on a phone one text block (ghost hint > banner > hint); "Missing: …" wraps in the ask's pill; `LOAN_LATER` in "How to play" and the "poor" hint.

**I · Runways, wind, ranks**

- `Runways.reach(len)` → `'have'` / `'lengthen'` / `'new'` / `'move'` / null (`canReach` = `reach !== null`, cached by month, number of buildings and runways), `Runways.roomForAnother()`, `label`, `idle`; `runwayRoomFor` in `sim/placement.js`. Asks for 2 500 / 3 300 m are dropped only if neither lengthening, nor a second runway, nor a move is possible. `Runways.serves` is false if stands are built but none is connected.
- The second runway ghost has three texts (parallel, another axis, both axes already there); in the valley the axis text is empty, the night report explains wind losses as a property of the place; the Lengthen button shows the noise and the neighbours and asks for confirmation; a move warns (`moveWarnings`); the bottleneck `noTaxi`; `Ranks.growth` by `paxYearLog` (`RANK_ETA_WINDOW` 6, `RANK_ETA_YEAR_MIN` 1.005, `RANK_ETA_GROWTH_MAX` 1.08); the hold-up by terminal names the price, the money and the bank's offer; the hold-up by runway depends on `roomForAnother`; "Offers come about every N months…" in "Can come now". The tools `tools/flights-check.js` (59 checks) and `tools/wind-check.js` are extended.
- **Wind: the experiment was not accepted.** On `is.island` the wind takes 20–27 % of flights a year, on `no.capital` the losses by year reach 27 %. We tried raising `HOLD_MAX` to 90 and `DEP_WAIT_MAX` to 120 minutes (now 30 and 60) so that flights would wait out the wind: the losses moved to the reason "runway" (no time on the runway), and the ranks got worse; the values stayed as they were.

**J · Airlines and brands on screen**

- The liveries of 95 (now 89) companies are distinguishable (`tools/livery-check.js`: pairs of almost identical 0, white tails 8 at `MAX_WHITE_TAILS` 8; five new emblems `sun`, `star`, `wave`, `chevron`, `peak`); the kinds have a `tag` field, `Airlines.label(id)` ("Finnair · National") for "sisters" with one name; "Can come now" by kind (`WHO_NOW_ORDER`, `WHO_NOW_NAMES` 6), the pairs `sas` / `sasLong` are merged; the Airlines screen with filter chips by kind (`AL_FILTER_MIN` 6), logos on `canvas`; "{n} late flight today|…" with plural forms.
- The brand choice in the terminal card: "rent X · spend ×Y", labels "for business" and the like, kind chips; the place "shop" is renamed "unit"; the brand signs are recoloured (0 similar pairs in a country), a `short` field for long names (`BRAND_SHORT_MAX` 11); `tools/brands-check.js` checks `short` and similarity.

**Known and left**

- Shops give 36–55 % of revenue (doubling the brands gave ≈ +21 % shop-spend at a large international terminal): the owner's decision later.
- `tools/people-check.js` on `se.capital`, seed 1, after the doubling of airlines at the threshold: teams 3.0 tasks a minute at a limit of 2.65, a peak of 8 at an allowed < 8; on seeds 2–3 it failed even before the doubling — the check is noisy.
- `gr.island`, Hard, a sensible bot: rank 6 at month 89–105 (1.4–1.6 × Medium).
- Balance report: "Each terminal kind is best somewhere" does not pass — the domestic terminal is best nowhere: the Norway valley stopped being such a place when grants and the state subsidy stopped counting in the bank's limit (`Finance.ops`), and the "international only" bot builds two domestic ones before an international one and overtakes "domestic only". Tuning the valley's demand or another measure of the goal is left to the owner. The goals "first flight" and "peak of hands" do not pass, as before.
- The bot rule `Policy.services` (the first team at rank 2 waits for earnings) now gives way when airlines stay because of the duty officer: without grants the young capital of Iceland has no earnings, and the game got stuck at rank 2 (Medium, seed 2: bankruptcy). The game rules did not change; 30 of 30 Medium games reach rank 6.
