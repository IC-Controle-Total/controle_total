create table if not exists public.user_boards (
  owner_id uuid not null references auth.users (id) on delete cascade,
  board_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, board_id),
  constraint user_boards_data_is_object
    check (jsonb_typeof(data) = 'object')
);

create table if not exists public.user_communicators (
  owner_id uuid not null references auth.users (id) on delete cascade,
  communicator_id text not null,
  data jsonb not null,
  is_active boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (owner_id, communicator_id),
  constraint user_communicators_data_is_object
    check (jsonb_typeof(data) = 'object')
);

alter table public.user_boards enable row level security;
alter table public.user_communicators enable row level security;

grant select, insert, update, delete
  on public.user_boards, public.user_communicators to authenticated;

drop policy if exists "Users can read their boards" on public.user_boards;
create policy "Users can read their boards"
  on public.user_boards
  for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can create their boards" on public.user_boards;
create policy "Users can create their boards"
  on public.user_boards
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can update their boards" on public.user_boards;
create policy "Users can update their boards"
  on public.user_boards
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can delete their boards" on public.user_boards;
create policy "Users can delete their boards"
  on public.user_boards
  for delete to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can read their communicators"
  on public.user_communicators;
create policy "Users can read their communicators"
  on public.user_communicators
  for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists "Users can create their communicators"
  on public.user_communicators;
create policy "Users can create their communicators"
  on public.user_communicators
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can update their communicators"
  on public.user_communicators;
create policy "Users can update their communicators"
  on public.user_communicators
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Users can delete their communicators"
  on public.user_communicators;
create policy "Users can delete their communicators"
  on public.user_communicators
  for delete to authenticated
  using ((select auth.uid()) = owner_id);
