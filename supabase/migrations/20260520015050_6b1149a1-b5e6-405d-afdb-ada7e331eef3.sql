create table public.sync_snapshots (
  code text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.sync_snapshots enable row level security;

create policy "anyone can read snapshots"
  on public.sync_snapshots for select
  using (true);

create policy "anyone can insert snapshots"
  on public.sync_snapshots for insert
  with check (true);

create policy "anyone can update snapshots"
  on public.sync_snapshots for update
  using (true)
  with check (true);