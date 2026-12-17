-- Crystal People (Lite) — run once in Supabase SQL editor.
create table if not exists public.reviews (
  id text primary key,
  employee_id text not null,
  month text not null,               -- YYYY-MM, one review per month
  output_quality int not null check (output_quality between 1 and 5),
  attendance     int not null check (attendance between 1 and 5),
  teamwork       int not null check (teamwork between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now(),
  unique (employee_id, month)
);
alter table public.reviews enable row level security;
-- Demo policies (prototype only). Tighten with Supabase Auth before real use:
-- managers write, employees read only their own rows.
create policy "demo read"  on public.reviews for select using (true);
create policy "demo write" on public.reviews for insert with check (true);
create policy "demo update" on public.reviews for update using (true);
