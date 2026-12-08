-- Run this entire script in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'کاربر',
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  constraint post_has_content check (length(trim(body)) > 0 or image_url is not null)
);
create table if not exists public.likes (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(post_id,user_id)
);
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check(length(trim(body)) > 0 and length(body) <= 1000),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id, coalesce(new.raw_user_meta_data->>'display_name','کاربر'));
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;

create policy "profiles readable by authenticated" on public.profiles for select to authenticated using (true);
create policy "profile owner updates" on public.profiles for update to authenticated using (auth.uid()=id) with check (auth.uid()=id);
create policy "posts readable by authenticated" on public.posts for select to authenticated using (true);
create policy "users create own posts" on public.posts for insert to authenticated with check (auth.uid()=user_id);
create policy "owners update posts" on public.posts for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "owners delete posts" on public.posts for delete to authenticated using (auth.uid()=user_id);
create policy "likes readable by authenticated" on public.likes for select to authenticated using (true);
create policy "users add own likes" on public.likes for insert to authenticated with check (auth.uid()=user_id);
create policy "users remove own likes" on public.likes for delete to authenticated using (auth.uid()=user_id);
create policy "comments readable by authenticated" on public.comments for select to authenticated using (true);
create policy "users add own comments" on public.comments for insert to authenticated with check (auth.uid()=user_id);
create policy "owners delete comments" on public.comments for delete to authenticated using (auth.uid()=user_id);

-- Enable realtime for posts (Dashboard > Database > Replication if needed).
alter publication supabase_realtime add table public.posts;
