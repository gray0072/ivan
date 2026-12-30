# Flight Simulator: super mode

Goal: turn the small balloon-shooting demo into a game that a child of 8+ wants to finish and to come back to: a story, missions that each bring a new thing to do, flying that feels good on a phone and a keyboard.

Limits and permissions: at most 4 CPU cores for everything (what was started before this limit runs on); at most 4 agents at a time; work only in the worktree `.claude/worktrees/flight-super`, branch `flight-simulator-super`; push only finished versions to that branch; `main` (= the public site) only when the owner says so.

## Criteria

| # | Criterion | How it is checked | Good enough | Baseline | Now |
|---|---|---|---|---|---|
| 1 | There is a reason to go on: varied goals, a story, things to earn | number of different mission types; an independent reviewer who plays it answers "would a 10-year-old start the next mission, and why" (1–10) | ≥ 10 types; ≥ 8 | 1 type (land), no progress, no record | 13 step types, 12 missions; 7 / 10 (round 1, before its fixes) |
| 2 | Every mission can be finished and is fair | `tools/bot.js`: all missions done on Easy, Medium and Hard; a careless bot loses stars | 100 %; careless < careful | no missions; hits ignore the height, the crosshair is not where the bullets go | 36 of 36 runs; stars 34 / 33 / 31 of 36 (Easy / Medium / Hard); a slow pilot (0.5 s late) on Medium: slow-balloon 4 of 4 (was 1 of 8) |
| 3 | The first minute: a new player knows what to do, on a phone and a keyboard | screenshots at 873 × 393 and 1280 × 720 in EN, RU, SV; reviewer | nothing cut; start in one tap; each control explained when needed | on a phone the Start button is off the screen; steering only by tilting | shots at three sizes and languages: ok; reviewer: no serious problem in the first minute |
| 4 | It looks and feels good | blind comparison of screenshots; frame time; reviewer | better in 9 of 10; draw calls < 250, triangles < 250 k | flat ellipses on a green plane | at most 113 draw calls, 209 k triangles; reviewer: "strong"; not checked: frame time on a real phone |

## Guards

`bash flight-simulator/tools/run-order.sh`: syntax, data, bot, landings, translations, icons, `sw.js`. No page errors in the shots.

## Now

Round 1: the reviewers' findings are fixed in `sim/` and `ui/`; the RENDER agent works on the drop ring, the big moments, towing, the lighthouse beam, the lost WebGL context. Then: the showcase, the screenshot, all checks, the push to `flight-simulator-super`.

## Backlog

| Finding | Criterion | Effect | Evidence |
|---|---|---|---|
| The trick rings of mission 10 are hard to find | 1 | a nice moment is missed | reviewer A |
| Mission 11 is much circling after the first pass | 1 | may be dull | reviewer A |
| The fog of mission 8 is thin | 1 | less mystery | reviewer A |
| The night's stars: the bot gets 1 of 3, no proof that a person can get 3 | 2 | unclear goal | `tools/bot.js` |
| Never tried: a real phone (speed, tilt, thumbs), a person playing, the sound by ear | 3, 4 | unknown | — |

## Rounds

| N | Changed | Before → after | Accepted? |
|---|---|---|---|
| 0 | the new game: story, 12 missions, endless mail, free flight, workshop, 3D world | baseline → criteria above | yes |
| 1 | no way to get stuck on a runway (`tools/stray-check.js`); free flight does not land by itself; a lost race goes on from the middle; time run out repeats the step, not the mission; drones run out of confetti; the radio says the story to its end; an ending | a mission hung for ever on Medium and Hard → 0 cases; race for a pilot who never boosts, Easy: 1036 s → 388 s; slow pilot in slow-balloon, Medium: 1 of 8 → 4 of 4 | the picture part is open |

## Tried and rejected

- Drones taken off the list from inside their own move (`dropTarget`): the list is being walked, another drone vanished without being counted and the mission hung. Inside `Targets.move` only `t.dead = true`.

## Decisions

- Merge into `main` (the public site)? Recommended: after the owner has flown it on a phone. Not answered yet.
