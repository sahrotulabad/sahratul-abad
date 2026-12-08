-- SAHRATUL ABAD: skema awal PostgreSQL untuk Supabase
-- Jalankan di Supabase SQL Editor. Aktifkan RLS dan jangan pernah menaruh service_role key di aplikasi.

create extension if not exists pgcrypto;

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin','teacher','guardian')),
  unit_id uuid references public.units(id),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  student_number text,
  full_name text not null,
  class_name text,
  guardian_profile_id uuid references public.profiles(id),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  full_name text not null,
  phone text,
  subject text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  student_id uuid not null references public.students(id),
  attendance_date date not null default current_date,
  status text not null check (status in ('hadir','izin','sakit','alpa')),
  note text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(student_id, attendance_date)
);

create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  student_id uuid not null references public.students(id),
  subject text not null,
  assessment_name text not null,
  score numeric(5,2) not null check (score >= 0 and score <= 100),
  term text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  transaction_date date not null default current_date,
  transaction_type text not null check (transaction_type in ('pemasukan','pengeluaran')),
  category text not null,
  description text,
  amount bigint not null check (amount > 0),
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  donor_name text not null,
  donation_type text not null default 'uang',
  amount bigint,
  item_description text,
  donation_date date not null default current_date,
  note text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id),
  title text not null,
  body text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Helper: profil pengguna yang sedang login
create or replace function public.current_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.current_unit()
returns uuid language sql stable security definer set search_path = public
as $$ select unit_id from public.profiles where id = auth.uid() $$;

-- RLS: semua pengguna hanya dapat melihat data unit yang ditetapkan pada profil.
alter table public.units enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.attendance enable row level security;
alter table public.grades enable row level security;
alter table public.finance_transactions enable row level security;
alter table public.donations enable row level security;
alter table public.announcements enable row level security;

create policy "unit members read own unit" on public.units for select
using (id = public.current_unit());

create policy "users read own profile" on public.profiles for select
using (id = auth.uid() or (unit_id = public.current_unit() and public.current_role() = 'admin'));

create policy "admins manage profiles in unit" on public.profiles for all
using (public.current_role() = 'admin' and unit_id = public.current_unit())
with check (public.current_role() = 'admin' and unit_id = public.current_unit());

create policy "unit read students" on public.students for select
using (unit_id = public.current_unit() and (
  public.current_role() in ('admin','teacher') or guardian_profile_id = auth.uid()
));
create policy "admin teacher manage students" on public.students for all
using (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'))
with check (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'));

create policy "unit read teachers" on public.teachers for select
using (unit_id = public.current_unit());
create policy "admin manage teachers" on public.teachers for all
using (unit_id = public.current_unit() and public.current_role() = 'admin')
with check (unit_id = public.current_unit() and public.current_role() = 'admin');

create policy "attendance read by role" on public.attendance for select
using (unit_id = public.current_unit() and (
 public.current_role() in ('admin','teacher') or
 exists(select 1 from public.students s where s.id=student_id and s.guardian_profile_id=auth.uid())
));
create policy "admin teacher record attendance" on public.attendance for all
using (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'))
with check (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'));

create policy "grades read by role" on public.grades for select
using (unit_id = public.current_unit() and (
 public.current_role() in ('admin','teacher') or
 exists(select 1 from public.students s where s.id=student_id and s.guardian_profile_id=auth.uid())
));
create policy "admin teacher manage grades" on public.grades for all
using (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'))
with check (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'));

create policy "admin finance read" on public.finance_transactions for select
using (unit_id = public.current_unit() and public.current_role() = 'admin');
create policy "admin finance manage" on public.finance_transactions for all
using (unit_id = public.current_unit() and public.current_role() = 'admin')
with check (unit_id = public.current_unit() and public.current_role() = 'admin');

create policy "admin donation manage" on public.donations for all
using (unit_id = public.current_unit() and public.current_role() = 'admin')
with check (unit_id = public.current_unit() and public.current_role() = 'admin');
create policy "unit members read announcements" on public.announcements for select
using (unit_id = public.current_unit());
create policy "admin teacher publish announcements" on public.announcements for insert
with check (unit_id = public.current_unit() and public.current_role() in ('admin','teacher'));
create policy "admin manage announcements" on public.announcements for update
using (unit_id = public.current_unit() and public.current_role() = 'admin')
with check (unit_id = public.current_unit() and public.current_role() = 'admin');

-- Data unit pertama. Jalankan sekali saja.
insert into public.units (name,address)
select 'Diniyah Islamiyah Sahratul Abad',
       'Dusun Repok Pancor, Desa Sigerongan, Kecamatan Lingsar, Kabupaten Lombok Barat'
where not exists (select 1 from public.units where name='Diniyah Islamiyah Sahratul Abad');
