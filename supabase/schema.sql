-- Схема базы для приложения. Выполните целиком в Supabase: SQL Editor → New query → Run.
-- Скрипт можно запускать повторно: он не удаляет данные и не создаёт дубликатов.
-- Подробная инструкция — в docs/BACKEND.md.

-- ───────────── Профили ─────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: читать могут все вошедшие" on public.profiles;
create policy "profiles: читать могут все вошедшие" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles: менять можно только свой" on public.profiles;
create policy "profiles: менять можно только свой" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Профиль создаётся сам при регистрации; имя берётся из options.data.name в signUp
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Чаты ─────────────

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_members (
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists messages_chat_time on public.messages (chat_id, created_at);
create index if not exists chat_members_user on public.chat_members (user_id);

alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;

-- Проверка членства вынесена в функцию security definer, чтобы правила не ссылались сами на себя
create or replace function public.is_member(p_chat_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chat_members m where m.chat_id = p_chat_id and m.user_id = auth.uid()
  );
$$;

drop policy if exists "chats: видны участникам" on public.chats;
create policy "chats: видны участникам" on public.chats
  for select to authenticated using (public.is_member(id));

drop policy if exists "chat_members: видны участникам чата" on public.chat_members;
create policy "chat_members: видны участникам чата" on public.chat_members
  for select to authenticated using (public.is_member(chat_id));

drop policy if exists "messages: читают участники" on public.messages;
create policy "messages: читают участники" on public.messages
  for select to authenticated using (public.is_member(chat_id));

drop policy if exists "messages: пишут участники от своего имени" on public.messages;
create policy "messages: пишут участники от своего имени" on public.messages
  for insert to authenticated with check (sender_id = auth.uid() and public.is_member(chat_id));

-- Создать чат и сразу добавить участников. Вызывается из приложения: rpc('create_chat', { p_title }).
create or replace function public.create_chat(p_title text, p_members uuid[] default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  insert into public.chats (title, created_by) values (p_title, auth.uid()) returning id into v_id;
  insert into public.chat_members (chat_id, user_id)
  select v_id, u from unnest(array_append(p_members, auth.uid())) as u
  on conflict do nothing;
  return v_id;
end;
$$;

-- Список моих чатов с последним сообщением и числом непрочитанных
create or replace function public.my_chats()
returns table (id uuid, title text, last_text text, last_at timestamptz, unread integer)
language sql stable security definer set search_path = '' as $$
  select
    c.id,
    c.title,
    last.text,
    coalesce(last.created_at, c.created_at),
    (
      select count(*)::integer from public.messages x
      where x.chat_id = c.id and x.sender_id <> auth.uid() and x.created_at > m.last_read_at
    )
  from public.chat_members m
  join public.chats c on c.id = m.chat_id
  left join lateral (
    select y.text, y.created_at from public.messages y
    where y.chat_id = c.id order by y.created_at desc limit 1
  ) last on true
  where m.user_id = auth.uid()
  order by coalesce(last.created_at, c.created_at) desc;
$$;

create or replace function public.mark_read(p_chat_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.chat_members set last_read_at = now()
  where chat_id = p_chat_id and user_id = auth.uid();
$$;

-- Новые сообщения приходят в приложение мгновенно через Realtime
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;

-- ───────────── Заказы ─────────────

create sequence if not exists public.order_number_seq start 10001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default nextval('public.order_number_seq')::text,
  user_id uuid not null references auth.users (id) on delete cascade,
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  total numeric(12, 2) not null check (total >= 0),
  payment text not null default '',
  status text not null default 'paid' check (status in ('paid', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists orders_user_time on public.orders (user_id, created_at desc);

alter table public.orders enable row level security;

drop policy if exists "orders: видны владельцу" on public.orders;
create policy "orders: видны владельцу" on public.orders
  for select to authenticated using (user_id = auth.uid());

-- ВНИМАНИЕ: пока оплата имитируется, заказ создаёт само приложение. В настоящем магазине эту политику
-- нужно убрать, а заказы создавать на сервере (Edge Function) после подтверждения от платёжной системы,
-- и сумму считать там же по ценам из базы, а не по тому, что прислал телефон.
drop policy if exists "orders: создаёт владелец" on public.orders;
create policy "orders: создаёт владелец" on public.orders
  for insert to authenticated with check (user_id = auth.uid() and status = 'paid');

create or replace function public.cancel_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled'
  where id = p_order_id and user_id = auth.uid() and status = 'paid';
  if not found then
    raise exception 'Отменить можно только свой заказ, который ещё не отправлен';
  end if;
end;
$$;

-- ───────────── Удаление аккаунта ─────────────

-- Требование App Store: пользователь удаляет аккаунт сам. Каскад удалит профиль, сообщения и заказы.
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- Функции доступны только вошедшим пользователям
revoke execute on function public.create_chat(text, uuid[]) from public, anon;
revoke execute on function public.my_chats() from public, anon;
revoke execute on function public.mark_read(uuid) from public, anon;
revoke execute on function public.cancel_order(uuid) from public, anon;
revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.create_chat(text, uuid[]) to authenticated;
grant execute on function public.my_chats() to authenticated;
grant execute on function public.mark_read(uuid) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;
grant execute on function public.delete_own_account() to authenticated;
