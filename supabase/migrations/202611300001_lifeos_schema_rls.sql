-- LifeOS Cloud Schema & Strict Row-Level Security (RLS)
-- Sensitive fields (notes.encrypted_content, transactions.encrypted_note) store E2EE ciphertext blobs only.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  subscription_tier text not null default 'free' check (subscription_tier in ('free', 'pro', 'duo')),
  ai_credits_balance integer not null default 20 check (ai_credits_balance >= 0),
  encryption_salt text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id text primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  hex_color text not null default '#6366F1',
  icon_name text not null default 'planet-outline',
  is_shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'viewer' check (role in ('admin', 'editor', 'viewer')),
  wrapped_workspace_key text,
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table if not exists public.workspace_invites (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  role text not null default 'editor' check (role in ('admin', 'editor', 'viewer')),
  wrapped_workspace_key text not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  due_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notes (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  encrypted_content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  category text not null,
  type text not null default 'expense' check (type in ('expense', 'income')),
  encrypted_note text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.debts (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  principal_cents bigint not null check (principal_cents > 0),
  remaining_cents bigint not null check (remaining_cents >= 0),
  annual_interest_bps integer not null check (annual_interest_bps >= 0),
  term_months integer not null check (term_months > 0),
  emi_cents bigint not null check (emi_cents >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.debt_ledger (
  id text primary key,
  debt_id text not null references public.debts(id) on delete cascade,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  payment_cents bigint not null check (payment_cents > 0),
  principal_paid_cents bigint not null check (principal_paid_cents >= 0),
  interest_paid_cents bigint not null check (interest_paid_cents >= 0),
  paid_at timestamptz not null default now()
);

create table if not exists public.reminders (
  id text primary key,
  workspace_id text not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  rrule_string text,
  next_trigger_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Helper function for strict workspace-scoped RLS
create or replace function public.has_workspace_access(ws_id text, allowed_roles text[] default array['admin','editor','viewer'])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = ws_id and w.owner_id = auth.uid()
  )
  or exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws_id
      and m.user_id = auth.uid()
      and m.role = any(allowed_roles)
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.transactions enable row level security;
alter table public.debts enable row level security;
alter table public.debt_ledger enable row level security;
alter table public.reminders enable row level security;

-- Profiles RLS
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Workspaces RLS
create policy "workspaces_select_member" on public.workspaces
  for select using (public.has_workspace_access(id));
create policy "workspaces_insert_owner" on public.workspaces
  for insert with check (owner_id = auth.uid());
create policy "workspaces_update_admin" on public.workspaces
  for update using (public.has_workspace_access(id, array['admin']));
create policy "workspaces_delete_owner" on public.workspaces
  for delete using (owner_id = auth.uid());

-- Workspace Members & Invites RLS
create policy "members_select_workspace" on public.workspace_members
  for select using (public.has_workspace_access(workspace_id));
create policy "members_manage_admin" on public.workspace_members
  for all using (public.has_workspace_access(workspace_id, array['admin']));

create policy "invites_manage_admin" on public.workspace_invites
  for all using (public.has_workspace_access(workspace_id, array['admin']));

-- Entity Tables RLS (tasks, notes, transactions, debts, debt_ledger, reminders)
create policy "tasks_select_member" on public.tasks
  for select using (public.has_workspace_access(workspace_id));
create policy "tasks_write_editor" on public.tasks
  for all using (public.has_workspace_access(workspace_id, array['admin', 'editor']))
  with check (public.has_workspace_access(workspace_id, array['admin', 'editor']));

create policy "notes_select_member" on public.notes
  for select using (public.has_workspace_access(workspace_id));
create policy "notes_write_editor" on public.notes
  for all using (public.has_workspace_access(workspace_id, array['admin', 'editor']))
  with check (public.has_workspace_access(workspace_id, array['admin', 'editor']));

create policy "transactions_select_member" on public.transactions
  for select using (public.has_workspace_access(workspace_id));
create policy "transactions_write_editor" on public.transactions
  for all using (public.has_workspace_access(workspace_id, array['admin', 'editor']))
  with check (public.has_workspace_access(workspace_id, array['admin', 'editor']));

create policy "debts_select_member" on public.debts
  for select using (public.has_workspace_access(workspace_id));
create policy "debts_write_editor" on public.debts
  for all using (public.has_workspace_access(workspace_id, array['admin', 'editor']))
  with check (public.has_workspace_access(workspace_id, array['admin', 'editor']));

create policy "debt_ledger_select_member" on public.debt_ledger
  for select using (public.has_workspace_access(workspace_id));
create policy "debt_ledger_write_editor" on public.debt_ledger
  for all using (public.has_workspace_access(workspace_id, array['admin', 'editor']))
  with check (public.has_workspace_access(workspace_id, array['admin', 'editor']));

create policy "reminders_select_member" on public.reminders
  for select using (public.has_workspace_access(workspace_id));
create policy "reminders_write_editor" on public.reminders
  for all using (public.has_workspace_access(workspace_id, array['admin', 'editor']))
  with check (public.has_workspace_access(workspace_id, array['admin', 'editor']));

-- Atomic AI credit decrement & refund RPCs (service-role only)
create or replace function public.consume_ai_credit(target_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  update public.profiles
  set ai_credits_balance = ai_credits_balance - 1,
      updated_at = now()
  where id = target_user_id
    and ai_credits_balance > 0
  returning ai_credits_balance into new_balance;

  return new_balance;
end;
$$;

create or replace function public.refund_ai_credit(target_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  update public.profiles
  set ai_credits_balance = ai_credits_balance + 1,
      updated_at = now()
  where id = target_user_id
  returning ai_credits_balance into new_balance;

  return new_balance;
end;
$$;

revoke all on function public.consume_ai_credit(uuid) from public, anon, authenticated;
revoke all on function public.refund_ai_credit(uuid) from public, anon, authenticated;
