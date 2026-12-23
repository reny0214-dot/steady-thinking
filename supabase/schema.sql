-- ============================================================
-- Steady Thinking · Supabase 스키마
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 Run.
-- 여러 번 실행해도 안전하게 작성했습니다.
-- ============================================================

-- 1) 관리자 목록 -------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
-- admins 테이블은 아무도 직접 읽거나 쓰지 못합니다 (정책 없음). 아래 is_admin()으로만 확인.

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
-- 보안 정책(RLS)이 이 함수를 부르므로 방문자(anon)도 실행할 수 있어야 한다. 그 밖의 역할에는 주지 않는다.
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) 게시글 (4개 게시판 공용) ------------------------------------
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  board       text not null check (board in ('about', 'column', 'picks', 'moments')),
  title       text not null check (char_length(title) between 1 and 200),
  summary     text check (char_length(summary) <= 400),
  body        text default '' check (char_length(body) <= 100000),
  cover_url   text check (char_length(cover_url) <= 1000),
  link_url    text check (char_length(link_url) <= 1000),
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists posts_board_created_idx on public.posts (board, created_at desc);
alter table public.posts enable row level security;

drop policy if exists "posts: 누구나 공개 글 읽기" on public.posts;
create policy "posts: 누구나 공개 글 읽기" on public.posts
  for select using (published or public.is_admin());

drop policy if exists "posts: 관리자만 작성" on public.posts;
create policy "posts: 관리자만 작성" on public.posts
  for insert with check (public.is_admin());

drop policy if exists "posts: 관리자만 수정" on public.posts;
create policy "posts: 관리자만 수정" on public.posts
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "posts: 관리자만 삭제" on public.posts;
create policy "posts: 관리자만 삭제" on public.posts
  for delete using (public.is_admin());

-- 3) 문의 (누구나 로그인 없이 남기기, 관리자만 읽기) -------------
create table if not exists public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text check (char_length(name) <= 40),
  contact     text check (char_length(contact) <= 120),
  message     text not null check (char_length(message) between 2 and 3000),
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.inquiries enable row level security;

drop policy if exists "inquiries: 누구나 남기기" on public.inquiries;
create policy "inquiries: 누구나 남기기" on public.inquiries
  for insert to anon, authenticated with check (is_read = false);

drop policy if exists "inquiries: 관리자만 읽기" on public.inquiries;
create policy "inquiries: 관리자만 읽기" on public.inquiries
  for select using (public.is_admin());

drop policy if exists "inquiries: 관리자만 수정" on public.inquiries;
create policy "inquiries: 관리자만 수정" on public.inquiries
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "inquiries: 관리자만 삭제" on public.inquiries;
create policy "inquiries: 관리자만 삭제" on public.inquiries
  for delete using (public.is_admin());

-- 도배 방지: 같은 내용이 10분 안에 다시 들어오거나, 1분에 10건·하루 300건을 넘으면 거절
create or replace function public.inquiries_guard()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from public.inquiries
             where message = new.message and created_at > now() - interval '10 minutes') then
    raise exception '같은 내용이 이미 접수되었습니다.';
  end if;
  if (select count(*) from public.inquiries where created_at > now() - interval '1 minute') >= 10 then
    raise exception '잠시 후 다시 시도해 주세요.';
  end if;
  if (select count(*) from public.inquiries where created_at > now() - interval '1 day') >= 300 then
    raise exception '오늘은 문의가 많아 접수를 잠시 멈췄습니다. 내일 다시 남겨 주세요.';
  end if;
  return new;
end $$;
-- 트리거 전용 함수다. 주소로 직접 부를 수 없게 실행 권한을 거둔다.
revoke execute on function public.inquiries_guard() from public, anon, authenticated;
drop trigger if exists inquiries_guard on public.inquiries;
create trigger inquiries_guard before insert on public.inquiries
  for each row execute function public.inquiries_guard();

-- 4) 방문자 수 (날짜별 합계, 한국 시간 기준) ---------------------
create table if not exists public.visits (
  day    date primary key,
  count  integer not null default 0
);
alter table public.visits enable row level security;

drop policy if exists "visits: 관리자만 읽기" on public.visits;
create policy "visits: 관리자만 읽기" on public.visits
  for select using (public.is_admin());

-- 방문 기록 + 오늘/누적 반환 (방문자는 이 함수로만 숫자를 올릴 수 있음)
create or replace function public.track_visit()
returns json language plpgsql security definer set search_path = public
as $$
declare d date := (now() at time zone 'Asia/Seoul')::date;
begin
  insert into public.visits(day, count) values (d, 1)
  on conflict (day) do update set count = public.visits.count + 1;
  return public.visit_stats();
end $$;

create or replace function public.visit_stats()
returns json language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'today', coalesce((select count from public.visits
                       where day = (now() at time zone 'Asia/Seoul')::date), 0),
    'total', coalesce((select sum(count) from public.visits), 0)
  );
$$;
revoke execute on function public.track_visit() from public;
revoke execute on function public.visit_stats() from public;
grant execute on function public.track_visit() to anon, authenticated;
grant execute on function public.visit_stats() to anon, authenticated;

-- 5) 이미지 저장소 (공개 읽기, 관리자만 올리기) -----------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

-- 사진 주소를 아는 사람은 누구나 볼 수 있다(공개 버킷). 아래 정책은 목록 보기·올리기·지우기를 관리자로 제한한다.
drop policy if exists "media: 관리자만 목록 보기" on storage.objects;
create policy "media: 관리자만 목록 보기" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_admin());

drop policy if exists "media: 관리자만 올리기" on storage.objects;
create policy "media: 관리자만 올리기" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media: 관리자만 수정" on storage.objects;
create policy "media: 관리자만 수정" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());

drop policy if exists "media: 관리자만 삭제" on storage.objects;
create policy "media: 관리자만 삭제" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ============================================================
-- 6) 마지막 단계: 관리자 등록
--    Authentication > Users 에서 내 계정을 만든 뒤(Auto Confirm 체크), 아래 이메일을 바꿔 실행하세요.
--    계정을 지우고 다시 만들었을 때도 이 줄을 다시 실행해야 관리자가 됩니다.
-- ============================================================
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
