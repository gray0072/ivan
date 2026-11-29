# Dev Life — the cloud save

Part of [SPEC.md](../SPEC.md). How a life goes on from the phone to the computer and back through a Google sign-in. Built like `arlanda-rising`'s and `lift-logic`'s and following [docs/cloud-save.md](../../docs/cloud-save.md) in full — its rules, recipe and typical mistakes; read it before touching `core/cloud.js`, `sim/cloudsave.js` or `supabase/`. The local saves it sits on are in [saves.md](saves.md).

## What it is

Optional, on top of `localStorage`: signed in with Google on the start screen, the running life, its past years, the Life Gallery, the Hardware Codex and the Dictionary are kept in the cloud, so the player lives on the phone and goes on at the computer — or the other way — with the same life. Without signing in nothing changes and no network call is made; the game plays fully without the cloud and never waits for it.

- **Where it lives.** The Supabase project shared with `world-aviation`, `lift-logic`, `arlanda-rising`, `swedish` and `tanks`: its URL and publishable key in `core/cloud.js` (`CLOUD_URL`, `CLOUD_KEY`), not secrets — the table's row-level security guards the rows. `supabase/schema.sql` (safe to run again) makes `devlife_saves (user_id → auth.users, life, log, gallery, kept jsonb, updated_at)`, one row per account, with policies prefixed `devlife:` letting a signed-in user read, insert, update and delete only their own row. The page's address goes into the project's Auth → URL Configuration → Redirect URLs (`https://gray0072.github.io/ivan/dev-life/`, and `http://localhost:…/dev-life/` for testing).
- **The library.** `lib/supabase.min.js`, the same vendored supabase-js file as the other games' (UMD, global `supabase`); the **PKCE** sign-in; the account under `devLife.cloud` (`{ user, email }`) and its session under `devLife.auth` (never the library's default key, shared by the whole origin). From `file://` or without the library the game has no cloud and shows none of it.

## What travels

A column per part, each sent only when it changed (`CloudSave.hashes`: the life by its sum and `savedAt`, the others by a hash of their JSON) — the life is ≈ 40 K characters, the log up to ≈ 200 K and the Gallery up to ≈ 300 K, so a change in a life never sends the Gallery again:

| Column | Holds |
|---|---|
| `life` | the running life: the newest whole rotating slot's envelope `{ game, v, savedAt, sum, state }` (`Save.newest`) |
| `log` | its past years: the `devLife.life.v1.log` box `{ v, sum, years }` |
| `gallery` | the Life Gallery box `{ v, sum, lives, gone }` (`gone`: `[[id, ms]]`, the lives deleted and when) |
| `kept` | what is kept across lives: `{ codex, dictionary }` and whatever a newer version adds there |

The settings, the difficulty, the sound, the language, the two-tab lock and the birthday slot stay this device's.

## The merge (`CloudSave.merge`)

Folds the cloud's copy into this device; never replaces what only grows, and merging the same copy again changes nothing.

- **The Codex and the Dictionary** are joined (`Save.mergeKept`, the same merge as an import's).
- **The Life Gallery** takes the lives of both; a life on both (saved again by *Keep living*) the one lived further (its age, then its last year), else the one saved last (an entry's `savedAt`). A life deleted on either device stays deleted (`gone`), unless it was saved to the Gallery again after the deletion.
- **The running life** is a current state, so one copy wins whole, with its past years:
  - **the same life** (the same `startedAt`, seed and name): **the copy further on in the life** — the larger `S.hour`, as the time of a life only goes forward; at the same hour the copy saved last (`savedAt`). So a phone that lived on wins over a computer that sat open, whichever was saved last in real time, and an older copy never comes back over a newer one;
  - **two different lives:** **the one started later** (`S.startedAt`, the real time the player began it), even when the other is further on — *New life* (and *Import life*, and the cheat's restart) is explicit, so an old life left on another device never comes back over the new one; lives of before the cloud (no `startedAt`) by the copy saved last.
  A remote life that wins is written into the older slot with its own `savedAt` and marked `from: 'cloud'` (`Save.take`); another life taking over drops this device's birthday slot (it was the old life's) and takes the row's log.
- **Never drop what you don't know:** a part of `kept`, a field of the Gallery box, a state's field from a newer version are kept as they came and sent back; the columns this version does not know are never written.
- The merge writes quietly (`Store.quietly`): it never schedules another upload by itself.

## Sync (`core/cloud.js`)

- **When:** on the sign-in, at start, on every return to the foreground or to the network (`online`), 10 s after the last change (`CLOUD_PUSH_MS`) — but at most a minute after the first change not sent (`CLOUD_PUSH_MAX_MS`), as the time runs and the autosave writes every 5 s — and at once when the page goes to the background (`keepalive`; while hidden every changed column goes in its own request, so the life, under 64 KB, leaves with the page even when the Gallery is too big to). A failed sync is tried again every 30 s while the page is in view (`CLOUD_RETRY_MS`), on the next change and on every return. Every request ends by a timeout (`CLOUD_REQUEST_MS` 10 s, a whole sync `CLOUD_SYNC_MS` 25 s); reads with `.retry(false)`.
- **Read, merge, then write.** A sync reads the copy's `updated_at` first: still the one this device last read or wrote — nothing new there, the changed columns go up; another one — the whole copy is read and merged first, then the changed columns go up. A new account (no row yet) sends every column.
- **Never under the player.** The whole copy is merged only at an idle moment (`Game.cloudIdle`): the start screen (Welcome back, the title, the new life's form), or **the page just back in view** with the time paused, no ⏭, While away or typical life running, and nothing tapped or pressed yet (`Game.untouched`). In the middle of a life an upload whose copy changed meanwhile **waits** (`Cloud.waiting`) for the next idle moment; it is never sent unmerged. A tab that another tab locked out ([saves.md › Slots and safety](saves.md#slots-and-safety)) does not sync at all: the live tab does.
- **The life went on elsewhere.** When the page comes back in view and the cloud's copy of the life is further on, the game leaves the life it shows and comes back on **Welcome back** with the cloud's (as **Use here** does for two tabs), paused, with the line **Saved on another device at 9 Nov, 18:42.** On coming back to the page While away waits for that first sync a moment (`CLOUD_AWAY_WAIT_MS`, 4 s), so the time away is lived from the newest copy (from the other device's `savedAt` when its life is taken).

## On screen

The start screen's account row, on **Welcome back** and on the title (`ui/start.js`), under a thin line:

- signed out: **Sign in with Google** and a line on what it is for (*Keep your life, the Life Gallery and the Codex in the cloud and play on any device.*);
- signed in: the status dot (green synced, blue syncing, amber failed or signed out), the account's e-mail and **Sign out** (which merges and sends the last changes first, and keeps everything on this device).

**Cloud states** (`Cloud.status`, as in the other games): `unavailable` (no row) · `off` (**Sign in with Google**) · `syncing` · `synced` · `loadFailed` (signed in, the copy not read in this session: **Couldn't load your cloud progress** with **Try again** and **Play with the progress on this device**; it stays while a retry runs) · `local` (the player chose to play on: **Playing with the progress on this device — it syncs once the network is back**, not asked again this session) · `error` (**Sync failed — it tries again later**) · `signedOut` (**Signed out — sign in again to sync**). Under the row a note for a sign-in that could not start offline (**No network — sign in once you are online.**: Google's page is not opened) or did not finish (**The sign-in did not finish — try again.**). Never a dialog in the middle of a life. A session that cannot be refreshed offline is kept: the player stays signed in and the sync runs on `TOKEN_REFRESHED`. Every text is translated; the READMEs tell the player in all three languages.

## Testing

- **`tools/cloud-check.js`** (Node, about a second): two devices as two contexts and the row passed between them — an empty device takes the cloud's life with its log (Welcome back knows it), merging again changes nothing and nothing would be sent back; the same life: the copy further on wins both ways, at the same hour the one saved last; a new life wins over an older life further on (the birthday slot dropped, the log replaced); the Gallery joined, a deletion kept on both, a life saved again after its deletion back; the Codex and the Dictionary joined; unknown parts of `kept`, of the Gallery box and of a state kept; a broken remote life ignored; a merge is quiet. Run it after touching `sim/cloudsave.js`, `sim/save.js` or `sim/gallery.js`: `node dev-life/tools/cloud-check.js`.
- **`tools/cloud-browser.js`** (`tools/cdp.js` with the repo's `tools/cloud-mock.js`, about 40 s): signed out (no network call), the cloud's life on an empty device (Welcome back, *Saved on another device*), offline (the choice, play on, synced by itself back online), a hanging request (Continue works, the status ends by the timeout), in a life only the changed columns go up, another device's write during a life makes the upload wait, the page back in view merges the further copy into Welcome back, sign out keeps the life: `node --experimental-websocket tools/cdp.js dev-life/tools/cloud-browser.js <out-dir> --limit 150`.
