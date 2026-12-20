-- База даних Фільмотеки. Виконати один раз у новому проєкті: Supabase → SQL Editor.
-- Реєстрація на сайті закрита, тож кожен, хто увійшов, є членом родини.

begin;

-- Люди -----------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40)
);

-- Особисті списки: їх бачить лише власник --------------------------------------

create table public.user_films (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  tmdb_id integer not null,
  film jsonb not null,
  watched boolean not null default false,
  queued boolean not null default false,
  rating smallint check (rating between 1 and 10),
  created_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id)
);

create table public.watched_episodes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tmdb_id integer not null,
  season smallint not null check (season >= 0),
  episode smallint not null check (episode >= 1),
  watched_at timestamptz not null default now(),
  primary key (user_id, tmdb_id, season, episode)
);

-- Групи та їхні спільні списки -------------------------------------------------

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 60),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (group_id, user_id)
);
create index on public.group_members (user_id);

create table public.group_films (
  group_id uuid not null references public.groups (id) on delete cascade,
  media_type text not null check (media_type in ('movie', 'tv')),
  tmdb_id integer not null,
  film jsonb not null,
  note text check (char_length(note) <= 500),
  added_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (group_id, media_type, tmdb_id)
);

-- Службові функції: у схемі, недоступній через API -------------------------------

create schema private;
grant usage on schema private to authenticated;

-- Обходить захист рядків, інакше правило group_members викликало б саме себе
create function private.is_member(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = target and user_id = (select auth.uid())
  );
$$;

create function private.is_creator(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.groups
    where id = target and created_by = (select auth.uid())
  );
$$;

create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(left(split_part(new.email, '@', 1), 40), ''), 'Без імені'));
  return new;
end;
$$;

create function private.add_creator() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.created_by is not null then
    insert into public.group_members (group_id, user_id) values (new.id, new.created_by);
  end if;
  return new;
end;
$$;

create function private.delete_empty_group() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.groups g
  where g.id = old.group_id
    and not exists (select 1 from public.group_members m where m.group_id = g.id);
  return null;
end;
$$;

revoke execute on all functions in schema private from public;
grant execute on function private.is_member(uuid), private.is_creator(uuid) to authenticated;

create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();
create trigger add_creator after insert on public.groups
  for each row execute function private.add_creator();
create trigger delete_empty_group after delete on public.group_members
  for each row execute function private.delete_empty_group();

-- Доступ: без входу не видно нічого ---------------------------------------------

alter table public.profiles enable row level security;
alter table public.user_films enable row level security;
alter table public.watched_episodes enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_films enable row level security;

revoke all on public.profiles, public.user_films, public.watched_episodes,
  public.groups, public.group_members, public.group_films from anon, authenticated;

grant select, update (name) on public.profiles to authenticated;
grant select, insert, update, delete on public.user_films, public.watched_episodes to authenticated;
grant select, insert (name), update (name), delete on public.groups to authenticated;
grant select, insert, delete on public.group_members to authenticated;
grant select, insert (group_id, media_type, tmdb_id, film, note), update (note), delete
  on public.group_films to authenticated;

create policy "Родина бачить імена" on public.profiles
  for select to authenticated using (true);
create policy "Своє ім'я" on public.profiles
  for update to authenticated using (id = (select auth.uid()));

create policy "Лише власні фільми" on public.user_films
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Лише власні серії" on public.watched_episodes
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Групу бачать учасники" on public.groups
  for select to authenticated
  using (created_by = (select auth.uid()) or private.is_member(id));
create policy "Групу створює будь-хто з родини" on public.groups
  for insert to authenticated with check (created_by = (select auth.uid()));
create policy "Групу перейменовують учасники" on public.groups
  for update to authenticated using (private.is_member(id));
create policy "Групу видаляє той, хто створив" on public.groups
  for delete to authenticated using (created_by = (select auth.uid()));

create policy "Склад групи бачать учасники" on public.group_members
  for select to authenticated using (private.is_member(group_id));
create policy "Учасники додають інших" on public.group_members
  for insert to authenticated with check (private.is_member(group_id));
create policy "Вийти самому або прибрати зі своєї групи" on public.group_members
  for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_creator(group_id));

create policy "Спільний список бачать учасники" on public.group_films
  for select to authenticated using (private.is_member(group_id));
create policy "Учасники радять фільми" on public.group_films
  for insert to authenticated
  with check (private.is_member(group_id) and added_by = (select auth.uid()));
create policy "Свій коментар" on public.group_films
  for update to authenticated
  using (added_by = (select auth.uid()) and private.is_member(group_id));
create policy "Учасники прибирають фільми" on public.group_films
  for delete to authenticated using (private.is_member(group_id));

commit;
