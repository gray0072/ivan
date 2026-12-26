-- Kingdoms of Life — the cloud copy of the saved games and the progress (core/cloud.js, sim/cloudsave.js).
-- Run this in the Supabase SQL editor of the project the game points at (CLOUD_URL in core/cloud.js); running it again is
-- safe. A row per item under the Google account: 'progress' (the stars, the atlas, the deleted games) and one for each saved
-- game. The table's name and its policies start with the game's prefix, since the project is shared with other apps
-- (world-aviation, lift-logic, arlanda-rising, dev-life, swedish, tanks).

create table if not exists public.kingdomsoflife_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,               -- 'progress' or a game's id (G.gid)
  data jsonb not null,                 -- the progress { chapters, atlas, finale, gone }, or a game { savedAt, g }
  weeks jsonb,                         -- a game's checkpoints { weeks: [{ week, day, game }] }
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.kingdomsoflife_saves enable row level security;

grant select, insert, update, delete on public.kingdomsoflife_saves to authenticated;

drop policy if exists "kingdomsoflife: read own saves" on public.kingdomsoflife_saves;
create policy "kingdomsoflife: read own saves" on public.kingdomsoflife_saves
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "kingdomsoflife: insert own saves" on public.kingdomsoflife_saves;
create policy "kingdomsoflife: insert own saves" on public.kingdomsoflife_saves
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "kingdomsoflife: update own saves" on public.kingdomsoflife_saves;
create policy "kingdomsoflife: update own saves" on public.kingdomsoflife_saves
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "kingdomsoflife: delete own saves" on public.kingdomsoflife_saves;
create policy "kingdomsoflife: delete own saves" on public.kingdomsoflife_saves
  for delete to authenticated using (auth.uid() = user_id);
