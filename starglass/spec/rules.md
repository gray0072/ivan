# Rules

Numbers here are the starting point; tuned ones live in `constants.js` and `data/`, which win over this text.

## Adventure map
- A square logic grid that is **never drawn** (`look.md`). 8 directions; a diagonal step costs ×1.5.
- **Lamp oil** is the movement of a day: 24 + the slowest stack's speed. Step cost: road 1, ice 1.5, meadow 2, snow 2.5, wood edge 3, bog 4. Oil left in the evening warms the camp: up to 4 carry over to the next day. Mountains, thick forest and deep water block.
- Fog: unseen (painted cloud) → seen (dimmed, no moving things) → in sight. Hero sight 6 tiles, castle 8, mine 3.
- Objects: castles, mines (daily income), piles, chests (gold or experience), dwellings, shrines (spells), workshops (+1 ability), camps, towers (sight), wells (glow), portals, gates with keys, signs, quest people, graves of machines (guarded loot), links.
- Guards stand on the way; within 1 tile they stop a hero. Their size is shown as a word and a range, exact with Scouting. Guards grow 5 % a week. The forecast (easy / fair / hard / hopeless) is always shown before a fight.
- A weak guard may offer to join or to leave; the player decides.

## Economy
- Gold and six resources: timber, stone, glass, copper, stardust, frostsalt. A working gives 3 a day (timber, stone), 1 (the rare four) or 600 gold, and one more for each week it has been lit without a break (up to +2, gold +200).
- Market: rates improve with each castle held.

## Castle
One building a day. Hall 1–4 (400 / 750 / 1300 / 2100 gold a day), walls 1–3, seven dwellings and their upgrades, spell tower 1–4, market, tavern (heroes, news of the Regent's plans), forge (siege tools), **Sky Dial** (move a phase), **Ice Well** (way to the Underside, from mission 4), **Lens Hall** (a weekly choice of one of three small blessings), Great Lamp (the crown building: sight 20, growth +50 %). Growth on day 1 of each week; walls add to it. A refusal names what is missing and leads there.

## Heroes
Level from experience (first at 600, each step ×1.25). Each level: +1 to one ability of the player's choice from two, and one of three skills. Army: 6 stacks. A beaten hero may be hired again in the tavern. Limit: 6 heroes. A fled hero keeps artifacts, not the army.

## Battle
- Field 13 × 9 hexes, 3–8 obstacles from the terrain. A deployment phase with Tactics.
- Order by speed; ties by side in turns. Actions: move, strike, shoot, wait, defend, ability; the hero casts one spell a round.
- Damage = count × roll(min…max) × clamp((10 + attack) / (10 + defence), 0.35, 3) × modifiers. Shooters: half beyond 7 hexes, 35 % by hand: whoever reaches them has won much.
- One answer per round per stack, and an answer does 40 % of a strike. So several smaller stacks are worth as much as one huge one: for the same gold a sensible mixed army does at least as well as a mass of any one creature. Spirit −3…+3: a chance of 5 % per point to act again or to hesitate.
- Every aimed action shows its forecast: damage range, falls, the answer.
- Tactics: the head stands as far forward as it may when it is outshot twice over, else it stays. A shooting army gains nothing by it, so the player's own choice counts there.
- Spells: one a round, so a cast counts by what it brings, and glow is dear only when it would run out before the battle ends. A bigger book or a learned school never makes a hero weaker. Ilva knows Kindle from the first day.
- Sieges: walls in 5 parts, a gate, 1–3 turrets (the first wall has one, and its gate holds three blows). Behind walls of level 1, 2, 3 troops count for ×1.25, 1.4, 1.7 in the forecast; defenders who are outshot walk out through their gate; the forge's Rammer and Lens Cannon.
- Auto-battle by the same AI as the enemy; quick result with the option to replay by hand (Easy, Medium). Retreat; ransom.
- Fair luck: seeded; reload gives the same roll.

## The Regent
- Plays by the same rules on what he sees, with the multipliers of the difficulty. Captains have a task: guard, collect, retake, hunt, besiege.
- **He comes out.** The guards of the map are his: they let his captains by on every map. A neutral guard on his way to a castle of the player he beats when he can, from the first attack day on (on Easy a week later). He sells the resources he has too much of and hires with the gold.
- **Two captains** go together when one is not strong enough (not on Easy). Both plans are known to the player at once, 4 days before on Medium and 3 on Hard; they storm one after the other, and each waits before the gate until the other is there. A player who only ends his days loses his castle about day 18 to 32 on Medium and 10 to 24 on Hard.
- **Plans:** the tavern, towers and beaten captains reveal the task of a captain ("Captain Rusk will march on the glassworks in 3 days"). The plan is real: the AI commits to it unless the situation changes, and then the news says so.
- **Orders** of a mission (`script` in the map's file) are real plans of a captain: he is hired and armed from the Regent's own, walks, can be met and beaten on the way. A **raid** is told three days ahead with what to do about it; he wants a fee (400 gold at most) when the gate is empty or the garrison is beaten, and never the castle. Mission 1 has one on Easy, day 12, six Dusk Pages: the first defence of a new player.
- A working or a castle he takes is told in the news; without a castle the days left are told every morning.
- **Memory:** a captain beaten by shooters brings flyers next time, by rams brings Sealbearers; and says a line about it.

## The treaty of the wood (mission 3)
- Seven groves; how many stand opens or closes five steps (homes, root ways, the band: `data/treaty.js`).
- **The soldiers who stay:** every Monday new soldiers walk to the castles of the Regent, and **each standing grove beside a castle keeps a third of them**; with three standing nobody new comes there. Beside Straightedge: Nodding Birches, Old Choir, Quiet Ring; beside Ledgermain: Lantern Larches, Three Sisters, Short Wood; two of each three stand at the start. Mother Rowan stands in the middle and keeps nobody. Such a grove shows the soldiers, their caps on a cord.
- **His papers:** one at a time, days apart; the axes come some days later. A captain who passes hangs it, and when none does, his surveyors go round the standing groves in the order of the map. Where the player's watch stands they turn round.
- **The player** takes a paper down, leaves a watch (it weakens his army), plants stumps again, or cuts a grove himself for timber at once. The groves beside a castle that is taken keep nobody any more: nothing is lost there by the axe but a step of the treaty.
- So the questions of a week are: which castle first, whose three groves are worth the way and the troops, and which grove may go.

## The city besieged (mission 5)
- **Thirteen evenings.** Every storm is told at least two days before: captain, gate, evening. Until then he waits in his camp and can be beaten there. What the forecast says at the gate is the real battle.
- **One job a day** for the masons of the whole city: mend a gate, raise a wall, call neighbours, or snowmen that make him a day late. The window of the city names the best one.
- **A gate** has a wall of level 0–3 and a watch; a hero who ends the day in it leads the watch. A gate that falls on Easy costs a fee; else he is in the streets and goes for the castle the next evening.
- **Five lamps outside** give something every morning. Captains put them out on their way. Those that burn on the fourteenth morning bring friends.
- **The turn of the tide:** all one has done in the siege shortens the counterstroke. A lamp: friends, a guard gone from one road, a day on which his castles neither build nor hire. A captain beaten in the open and a camp burnt: soldiers of the castle they came from go home (12 % and 20 %, 60 % at most). His first castle taken: the other loses 9 % for every lamp.

## The sea (mission 6)
- **A ship** belongs to one hero: 800 gold and 4 timber at a folding harbour, once. It opens and folds by itself on the way: 3 oil each time on a bare shore, nothing at a harbour.
- **Oil:** a step at sea costs 2, in the light of a sea lamp of one's own 1. A lamp costs 3 oil to light and lights 8 tiles round it. The captains of the Regent sail and light lamps too.
- **The dam.** Who beats its watch may open it or leave it shut. Else the Regent says on day 36, 29 or 22 (Easy, Medium, Hard) that he will open it, and does so seven days later. Then streets lead on foot to two of his three castles and to the player's door; Paperweight stays in the sea. Nobody can shut it again.
- **The first day of war** is later than elsewhere (day 35, 26, 23), because no guard stands between his harbours and the player's door.

## Win and lose
Win: every castle of the Regent is taken. Lose: no castle and no hero, or 7 days without a castle. Result: days, losses, a rank of 1–3 lamps; a lost mission can be restarted from a week's start (autosaves: every day, every week).

## Between missions
A win opens the next mission. Ilva keeps her level up to the mission's cap (`CARRY.level`: mission 2 level 4, mission 3 level 7, mission 4 level 9, mission 5 level 11, mission 6 level 12; the abilities and skills she chose come back in the same order), up to 6 spells and **one piece of gear**, chosen by the player on the campaign screen (the first relic, The Lamp That Answers, lies under the ice in mission 4; a relic is chosen like any other piece). What counts is Ilva as she ended the game that brought her the most experience; a worse game later takes nothing away. A run with cheats leaves nothing.

## Balance goals (the bot, `tools/bot.js`)
Careful bot wins: Easy 100 %, Medium ≥ 80 %, Hard 30–60 %. Careless bot (never upgrades, attacks at "fair"): Easy ≥ 80 %, Medium ≤ 40 %, Hard ≤ 10 %. Mission 1 on Medium takes 20–35 days, about 45 minutes for a new player; mission 2 takes 25–45 days, and on Medium neither the road nor the hills wins most of the games (the ice wins about a sixth). Mission 3 on Medium takes 30–45 days; on Hard who keeps the groves wins at least 15 points more often than who ignores or cuts them. Mission 4 on Medium takes 45–80 days, and each of the two castles falls by more than one way in the games won. Mission 5 on Medium takes 30–50 days, fourteen of them the siege. Mission 6 on Medium takes 45–80 days. From mission 2 on the goals count with the satchel a player typically brings (`--satchel`), and Medium must be winnable fresh too. Before the first attack day no captain comes for anything near the player's castle, but for an announced raid; a raid never costs the castle.
