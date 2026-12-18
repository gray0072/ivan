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
