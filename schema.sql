-- Журнал героя: схема для Supabase. Виконати один раз у SQL Editor.

create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  zone text not null default '' check (char_length(zone) <= 80),
  descr text not null default '' check (char_length(descr) <= 2000),
  xp int not null default 100 check (xp between 0 and 10000),
  steps jsonb not null default '[]'::jsonb
    check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 30 and octet_length(steps::text) <= 8000),
  status text not null default 'active' check (status in ('active', 'done')),
  guest boolean not null default false,
  by_name text not null default '' check (char_length(by_name) <= 40),
  created_at timestamptz not null default now(),
  done_at timestamptz
);

create table if not exists public.profile (
  id int primary key default 1 check (id = 1),
  name text not null default '' check (char_length(name) <= 60),
  race text not null default '' check (char_length(race) <= 40),
  cls text not null default '' check (char_length(cls) <= 40),
  motto text not null default '' check (char_length(motto) <= 120),
  avatar text
);
insert into public.profile (id) values (1) on conflict do nothing;

-- Власник: сюди додається id одного користувача з Authentication.
create table if not exists public.app_owner (uid uuid primary key);

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.app_owner where uid = auth.uid()) $$;

alter table public.quests enable row level security;
alter table public.profile enable row level security;
alter table public.app_owner enable row level security;

-- Квести: читають усі; гості лише додають нові; власник робить усе.
drop policy if exists quests_read on public.quests;
create policy quests_read on public.quests for select using (true);

drop policy if exists quests_guest_add on public.quests;
create policy quests_guest_add on public.quests for insert to anon, authenticated
with check (
  guest = true and status = 'active' and done_at is null and xp <= 500
  and not jsonb_path_exists(steps, '$[*] ? (@.d == true)')
);

drop policy if exists quests_owner on public.quests;
create policy quests_owner on public.quests for all to authenticated
using (public.is_owner()) with check (public.is_owner());

-- Не більше 200 гостьових квестів, щоб журнал не засмітили.
create or replace function public.limit_guest_quests() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.guest and (select count(*) from public.quests where guest) >= 200 then
    raise exception 'Журнал переповнений новими квестами';
  end if;
  return new;
end $$;
drop trigger if exists limit_guest_quests on public.quests;
create trigger limit_guest_quests before insert on public.quests
for each row execute function public.limit_guest_quests();

-- Профіль: читають усі, змінює власник.
drop policy if exists profile_read on public.profile;
create policy profile_read on public.profile for select using (true);
drop policy if exists profile_owner on public.profile;
create policy profile_owner on public.profile for update to authenticated
using (public.is_owner()) with check (public.is_owner());

-- Аватарки: публічний кошик, завантажує й видаляє лише власник.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 3145728, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and public.is_owner());
drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update on storage.objects for update to authenticated
using (bucket_id = 'avatars' and public.is_owner());
drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and public.is_owner());

-- Перший квест.
insert into public.quests (title, zone, descr, xp, steps)
select 'Печатка Університету Богомольця', 'Кафедра, Університет Богомольця',
  'Рецензію треба надрукувати й підписати, а тоді віднести на кафедру в Університеті Богомольця, щоб там поставили печатку університету.',
  150,
  '[{"t":"Надрукувати рецензію","d":false},{"t":"Поставити підпис на рецензії","d":false},{"t":"Відвідати кафедру в Університеті Богомольця","d":false},{"t":"Отримати печатку університету на рецензію","d":false}]'::jsonb
where not exists (select 1 from public.quests where title = 'Печатка Університету Богомольця');

-- Права ролей (у нових проєктах Supabase їх не видають автоматично).
grant usage on schema public to anon, authenticated;
grant select on public.quests, public.profile to anon, authenticated;
grant insert on public.quests to anon, authenticated;
grant update, delete on public.quests to authenticated;
grant update on public.profile to authenticated;
grant execute on function public.is_owner() to anon, authenticated;

-- Точка на карті й довша адреса.
alter table public.quests add column if not exists lat double precision check (lat between -90 and 90);
alter table public.quests add column if not exists lng double precision check (lng between -180 and 180);
alter table public.quests drop constraint if exists quests_zone_check;
alter table public.quests add constraint quests_zone_check check (char_length(zone) <= 200);

-- Дедлайн, оплата в гривнях, статуси замовлення, приватні контакти, дім і банка.
alter table public.quests add column if not exists deadline date;
alter table public.quests add column if not exists price_uah int check (price_uah between 0 and 1000000);
alter table public.quests add column if not exists agreed_uah int check (agreed_uah between 0 and 1000000);
alter table public.quests add column if not exists paid_at timestamptz;
alter table public.quests drop constraint if exists quests_status_check;
alter table public.quests add constraint quests_status_check check (status in ('proposed', 'approved', 'active', 'done'));
drop policy if exists quests_guest_add on public.quests;
create policy quests_guest_add on public.quests for insert to anon, authenticated
with check (
  guest = true and status = 'proposed' and xp = 0 and done_at is null and paid_at is null and agreed_uah is null
  and not jsonb_path_exists(steps, '$[*] ? (@.d == true)')
);
create table if not exists public.quest_contacts (
  quest_id uuid primary key references public.quests(id) on delete cascade,
  contact text not null check (char_length(contact) between 1 and 120),
  created_at timestamptz not null default now()
);
alter table public.quest_contacts enable row level security;
drop policy if exists contacts_add on public.quest_contacts;
create policy contacts_add on public.quest_contacts for insert to anon, authenticated
with check (exists (select 1 from public.quests q where q.id = quest_id and q.guest and q.status = 'proposed'));
drop policy if exists contacts_owner_read on public.quest_contacts;
create policy contacts_owner_read on public.quest_contacts for select to authenticated using (public.is_owner());
drop policy if exists contacts_owner_del on public.quest_contacts;
create policy contacts_owner_del on public.quest_contacts for delete to authenticated using (public.is_owner());
grant insert on public.quest_contacts to anon, authenticated;
grant select, delete on public.quest_contacts to authenticated;
alter table public.profile add column if not exists home_lat double precision;
alter table public.profile add column if not exists home_lng double precision;
alter table public.profile add column if not exists home_label text not null default '' check (char_length(home_label) <= 80);
alter table public.profile add column if not exists jar_url text check (jar_url is null or jar_url ~ '^https://send\.monobank\.ua/jar/[A-Za-z0-9]+/?$');
update public.profile set home_lat = 50.4369287, home_lng = 30.5319209, home_label = 'метро Кловська',
  jar_url = 'https://send.monobank.ua/jar/7VUNm1Srb2' where id = 1;
