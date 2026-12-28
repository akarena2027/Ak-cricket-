-- AK Cricket Arena: run this in Supabase SQL Editor.
-- Quiz points are non-transferable, non-redeemable and have no cash value.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Member',
  role text not null default 'user' check (role in ('user','admin')),
  points bigint not null default 0 check (points >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.point_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  admin_id uuid references auth.users(id),
  delta bigint not null,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.point_ledger enable row level security;

-- SECURITY DEFINER helper avoids recursive profile-table RLS checks.
create or replace function public.is_arena_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_arena_admin() from public;
grant execute on function public.is_arena_admin() to authenticated;

-- A signed-in user can read their own profile; admins can read all profiles.
create policy "Users read own profile"
on public.profiles for select
to authenticated
using (auth.uid() = id or public.is_arena_admin());

-- Users can read their own points history; admins can read all history.
create policy "Read own or admin point history"
on public.point_ledger for select
to authenticated
using (user_id = auth.uid() or public.is_arena_admin());

-- Create a profile automatically with ZERO points after signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, role, points)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', 'Member'),
    'user',
    0
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Only an existing admin can change quiz points. No client-side direct update.
create or replace function public.admin_adjust_points(
  target_user_id uuid,
  point_change bigint,
  change_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_points bigint;
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Admin access required';
  end if;

  if point_change = 0 or change_reason is null or length(trim(change_reason)) = 0 then
    raise exception 'A non-zero change and reason are required';
  end if;

  select points into current_points
  from public.profiles
  where id = target_user_id
  for update;

  if current_points is null then
    raise exception 'User not found';
  end if;

  if current_points + point_change < 0 then
    raise exception 'Insufficient points for removal';
  end if;

  update public.profiles
  set points = points + point_change
  where id = target_user_id;

  insert into public.point_ledger(user_id, admin_id, delta, reason)
  values (target_user_id, auth.uid(), point_change, left(trim(change_reason), 120));
end;
$$;

revoke all on function public.admin_adjust_points(uuid,bigint,text) from public;
grant execute on function public.admin_adjust_points(uuid,bigint,text) to authenticated;

-- Do not grant authenticated users insert/update/delete on profiles or ledger.
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.point_ledger from anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.point_ledger to authenticated;
