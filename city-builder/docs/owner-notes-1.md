# City Builder: the owner's notes 1 (2026-12-26)

> The owner's answer to [the analysis](../spec/analysis.md) and [plan 1](../spec/plan-1.md). "I like all of it", plus the three notes below. Where they differ from plan 1, they win. The design that builds them: `spec/plan-2.md` (session D2).

| # | The note | What it means for the build | Session | State |
|---|---|---|---|---|
| N1 | New buildings and more levels of them are welcome, so that there is enough to buy during the whole game; balance this too. | Decision D9 is turned round. At every stage of the game something worth saving for is ahead, the prices follow the city's income, and the money does not pile up with nothing to spend it on. A new building brings a decision, not only a price. | D2, then the sessions it plans | the design is being written |
| N2 | The game may be as long as 60 minutes, in the shortest successful way of playing. | Decision D1 is changed: the bot's fastest successful profile reaches Metropolis in about 60 real minutes, slower ones later. The time is filled with purchases and decisions, never with waiting. | D2 | the design is being written |
| N3 | Mistakes must not be fatal: the player can put things right after them. | Decision D3 is changed: every bad state (debt, a wrongly placed building, a dead street, a burnt or flooded quarter) has a way out the player can see and afford. The bot proves it with profiles that make the mistake first and then repair it. | D2; S1 already keeps its own rules free of dead ends | the design is being written |
