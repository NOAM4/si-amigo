-- SI AMIGO – Supabase schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  bio text,
  avatar_url text,
  updated_at timestamptz default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin','editor')),
  created_at timestamptz default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null,
  project_date date not null,
  project_url text,
  image_url text,
  published boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  media_type text not null check (media_type in ('image','video')),
  url text not null,
  thumbnail_url text,
  published boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  created_at timestamptz default now()
);

create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  created_at timestamptz default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  content text not null,
  image_url text,
  published boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists public.article_comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  page text not null,
  viewed_at timestamptz default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.projects enable row level security;
alter table public.media enable row level security;
alter table public.contact_messages enable row level security;
alter table public.social_links enable row level security;
alter table public.articles enable row level security;
alter table public.article_comments enable row level security;
alter table public.page_views enable row level security;

create policy "profiles own read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "profiles own update" on public.profiles for update using (auth.uid() = id);
create policy "profiles own insert" on public.profiles for insert with check (auth.uid() = id);
create policy "admin users own read" on public.admin_users for select using (auth.uid() = user_id);

create policy "projects public read" on public.projects for select using (published or public.is_admin());
create policy "projects admin write" on public.projects for all using (public.is_admin()) with check (public.is_admin());
create policy "media public read" on public.media for select using (published or public.is_admin());
create policy "media admin write" on public.media for all using (public.is_admin()) with check (public.is_admin());
create policy "links public read" on public.social_links for select using (true);
create policy "links admin write" on public.social_links for all using (public.is_admin()) with check (public.is_admin());
create policy "articles public read" on public.articles for select using (published or public.is_admin());
create policy "articles admin write" on public.articles for all using (public.is_admin()) with check (public.is_admin());
create policy "comments public read" on public.article_comments for select using (true);
create policy "comments auth insert" on public.article_comments for insert with check (auth.uid() = user_id);
create policy "comments own delete" on public.article_comments for delete using (auth.uid() = user_id or public.is_admin());
create policy "messages admin read" on public.contact_messages for select using (public.is_admin());
create policy "messages admin delete" on public.contact_messages for delete using (public.is_admin());
create policy "views public insert" on public.page_views for insert with check (true);
create policy "views admin read" on public.page_views for select using (public.is_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,3145728,array['image/jpeg','image/png','image/webp']),
       ('media','media',true,10485760,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "avatars public read" on storage.objects for select using (bucket_id='avatars');
create policy "avatars own upload" on storage.objects for insert with check (bucket_id='avatars' and auth.uid()::text=(storage.foldername(name))[1]);
create policy "media public read" on storage.objects for select using (bucket_id='media');
create policy "media admin upload" on storage.objects for insert with check (bucket_id='media' and public.is_admin());
create policy "media admin delete" on storage.objects for delete using (bucket_id='media' and public.is_admin());

-- Insert the first administrator after creating the account:
-- insert into public.admin_users(user_id, role) values ('AUTH_USER_UUID','admin');
