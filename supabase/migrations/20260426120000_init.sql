-- Trip Planner V1 — initial schema
-- Tables, helper functions, triggers, and RLS policies.
-- Apply via Supabase SQL editor or `supabase db push`.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email        text,
  created_at   timestamptz not null default now()
);

-- Auto-create a profile row when a new auth user is inserted.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- trips
-- ---------------------------------------------------------------------------
create table if not exists public.trips (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  title       text not null,
  source      text,
  destination text,
  start_date  date,
  end_date    date,
  created_at  timestamptz not null default now()
);
create index if not exists trips_owner_id_idx on public.trips(owner_id);

-- ---------------------------------------------------------------------------
-- trip_members
-- ---------------------------------------------------------------------------
create table if not exists public.trip_members (
  trip_id    uuid not null references public.trips(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null default 'member' check (role in ('owner','member')),
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);
create index if not exists trip_members_user_id_idx on public.trip_members(user_id);

-- Auto-add the trip owner as an 'owner' member.
create or replace function public.handle_new_trip()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.trip_members (trip_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (trip_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_trip_created on public.trips;
create trigger on_trip_created
after insert on public.trips
for each row execute function public.handle_new_trip();

-- Helper used by every downstream RLS policy.
create or replace function public.is_trip_member(trip uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.trip_members
    where trip_id = trip and user_id = uid
  );
$$;

-- ---------------------------------------------------------------------------
-- ticket_uploads
-- ---------------------------------------------------------------------------
create table if not exists public.ticket_uploads (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  uploaded_by   uuid not null references auth.users(id),
  file_name     text not null,
  storage_path  text not null,
  mime_type     text not null,
  parse_status  text not null default 'pending'
    check (parse_status in ('pending','processing','success','partial','failed','unsupported')),
  parse_error   text,
  parsed_at     timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists ticket_uploads_trip_id_idx on public.ticket_uploads(trip_id);

-- ---------------------------------------------------------------------------
-- train_tickets
-- ---------------------------------------------------------------------------
create table if not exists public.train_tickets (
  id                  uuid primary key default gen_random_uuid(),
  trip_id             uuid not null references public.trips(id) on delete cascade,
  ticket_upload_id    uuid references public.ticket_uploads(id) on delete set null,
  train_name          text,
  train_number        text,
  pnr                 text,
  source_station      text,
  destination_station text,
  departure_datetime  timestamptz,
  arrival_datetime    timestamptz,
  travel_class        text,
  quota               text,
  booking_status      text,
  is_user_verified    boolean not null default false,
  raw_parse_json      jsonb,
  created_at          timestamptz not null default now()
);
create index if not exists train_tickets_trip_id_idx on public.train_tickets(trip_id);
create index if not exists train_tickets_upload_id_idx on public.train_tickets(ticket_upload_id);

-- ---------------------------------------------------------------------------
-- passengers
-- ---------------------------------------------------------------------------
create table if not exists public.passengers (
  id              uuid primary key default gen_random_uuid(),
  train_ticket_id uuid not null references public.train_tickets(id) on delete cascade,
  trip_id         uuid not null references public.trips(id) on delete cascade,
  name            text,
  age             int,
  gender          text,
  coach           text,
  seat_or_berth   text,
  status          text,
  created_at      timestamptz not null default now()
);
create index if not exists passengers_ticket_id_idx on public.passengers(train_ticket_id);
create index if not exists passengers_trip_id_idx on public.passengers(trip_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles       enable row level security;
alter table public.trips          enable row level security;
alter table public.trip_members   enable row level security;
alter table public.ticket_uploads enable row level security;
alter table public.train_tickets  enable row level security;
alter table public.passengers     enable row level security;

-- profiles: a user can read and update only their own row.
drop policy if exists "profiles self select" on public.profiles;
create policy "profiles self select" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- trips
drop policy if exists "trips select members" on public.trips;
create policy "trips select members" on public.trips
  for select using (public.is_trip_member(id, auth.uid()));

drop policy if exists "trips insert self as owner" on public.trips;
create policy "trips insert self as owner" on public.trips
  for insert with check (owner_id = auth.uid());

drop policy if exists "trips update owner" on public.trips;
create policy "trips update owner" on public.trips
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "trips delete owner" on public.trips;
create policy "trips delete owner" on public.trips
  for delete using (owner_id = auth.uid());

-- trip_members
drop policy if exists "trip_members select members" on public.trip_members;
create policy "trip_members select members" on public.trip_members
  for select using (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "trip_members insert by owner" on public.trip_members;
create policy "trip_members insert by owner" on public.trip_members
  for insert with check (
    exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())
  );

drop policy if exists "trip_members delete by owner" on public.trip_members;
create policy "trip_members delete by owner" on public.trip_members
  for delete using (
    exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())
    and role <> 'owner'
  );

-- ticket_uploads
drop policy if exists "uploads select members" on public.ticket_uploads;
create policy "uploads select members" on public.ticket_uploads
  for select using (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "uploads insert members" on public.ticket_uploads;
create policy "uploads insert members" on public.ticket_uploads
  for insert with check (
    public.is_trip_member(trip_id, auth.uid())
    and uploaded_by = auth.uid()
  );

drop policy if exists "uploads update members" on public.ticket_uploads;
create policy "uploads update members" on public.ticket_uploads
  for update using (public.is_trip_member(trip_id, auth.uid()))
  with check (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "uploads delete owner" on public.ticket_uploads;
create policy "uploads delete owner" on public.ticket_uploads
  for delete using (
    exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())
  );

-- train_tickets
drop policy if exists "tickets select members" on public.train_tickets;
create policy "tickets select members" on public.train_tickets
  for select using (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "tickets insert members" on public.train_tickets;
create policy "tickets insert members" on public.train_tickets
  for insert with check (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "tickets update members" on public.train_tickets;
create policy "tickets update members" on public.train_tickets
  for update using (public.is_trip_member(trip_id, auth.uid()))
  with check (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "tickets delete members" on public.train_tickets;
create policy "tickets delete members" on public.train_tickets
  for delete using (public.is_trip_member(trip_id, auth.uid()));

-- passengers
drop policy if exists "passengers select members" on public.passengers;
create policy "passengers select members" on public.passengers
  for select using (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "passengers insert members" on public.passengers;
create policy "passengers insert members" on public.passengers
  for insert with check (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "passengers update members" on public.passengers;
create policy "passengers update members" on public.passengers
  for update using (public.is_trip_member(trip_id, auth.uid()))
  with check (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "passengers delete members" on public.passengers;
create policy "passengers delete members" on public.passengers
  for delete using (public.is_trip_member(trip_id, auth.uid()));
