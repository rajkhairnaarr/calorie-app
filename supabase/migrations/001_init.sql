-- Run once. Column names match src/lib/types.ts. The client never sends user_id.
-- Measured values are numeric, not integer: typed steppers can send decimals.

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null,
  sex text not null check (sex in ('male', 'female')),
  age numeric not null check (age > 0),
  height_cm numeric not null check (height_cm > 0),
  weight_kg numeric not null check (weight_kg > 0),
  goal_weight_kg numeric not null check (goal_weight_kg > 0),
  goal text not null check (goal in ('lose', 'maintain', 'gain')),
  speed numeric not null check (speed >= 0),
  activity numeric not null check (activity > 0),
  protein_per_kg numeric not null check (protein_per_kg > 0),
  pattern text not null check (pattern in ('steady', 'cycling')),
  high_days int[] not null check (high_days <@ array[0, 1, 2, 3, 4, 5, 6])
);

create table public.targets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  effective_from date not null,
  pattern text not null check (pattern in ('steady', 'cycling')),
  high_days int[] not null check (high_days <@ array[0, 1, 2, 3, 4, 5, 6]),
  steady jsonb not null check (jsonb_typeof(steady) = 'object'),
  high jsonb not null check (jsonb_typeof(high) = 'object'),
  low jsonb not null check (jsonb_typeof(low) = 'object'),
  unique (user_id, effective_from)
);

-- user_id null = seeded food, shared and read-only
create table public.foods (
  id text primary key,
  user_id uuid default auth.uid() references auth.users on delete cascade,
  name text not null,
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric not null check (carbs >= 0),
  fat numeric not null check (fat >= 0),
  default_g numeric not null check (default_g > 0),
  units jsonb not null default '{}' check (jsonb_typeof(units) = 'object'),
  source text not null check (source in ('indb', 'ifct', 'usda', 'estimate', 'user'))
);

create table public.food_aliases (
  id text primary key,
  user_id uuid default auth.uid() references auth.users on delete cascade,
  food_id text not null references public.foods on delete cascade,
  alias text not null
);

create table public.log_entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  local_date date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'snack', 'dinner')),
  raw_text text not null check (char_length(raw_text) <= 2000),
  created_at timestamptz not null,
  unique (id, user_id)
);

create table public.log_items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_id uuid not null,
  food_id text, -- no FK: bundled foods need not be in the table
  name text not null,
  qty numeric not null check (qty >= 0),
  unit text not null,
  grams numeric not null check (grams >= 0),
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric not null check (carbs >= 0),
  fat numeric not null check (fat >= 0),
  source text not null check (source in ('parsed', 'edited', 'manual')),
  guessed boolean not null,
  position int not null check (position >= 0),
  foreign key (entry_id, user_id) references public.log_entries (id, user_id) on delete cascade
);

create table public.edit_events (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_id uuid not null,
  before jsonb not null check (jsonb_typeof(before) = 'array'),
  after jsonb not null check (jsonb_typeof(after) = 'array'),
  created_at timestamptz not null,
  foreign key (entry_id, user_id) references public.log_entries (id, user_id) on delete cascade
);

create table public.weight_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  local_date date not null,
  kg numeric not null check (kg > 0),
  unique (user_id, local_date)
);

create table public.parse_misses (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  phrase text not null check (char_length(phrase) <= 1000),
  created_at timestamptz not null
);

-- targets and weight_logs are already indexed by their unique constraints
create index on public.log_entries (user_id, local_date);
create index on public.log_items (user_id);
create index on public.log_items (entry_id, user_id);
create index on public.edit_events (user_id);
create index on public.edit_events (entry_id, user_id);
create index on public.parse_misses (user_id);
create index on public.foods (user_id);
create index on public.food_aliases (user_id);
create index on public.food_aliases (food_id);

-- Supabase grants everything by default, including TRUNCATE, which ignores RLS.
revoke all on public.profiles, public.targets, public.foods, public.food_aliases, public.log_entries,
  public.log_items, public.edit_events, public.weight_logs, public.parse_misses from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.targets, public.foods, public.food_aliases,
  public.log_entries, public.log_items, public.edit_events, public.weight_logs, public.parse_misses to authenticated;

alter table public.profiles enable row level security;
alter table public.targets enable row level security;
alter table public.foods enable row level security;
alter table public.food_aliases enable row level security;
alter table public.log_entries enable row level security;
alter table public.log_items enable row level security;
alter table public.edit_events enable row level security;
alter table public.weight_logs enable row level security;
alter table public.parse_misses enable row level security;

create policy own on public.profiles to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy own on public.targets to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.log_entries to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.log_items to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.edit_events to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.weight_logs to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.parse_misses to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy read on public.foods for select to authenticated using (user_id is null or user_id = auth.uid());
create policy add on public.foods for insert to authenticated with check (user_id = auth.uid());
create policy change on public.foods for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy drop_own on public.foods for delete to authenticated using (user_id = auth.uid());

-- the exists() runs under foods' RLS: no aliasing another user's private food
create policy read on public.food_aliases for select to authenticated using (user_id is null or user_id = auth.uid());
create policy add on public.food_aliases for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.foods f where f.id = food_id));
create policy change on public.food_aliases for update to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.foods f where f.id = food_id));
create policy drop_own on public.food_aliases for delete to authenticated using (user_id = auth.uid());
