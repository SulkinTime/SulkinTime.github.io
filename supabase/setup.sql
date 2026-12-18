-- Run once in Supabase: SQL Editor > New query > paste > Run.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  account_number bigint generated always as identity unique,  -- short ID the player types into mods
  username text not null,
  role text not null default 'user' check (role in ('user','moderator')),
  trusted boolean not null default false,
  keys integer not null default 0 check (keys >= 0),
  created_at timestamptz not null default now()
);
create unique index profiles_username_lower on public.profiles (lower(username));

-- Creates the profile automatically at registration. Role/trusted/keys always start at defaults.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare uname text := new.raw_user_meta_data->>'username';
begin
  if uname is null or uname !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'Invalid username';
  end if;
  insert into public.profiles (id, username) values (new.id, uname);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_moderator() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'moderator');
$$;

alter table public.profiles enable row level security;
-- Anyone can read profiles (needed for leaderboards).
create policy "read profiles" on public.profiles for select using (true);
-- Only moderators can edit profiles. Regular users have NO insert/update/delete rights,
-- so nobody can change their own Keys or role from the browser.
create policy "moderators edit profiles" on public.profiles for update
  using (public.is_moderator()) with check (public.is_moderator());
