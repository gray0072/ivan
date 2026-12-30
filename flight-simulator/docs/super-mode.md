# Flight Simulator: super mode

Goal: turn the small balloon-shooting demo into a game that a child of 8+ wants to finish and to come back to: a story, missions that each bring a new thing to do, flying that feels good on a phone and a keyboard.

Limits and permissions: at most 4 CPU cores; at most 4 agents at a time; work in a separate worktree; `main` (= the public site) only when the owner says so.

## Criteria

| # | Criterion | How it is checked | Good enough | Baseline | Now |
|---|---|---|---|---|---|
| 1 | There is a reason to go on: varied goals, a story, things to earn | number of different mission types; an independent reviewer who plays it answers "would a 10-year-old start the next mission, and why" (1–10) | ≥ 10 types; ≥ 8 | 1 type (land), no progress, no record | 13 step types, 12 missions, a new route every day, 8 paints to earn; 7 / 10 (round 1, before its fixes; not asked again) |
| 2 | Every mission can be finished and is fair | `tools/bot.js`: all missions done on Easy, Medium and Hard; a careless bot loses stars | 100 %; careless < careful | no missions; hits ignore the height, the crosshair is not where the bullets go | 36 of 36 runs; stars 36 / 36 / 35 of 36 (Easy / Medium / Hard); a slow pilot (0.5 s late) on Medium: slow-balloon 4 of 4 (was 1 of 8) |
| 3 | The first minute: a new player knows what to do, on a phone and a keyboard | screenshots at 873 × 393 and 1280 × 720 in EN, RU, SV; reviewer | nothing cut; start in one tap; each control explained when needed | on a phone the Start button is off the screen; steering only by tilting | shots at three sizes and languages: ok; reviewer D (keyboard): clear, keys are shown when needed, the steering is right |
| 4 | It looks and feels good | blind comparison of screenshots; frame time; reviewer | better in 9 of 10; draw calls < 250, triangles < 250 k | flat ellipses on a green plane | at most 113 draw calls, 209 k triangles; reviewer: "strong"; a frame costs 3 ms of processor on a laptop, 95 % under 13 ms with it slowed 4 times, no leak in 30 flights; not checked: a real phone |

## Guards

`bash flight-simulator/tools/run-order.sh`: syntax, data, bot, landings, translations, icons, `sw.js`. No page errors in the shots.

## Now

Round 4 is finished, the work is in `main` and stopped by the owner. If it goes on: round 5 is a step back, the whole game against the baseline and by a player who sees it for the first time; what can be removed.

## Backlog

| Finding | Criterion | Effect | Evidence |
|---|---|---|---|
| The trick rings of mission 10 are hard to find | 1 | a nice moment is missed | reviewer A |
| Mission 11 is much circling after the first pass | 1 | may be dull | reviewer A |
| The fog of mission 8 is thin | 1 | less mystery | reviewer A |
| Colossus on Hard has no checkpoint between its phases | 2 | a long repeat after a loss | reviewer C |
| Every landing is the same calm approach; missions 7, 8, 9 and 12 still end with 20–30 s of it | 1 | a pause, not a fault | reviewers C, E |
| The race: a weak pilot repeats the same second half two or three times; the good one hardly sees the red plane | 1, 2 | Easy, clumsy: 390–516 s | reviewer E |
| Mission 8: ordinary sailing boats look like the lost one | 3 | a raft counts as a miss | reviewer E |
| In a drop the blue ring lies over height and speed | 3 | small | reviewer D |
| Goals with a time ("Be back in 280 seconds"): the flight shows no clock | 3 | the star is lost without knowing why | reviewer F |
| Free flight: a landing gives only hearts and a word; most feathers are found in one or two sessions | 1 | little reason to land or to come back | reviewer F |
| Mission 3 on Medium for a very slow thumb (1 s late): 2 of 4 do not finish in 600 s | 2 | Easy is there for them | own measurement |
| Never tried: a real phone (speed, tilt, thumbs), a person playing, the sound by ear | 3, 4 | unknown | — |

## Rounds

| N | Changed | Before → after | Accepted? |
|---|---|---|---|
| 0 | the new game: story, 12 missions, endless mail, free flight, workshop, 3D world | baseline → criteria above | yes |
| 1 | no way to get stuck on a runway (`tools/stray-check.js`); free flight does not land by itself; a lost race goes on from the middle; time run out repeats the step, not the mission; drones run out of confetti; the radio says the story to its end; an ending | a mission hung for ever on Medium and Hard → 0 cases; race for a pilot who never boosts, Easy: 1036 s → 388 s; slow pilot in slow-balloon, Medium: 1 of 8 → 4 of 4 | yes |
| 2 | endless mail: a choice of two letters after each landing; the mail of the day with a stamp album; the pilot's log (stars, points, time for each level); 8 paints that are earned; the map by keys; calm words of a landing; the sound device and the shaders are made ready behind the title; the splash is water; night mail's and thieves' goals | reviewer C: "nothing left to do after the story" → log on 3 levels, a new route every day, 8 earned paints; missions that can be started again by keys only: 5 of 12 → 12; bot stars 34 / 33 / 31 → 36 / 35 / 33; words in one landing: 10 warnings in 16 s → 0 ; pauses at the first take-off: four, 1030 ms → one of about 600 ms still on the runway; at the first boost 300–410 ms → none | yes |
| 3 | mission 10: the wind carries the balloon when nothing happens, a third trick, the Colossus behind the clouds is seen; mission 11: 4 hatches in place of 5, the ship rocks at the last two, the banner falls before the eyes; balloons on the way home in 3, 5, 6; the briefing is read on the map's card before the start; a time-out just after a crash costs one life; held flight keys do not skip the last words | mission 10, a good pilot on Easy: 70 of 118 s with nothing to do → 30 of 102 s; mission 11, a careless pilot on Medium: 486–516 s → 310–338 s; bot stars 36 / 35 / 33 → 36 / 36 / 35; reviewer E before the fixes: 7 / 10 | yes |
| 4 | the stamp of the day comes with the third landing, who goes home from the pause is paid; the drop ring and its button turn green, circles grow after misses, on Easy Bolt drops the parcel himself after three; the radio at the pace of a child's reading, its last lines on the pause sheet, the first telegram waits for a touch; a button works beside a resting finger, that thumb steers again after a pause; a quick tap does not choose a letter; goals in Russian speak to a child | three letters and home: no stamp → stamp and coins; mission 3 on Easy, a thumb 1 s late: 0 of 10 finish in 600 s → 8 of 8, median 248 s; 0.7 s late: 5 of 10 → 6 of 6; a line of 81 letters on Easy: 6.8 s → 10.7 s, no story line lost, the latest comes 3 s later than before; reviewer F before the fixes: 7 / 10 | yes |

## Tried and rejected

- A faster bank or a faster level-out for the keyboard (reviewer D measured): most of the swing is the late hand; it would only make the smallest step coarser or finer, not the aim better.
- Drones taken off the list from inside their own move (`dropTarget`): the list is being walked, another drone vanished without being counted and the mission hung. Inside `Targets.move` only `t.dead = true`.

## Decisions

- Merge into `main` (the public site)? The owner: yes, after round 4, as a linear history.
