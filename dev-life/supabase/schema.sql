-- Dev Life — the cloud copy of the life (core/cloud.js, sim/cloudsave.js snapshot / merge).
-- Run this in the Supabase SQL editor of the project the game points at (CLOUD_URL in core/cloud.js);
-- running it again is safe. A row per Google account, a column per part, each sent only when it changed:
-- the running life (life), its past years (log), the Life Gallery (gallery) and what is kept across lives (kept).
-- The table's name and its policies start with the game's prefix, since the project is shared with other apps
-- (world-aviation, lift-logic, arlanda-rising, swedish, tanks).

create table if not exists public.devlife_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  life jsonb,                          -- { game, v, savedAt, sum, state } (the newest slot's envelope)
  log jsonb,                           -- { v, sum, years } (devLife.life.v1.log)
  gallery jsonb,                       -- { v, sum, lives, gone } (devLife.gallery)
  kept jsonb,                          -- { codex, dictionary } (devLife.codex, devLife.dictionary)
  updated_at timestamptz not null default now()
);

alter table public.devlife_saves enable row level security;

grant select, insert, update, delete on public.devlife_saves to authenticated;

drop policy if exists "devlife: read own save" on public.devlife_saves;
create policy "devlife: read own save" on public.devlife_saves
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "devlife: insert own save" on public.devlife_saves;
create policy "devlife: insert own save" on public.devlife_saves
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "devlife: update own save" on public.devlife_saves;
create policy "devlife: update own save" on public.devlife_saves
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "devlife: delete own save" on public.devlife_saves;
create policy "devlife: delete own save" on public.devlife_saves
  for delete to authenticated using (auth.uid() = user_id);
