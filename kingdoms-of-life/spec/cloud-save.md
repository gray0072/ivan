# Kingdoms of Life: the cloud save

The saved games, the stars and the atlas kept under a Google account, so a game started on the phone goes on at the computer (the owner's note of 2026-12-26). The rules shared by all games: [docs/cloud-save.md](../../docs/cloud-save.md). Optional: without signing in the game is the same and makes no network call.

Files: `core/cloud.js` (sign-in, sync), `sim/cloudsave.js` (the merge, no network), `ui/account.js` (the screen), `supabase/schema.sql` (the table), `lib/supabase.min.js`.

## What is stored

The table `kingdomsoflife_saves`, a row per item of the account (key: `user_id` + `item_id`; row-level security: only one's own rows):

| `item_id` | `data` | `weeks` |
|---|---|---|
| `progress` | the stars, the atlas, the finale, the deleted games with their time (`gone`) | — |
| a game's id | `{ savedAt, g }`: the whole game, about 20 K characters | its checkpoints, 50–75 K, sent only when they changed |

The settings, the language and the sound stay on the device.

## When it syncs

On the sign-in, at start, on every return to the foreground or the network, 10 s after the last change, when the page goes to the background (the game itself; the checkpoints follow later), and when the open game is closed. A sync reads the rows' times first, then only the rows that changed, merges them, and sends only what changed here. Nothing waits for it: a request is given up after 10 s, a sync after 25 s, a failed one is tried again every 30 s.

## The merge

- **The progress** is joined: the best stars, every atlas card, every deletion. The kingdom that passed a chapter last comes from the later pass. What this version does not know is kept.
- **A game** is taken whole from one side:
  - changed on one side only: that side's;
  - changed on both: the one with more days lived (`G.played`), else the one saved last. The other one stays in the list as a game of its own if at least a day was lived in it since the two parted: nothing played is lost;
  - deleted on one device: deleted everywhere, unless it was played on after that.
- **The open game** is never changed under the player. A further copy replaces it only when nothing was touched in it since the last sync and no window, battle or walk is on ("The game goes on from your other device."). Else it waits, one line says so with a button to the start screen, and it comes in there.
- Games that come from the cloud may go over the 8 places; a new game then needs a free place.
- A game of a newer version of the game is not shown and stays in the cloud.

## What the player sees

The start screen's top bar has the account button; a row under the title, in place of the tagline, shows only when there is something to decide.

| State | Button | Row or window |
|---|---|---|
| not signed in | Google's G, **Sign in** | — |
| syncing / synced | **Syncing…** / **Synced** | the window: the e-mail, **Sign out** ("the games stay on this device") |
| the copy could not be loaded | **Not synced** | **Couldn't load your cloud progress**: **Try again** / **Play with the progress on this device** |
| playing on with this device's progress | **Not synced** | the window says it syncs once the network is back |
| a later sync failed | **Not synced** | the window: it tries again later |
| the session is gone | **Sign in** | "Signed out — sign in again to sync" |
| sign-in without a network, cancelled on Google's page or not finished | **Sign in** | one line |
| opened from a file, no library | no button | — |

## Setting it up (once, by the owner)

1. Run `supabase/schema.sql` in the Supabase project's SQL editor (safe to run again).
2. Add `https://gray0072.github.io/ivan/kingdoms-of-life/` to Authentication → URL Configuration → Redirect URLs.

## Testing

- `node kingdoms-of-life/tools/cloud-check.js`: the places and the merge on two devices, in Node.
- `node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/cloud-browser.js <out-dir>`: the screens and the sync in the browser over a mocked Supabase (offline, a request that hangs, a further copy of the open game, a deletion elsewhere, sign out).
