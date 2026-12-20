# Sky Hub — playtest round 10 (2026-12-18): the owner's notes from a phone

Part of [SPEC.md](../SPEC.md): read its core first. **Status: done (2026-12-18), one commit per group.** Seven notes from playing on a phone, in four groups from simple to hard. The check of the round is `tools/shots-round10.js` (spec/testing.md › Checks of round 10).

## Group 1 — New game on a phone

1. **"On a phone I cannot scroll the country list by dragging over the pictures; the same on the other steps."** Every `<canvas>` had `touch-action: none` (`styles.css`), meant for the map; the country's landscape, the site's map preview, an airline's logo and a person's face are canvases too, so a finger on them scrolled nothing.
   *Change:* `touch-action: none` only on `#map`; every other canvas takes the page's default, so a finger scrolls a panel or a card over a picture as over text.
2. **"Step 2 keeps the scroll of step 1; it should start at the top. The same for the other steps."** The steps are drawn into the same panel, and the panel and the overlay kept their scroll.
   *Change:* `NewGame.go` sets the panel's and the overlay's scroll to 0 after drawing a step, forward and Back.

## Group 2 — the building cards

3. **"Buy 1 must always be visible and first; Buy all when the money covers all is right."** `TerminalCard.buyStep` showed one button, the biggest step the money allowed, so with money for all only "Buy all (N)" was there.
   *Change:* the buy row is "Buy 1" always first (dim with what is short when not even one, or with the reason a rank or a requirement stops it), and beside it "Buy all (N)" when the money covers all that is left, else "Buy 10" when it covers ten, else nothing. The same for the desks, the jet bridges and a card's vehicles. `tools/cards-check.js` checks it.
4. **"More… at the bottom of a card makes no sense when it shows only Demolish."** It held only Demolish.
   *Change:* no ⋯ More: Demolish stands at the bottom, set off below Move as before (a thumb going for Move does not land on it), and its second tap still asks "Sure? Demolish".
5. **"The terminal's card and the others show in the middle for a moment, then jump down."** On a phone the card stands above the build bar (`bottom: var(--barH)`), and game.js folds the bar under an open card in the next frame (`BuildBar.auto`): the card was drawn above the open bar, then dropped when `--barH` became 0.
   *Change:* `Cards.open` and `Cards.openFlight` fold the bar before the card is first drawn. Also, a card opened starts at its top: it kept the scroll of the card before.

## Group 3 — dragging the map

6. **"The map does not move when I start the drag on a load label; check the other labels too."** The Load mode's labels are buttons (a tap opens the building's card), so the pointer went to the button, not the map. The Queues badges let the pointer through already; the other things over the map are the HUD's own controls.
   *Change:* a pointerdown on a Load label is handed to the map's input (`Input.relay`, `core/input.js`): past `TAP_SLOP` it pans the map (a second finger pinches), a tap stays the label's click and opens the card, and the click that ends a drag opens nothing (`Input.justPanned`). The wheel over a label zooms the map; the labels have `touch-action: none` so the browser does not take the gesture.

## Group 4 — the fire station's trucks

7. **"The fire station has 0 trucks but 2 are drawn. Draw as many as there are: outside with the roofs on, inside in the roofless view."** The station with its roof drew 2 or 3 trucks by its picture's variant; the roofless one drew 2 + the bought ones.
   *Change:* the trucks drawn are the bought ones (`b.up.trucks`, at most the 4 bays; `Airport.artOpts` passes `engines`, the sprite's key carries it): with the roof on they stand on the apron in front of their bays, in the roofless view inside the bays. A new station (and its ghost) has none. The fire category (6 for the station, +1 a truck) is unchanged.

## After round 10 — the apron reserve, the gates and the bus gates (2026-12-20)

The owner: "a large terminal has too few stands; the galleries drawn on it look illogical next to the stands' own jet bridges". The rules are in spec/building.md › Sizes ("The apron reserve and the gates"): three rows of apron reserve in front of every terminal, gates with piers at the large size (12 places, 18 at an international terminal), E / F at a gate's head, bus gates (0 / 2 / 6), the apron buses drawn, and an older save made to fit: what stands on a reserve sold at its full value, the game paused with the card "What changed in your airport".

- **The balance.** The minimal airport needs the taxiway on along the reserve to the fire station (228 → 233 M at level 1): the Hard budget is 225 → 230 M, so Hard is short by the same few M and starts with the same small loan. The fire station of the minimal airport is turned (2 × 3, its doors to the reserve), so a second terminal fits right of the first at a = mid + 7 as before; with it 3 wide, a narrow island (is.island, seed 2) had no 10-tile place left for an international terminal. The bot (`tools/policy.js`) puts terminals at b = 8 with the reserve at b = 5..7, its contact stands where `Terminal.standFits` lets them (the gates at large, a gate's lane paved with the stand), buys the reserve's land with the plot and reclaims the water under the reserve too (fi.capital had water there and found no place for any terminal from month 56).
- `node sky-hub/tools/balance.js` (76 games, docs/balance.md) before → after: rank 6 on Medium reached in 28 → 30 of 30 games, median 4.5 h → 4.5 h; Hard 1.07–1.28 → 1.10–1.33 × Medium (Hard's own times the same: is 5.2 → 5.3 h, no 6.5 → 6.4 h; Medium got faster there: no.capital 4.9 → 4.4 h), within 1.35. The targets that failed before still fail the same way (the first flight in 5 min, the busiest minute 9 tasks, the low-cost terminal never the best kind).
- Checked: `tools/edge-check.js` (rewritten for the reserve), `placement-check.js` (224), `connections-check.js` (484), `mapgen-check.js` (15 maps × 50 seeds), `newbie-check.js`, `advice-check.js` and `cards-check.js` (an E stand at a gate's head, the large size with its stands arranged), `cargo-check.js`, `load-check.js`, `offers-check.js` and the other Node checks (`people-check.js` fails its two tray checks as before the change), `info-check.js`, `render-cache-check.js`, `i18n-check.js`; `tools/shots-reserve.js` (desktop): the small terminal's reserve, a large one with no stand (the hall only), its two gates full with aircraft at the piers, the international terminal with an F and an E at gate heads, a low-cost terminal grown with its stands moved off the lanes, the apron buses to a remote stand, an older save's card.
