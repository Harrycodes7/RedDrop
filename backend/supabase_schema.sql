-- RedDrop Supabase schema
-- Paste this entire file into Supabase SQL Editor and run once.

begin;

-- UUID generator used by default id values.
create extension if not exists pgcrypto;

-- Keep updated_at fresh on row updates.
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- Users
-- ============================================================================
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email varchar(255) unique not null,
  name varchar(255) not null,
  phone varchar(20) not null,
  address text not null,
  password_hash varchar(255) not null,
  role varchar(50) not null default 'donor' check (role in ('donor', 'hospital', 'receiver', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
before update on public.users
for each row
execute function set_updated_at();

-- ============================================================================
-- Donor profiles
-- ============================================================================
create table if not exists public.donor_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  blood_group varchar(5) not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  age integer not null check (age > 0),
  last_donation_date timestamptz,
  total_donations integer not null default 0 check (total_donations >= 0),
  is_eligible boolean not null default true,
  health_conditions text,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_donor_profiles_updated_at on public.donor_profiles;
create trigger trg_donor_profiles_updated_at
before update on public.donor_profiles
for each row
execute function set_updated_at();

-- ============================================================================
-- Hospital profiles
-- ============================================================================
create table if not exists public.hospital_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  hospital_name varchar(255) not null,
  license_id varchar(100) not null unique,
  bed_count integer not null default 0 check (bed_count >= 0),
  verified boolean not null default false,
  emergency_contact varchar(255) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_hospital_profiles_updated_at on public.hospital_profiles;
create trigger trg_hospital_profiles_updated_at
before update on public.hospital_profiles
for each row
execute function set_updated_at();

-- ============================================================================
-- Blood inventory
-- ============================================================================
create table if not exists public.blood_inventory (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospital_profiles(id) on delete cascade,
  blood_group varchar(5) not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_available integer not null default 0 check (units_available >= 0),
  units_reserved integer not null default 0 check (units_reserved >= 0),
  expiry_date timestamptz not null,
  status varchar(50) not null default 'sufficient' check (status in ('sufficient', 'low', 'critical', 'available', 'reserved', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_blood_inventory_updated_at on public.blood_inventory;
create trigger trg_blood_inventory_updated_at
before update on public.blood_inventory
for each row
execute function set_updated_at();

-- ============================================================================
-- Blood requests
-- ============================================================================
create table if not exists public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospital_profiles(id) on delete cascade,
  blood_group varchar(5) not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_needed integer not null check (units_needed > 0),
  urgency varchar(50) not null check (urgency in ('low', 'medium', 'high', 'critical', 'routine', 'urgent', 'emergency')),
  patient_info text not null,
  reason text not null,
  status varchar(50) not null default 'pending' check (status in ('pending', 'approved', 'in_progress', 'completed', 'cancelled')),
  matched_donor_count integer not null default 0 check (matched_donor_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_blood_requests_updated_at on public.blood_requests;
create trigger trg_blood_requests_updated_at
before update on public.blood_requests
for each row
execute function set_updated_at();

-- ============================================================================
-- Blood donations
-- ============================================================================
create table if not exists public.blood_donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.donor_profiles(id) on delete cascade,
  hospital_id uuid not null references public.hospital_profiles(id) on delete cascade,
  blood_group varchar(5) not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_donated numeric(5,2) not null check (units_donated > 0),
  donation_date timestamptz not null,
  status varchar(50) not null default 'completed' check (status in ('completed', 'pending_screening')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_blood_donations_updated_at on public.blood_donations;
create trigger trg_blood_donations_updated_at
before update on public.blood_donations
for each row
execute function set_updated_at();

-- ============================================================================
-- Emergency alerts
-- ============================================================================
create table if not exists public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospital_profiles(id) on delete cascade,
  blood_group varchar(5) not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_needed integer not null check (units_needed > 0),
  priority_level integer not null default 3 check (priority_level between 1 and 5),
  message text not null,
  status varchar(50) not null default 'active' check (status in ('active', 'fulfilled', 'cancelled')),
  nearest_donors text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_emergency_alerts_updated_at on public.emergency_alerts;
create trigger trg_emergency_alerts_updated_at
before update on public.emergency_alerts
for each row
execute function set_updated_at();

-- ============================================================================
-- Blood donation events
-- ============================================================================
create table if not exists public.blood_events (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospital_profiles(id) on delete cascade,
  title varchar(255) not null,
  event_date timestamptz not null,
  location text not null,
  description text not null,
  expected_donors integer not null default 0 check (expected_donors >= 0),
  registered_donors integer not null default 0 check (registered_donors >= 0),
  status varchar(50) not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_blood_events_updated_at on public.blood_events;
create trigger trg_blood_events_updated_at
before update on public.blood_events
for each row
execute function set_updated_at();

-- ============================================================================
-- Blood event registrations
-- Stores a snapshot of the registered user's information for hospital/admin views.
-- ============================================================================
create table if not exists public.blood_event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.blood_events(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  user_name varchar(255) not null,
  user_email varchar(255) not null,
  user_phone varchar(20) not null,
  user_address text not null,
  user_role varchar(50) not null default 'donor',
  blood_group varchar(5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(event_id, user_id)
);

alter table public.blood_event_registrations add column if not exists donated boolean not null default false;
alter table public.blood_event_registrations add column if not exists donated_units numeric(5,2) not null default 0;
alter table public.blood_event_registrations add column if not exists donation_marked_at timestamptz;

drop trigger if exists trg_blood_event_registrations_updated_at on public.blood_event_registrations;
create trigger trg_blood_event_registrations_updated_at
before update on public.blood_event_registrations
for each row
execute function set_updated_at();

-- ============================================================================
-- Indexes
-- ============================================================================
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_users_role on public.users(role);
create index if not exists idx_donor_profiles_blood_group on public.donor_profiles(blood_group);
create index if not exists idx_hospital_profiles_verified on public.hospital_profiles(verified);
create index if not exists idx_blood_inventory_hospital_blood on public.blood_inventory(hospital_id, blood_group);
create index if not exists idx_blood_requests_status on public.blood_requests(status);
create index if not exists idx_blood_requests_hospital_created on public.blood_requests(hospital_id, created_at desc);
create index if not exists idx_blood_donations_donor_date on public.blood_donations(donor_id, donation_date desc);
create index if not exists idx_emergency_alerts_status on public.emergency_alerts(status);
create index if not exists idx_emergency_alerts_blood_group on public.emergency_alerts(blood_group);
create index if not exists idx_blood_events_status_date on public.blood_events(status, event_date);
create index if not exists idx_blood_events_hospital on public.blood_events(hospital_id);
create index if not exists idx_blood_event_registrations_event on public.blood_event_registrations(event_id);
create index if not exists idx_blood_event_registrations_user on public.blood_event_registrations(user_id);

-- ============================================================================
-- Dev-mode policy settings
-- NOTE: Backend currently uses Supabase anon key for table operations.
-- For local development, disabling RLS avoids policy errors.
-- ============================================================================
alter table public.users disable row level security;
alter table public.donor_profiles disable row level security;
alter table public.hospital_profiles disable row level security;
alter table public.blood_inventory disable row level security;
alter table public.blood_requests disable row level security;
alter table public.blood_donations disable row level security;
alter table public.emergency_alerts disable row level security;
alter table public.blood_events disable row level security;
alter table public.blood_event_registrations disable row level security;

commit;
