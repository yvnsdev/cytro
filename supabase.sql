create extension if not exists "pgcrypto";

create table if not exists whatsapp_leads (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  name text,
  company text,
  service text,
  message text,
  budget text,
  urgency text,
  status text default 'nuevo',
  last_step text default 'inicio',
  summary text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  direction text not null,
  message text not null,
  created_at timestamp with time zone default now()
);

create index if not exists whatsapp_leads_phone_created_at_idx
  on whatsapp_leads (phone, created_at desc);

create index if not exists whatsapp_messages_phone_created_at_idx
  on whatsapp_messages (phone, created_at desc);
