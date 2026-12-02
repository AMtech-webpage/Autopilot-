-- AUTOPILOT AI — Core Platform, Integrations Centre, AI Gateway, CRM, Marketplace & Governance Schema
-- Run in Supabase SQL Editor or via Supabase CLI migrations after 20261201_subscriptions_billing.sql.

create extension if not exists pgcrypto;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 0. User Profiles (idempotent creation + extension columns + auth signup trigger)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role_title text,
  avatar_url text,
  timezone text not null default 'UTC',
  language text not null default 'en',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any already-registered auth.users rows
insert into public.profiles (id, email, full_name)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u
on conflict (id) do nothing;

-- 1. User Onboarding Responses
create table if not exists public.user_onboarding_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  primary_use text[] not null default '{}',
  primary_use_custom text,
  role_category text not null default 'freelancer',
  services_provided text[] not null default '{}',
  services_custom text,
  current_apps text[] not null default '{}',
  current_apps_custom text,
  repetitive_tasks text[] not null default '{}',
  repetitive_tasks_custom text,
  desired_responsibilities text[] not null default '{}',
  desired_responsibilities_custom text,
  client_project_volume text not null default '1-5',
  productivity_challenges text[] not null default '{}',
  productivity_challenges_custom text,
  recommended_agents text[] not null default '{}',
  recommended_integrations text[] not null default '{}',
  skipped boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Client CRM
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  company text,
  role_title text,
  status text not null default 'active' check (status in ('lead', 'active', 'retainer', 'paused', 'archived')),
  preferred_channel text not null default 'email',
  associated_projects jsonb not null default '[]'::jsonb,
  follow_up_date date,
  follow_up_note text,
  notes text,
  last_contact_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.client_communications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  channel text not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  subject text,
  summary text not null,
  external_thread_ref text,
  verified_match boolean not null default false,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 3. AI Workforce Marketplace (Installed Agents)
create table if not exists public.installed_agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  agent_slug text not null,
  agent_name text not null,
  category text not null,
  is_active boolean not null default false,
  approval_mode text not null default 'require_approval' check (approval_mode in ('require_approval', 'draft_only', 'autonomous_low_risk')),
  granted_permissions text[] not null default '{}',
  configuration jsonb not null default '{}'::jsonb,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, agent_slug)
);

-- 4. Natural-Language Workflows
create table if not exists public.workflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  natural_language_prompt text not null,
  trigger_config jsonb not null default '{}'::jsonb,
  nodes jsonb not null default '[]'::jsonb,
  required_integrations text[] not null default '{}',
  missing_permissions text[] not null default '{}',
  status text not null default 'draft_pending_approval' check (status in ('draft_pending_approval', 'approved_active', 'paused')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. AUTOPILOT LAB Feature Requests & Voting
create table if not exists public.feature_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  request_type text not null check (request_type in ('ai_capability', 'integration', 'automation', 'problem_report')),
  title text not null,
  description text not null,
  attachment_name text,
  attachment_size_bytes integer,
  status text not null default 'received' check (status in ('received', 'under_review', 'planned', 'in_development', 'testing', 'released', 'declined')),
  is_public boolean not null default true,
  votes_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.feature_request_votes (
  id uuid primary key default gen_random_uuid(),
  feature_request_id uuid not null references public.feature_requests (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (feature_request_id, user_id)
);

-- 6. Notifications & Preferences
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (
    category in (
      'new_message',
      'automation_failure',
      'pending_approval',
      'upcoming_deadline',
      'integration_disconnected',
      'ai_credit_warning',
      'billing',
      'recommendation'
    )
  ),
  title text not null,
  body text not null,
  action_route text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  new_message boolean not null default true,
  automation_failure boolean not null default true,
  pending_approval boolean not null default true,
  upcoming_deadline boolean not null default true,
  integration_disconnected boolean not null default true,
  ai_credit_warning boolean not null default true,
  billing boolean not null default true,
  recommendation boolean not null default true,
  email_digest_frequency text not null default 'daily' check (email_digest_frequency in ('realtime', 'daily', 'weekly', 'off')),
  updated_at timestamptz not null default now()
);

-- 7. Team & Workspace Management
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  member_user_id uuid references auth.users (id) on delete set null,
  workspace_name text not null default 'Primary Workspace',
  member_email text not null,
  member_name text not null,
  role text not null default 'member' check (role in ('owner', 'admin', 'editor', 'viewer', 'member')),
  permissions jsonb not null default '{"manage_clients":true,"run_workflows":true,"manage_integrations":false,"manage_billing":false}'::jsonb,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  invited_email text not null,
  role text not null default 'member' check (role in ('admin', 'editor', 'viewer', 'member')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

-- 8. Integrations Centre & Granular Permissions
create table if not exists public.integration_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform_slug text not null,
  platform_name text not null,
  account_label text,
  external_account_id text,
  connection_mode text not null default 'oauth2' check (connection_mode in ('oauth2', 'api_key', 'webhook')),
  status text not null default 'not_connected' check (
    status in (
      'connected',
      'not_connected',
      'requires_configuration',
      'awaiting_approval',
      'permission_missing',
      'expired',
      'disconnected',
      'temporarily_unavailable'
    )
  ),
  granted_scopes text[] not null default '{}',
  enabled_capabilities text[] not null default '{}',
  last_checked_at timestamptz,
  last_error text,
  consent_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform_slug)
);

create table if not exists public.integration_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  integration_account_id uuid not null references public.integration_accounts (id) on delete cascade,
  capability_key text not null,
  capability_label text not null,
  required_scope text not null,
  is_granted boolean not null default false,
  is_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (integration_account_id, capability_key)
);

-- 9. AI Providers, Encrypted Credentials (SERVER-ONLY), Central AI Gateway & Budgets
create table if not exists public.ai_provider_configs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider_slug text not null check (provider_slug in ('gemini', 'openai', 'groq', 'anthropic', 'deepgram')),
  display_name text not null,
  selected_model text not null,
  status text not null default 'not_configured' check (
    status in ('connected', 'not_configured', 'requires_configuration', 'invalid_key', 'temporarily_unavailable')
  ),
  has_api_key boolean not null default false,
  key_fingerprint text,
  is_enabled boolean not null default true,
  allow_as_fallback boolean not null default false,
  task_routing jsonb not null default '{}'::jsonb,
  last_verified_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider_slug)
);

-- CRITICAL SECURITY: Never allow client SELECT/INSERT/UPDATE/DELETE on encrypted_provider_credentials.
-- Only Supabase Edge Functions using SUPABASE_SERVICE_ROLE_KEY may read/write encrypted secrets.
create table if not exists public.encrypted_provider_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  credential_type text not null check (credential_type in ('ai_api_key', 'oauth_tokens')),
  provider_slug text not null,
  ciphertext_b64 text not null,
  iv_b64 text not null,
  key_version text not null default 'v1',
  fingerprint text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, credential_type, provider_slug)
);

create table if not exists public.ai_usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider_slug text not null,
  model_id text not null,
  task_type text not null,
  agent_slug text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  credits_consumed integer not null default 0,
  estimated_cost_usd numeric(10, 6) not null default 0,
  recorded_at timestamptz not null default now()
);

create table if not exists public.ai_request_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider_slug text not null,
  model_id text not null,
  task_type text not null,
  status text not null check (status in ('success', 'rate_limited', 'failed', 'blocked_by_limit')),
  latency_ms integer,
  used_fallback boolean not null default false,
  error_message text,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_spending_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  monthly_budget_usd numeric(10, 2) not null default 25.00,
  alert_threshold_percent integer not null default 80 check (alert_threshold_percent between 10 and 100),
  per_agent_daily_credit_limit integer not null default 200,
  allowed_providers text[] not null default array['gemini', 'groq']::text[],
  allow_paid_fallback boolean not null default false,
  auto_pause_on_limit boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 10. Support Tickets & Account Deletion Requests
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ticket_type text not null check (ticket_type in ('support', 'bug_report')),
  subject text not null,
  category text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text,
  status text not null default 'pending_review' check (status in ('pending_review', 'cancelled', 'completed')),
  requested_at timestamptz not null default now()
);

-- Profile extension columns (safe idempotent additions if profiles exists)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'profiles') then
    alter table public.profiles add column if not exists onboarding_completed boolean not null default false;
    alter table public.profiles add column if not exists timezone text not null default 'UTC';
    alter table public.profiles add column if not exists language text not null default 'en';
    alter table public.profiles add column if not exists avatar_url text;
    alter table public.profiles add column if not exists role_title text;
  end if;
end $$;

-- Triggers for updated_at
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'user_onboarding_responses',
    'clients',
    'installed_agents',
    'workflows',
    'feature_requests',
    'notification_preferences',
    'workspace_members',
    'integration_accounts',
    'integration_permissions',
    'ai_provider_configs',
    'encrypted_provider_credentials',
    'workspace_spending_limits'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();', tbl, tbl);
  end loop;
end $$;

-- Enable Row Level Security on all tables
alter table public.user_onboarding_responses enable row level security;
alter table public.clients enable row level security;
alter table public.client_communications enable row level security;
alter table public.installed_agents enable row level security;
alter table public.workflows enable row level security;
alter table public.feature_requests enable row level security;
alter table public.feature_request_votes enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;
alter table public.integration_accounts enable row level security;
alter table public.integration_permissions enable row level security;
alter table public.ai_provider_configs enable row level security;
alter table public.encrypted_provider_credentials enable row level security;
alter table public.ai_usage_records enable row level security;
alter table public.ai_request_logs enable row level security;
alter table public.workspace_spending_limits enable row level security;
alter table public.support_tickets enable row level security;
alter table public.account_deletion_requests enable row level security;

-- RLS Policies (strict ownership per authenticated user)
drop policy if exists "Users manage own onboarding" on public.user_onboarding_responses;
create policy "Users manage own onboarding" on public.user_onboarding_responses
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own clients" on public.clients;
create policy "Users manage own clients" on public.clients
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own client communications" on public.client_communications;
create policy "Users manage own client communications" on public.client_communications
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own installed agents" on public.installed_agents;
create policy "Users manage own installed agents" on public.installed_agents
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own workflows" on public.workflows;
create policy "Users manage own workflows" on public.workflows
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users read public or own feature requests" on public.feature_requests;
create policy "Users read public or own feature requests" on public.feature_requests
  for select to authenticated using (is_public = true or auth.uid() = user_id);

drop policy if exists "Users create own feature requests" on public.feature_requests;
create policy "Users create own feature requests" on public.feature_requests
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update own feature requests" on public.feature_requests;
create policy "Users update own feature requests" on public.feature_requests
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own votes" on public.feature_request_votes;
create policy "Users manage own votes" on public.feature_request_votes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own notifications" on public.notifications;
create policy "Users manage own notifications" on public.notifications
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own notification preferences" on public.notification_preferences;
create policy "Users manage own notification preferences" on public.notification_preferences
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Owners manage workspace members" on public.workspace_members;
create policy "Owners manage workspace members" on public.workspace_members
  for all to authenticated using (auth.uid() = owner_user_id or auth.uid() = member_user_id)
  with check (auth.uid() = owner_user_id);

drop policy if exists "Owners manage workspace invitations" on public.workspace_invitations;
create policy "Owners manage workspace invitations" on public.workspace_invitations
  for all to authenticated using (auth.uid() = owner_user_id) with check (auth.uid() = owner_user_id);

drop policy if exists "Users manage own integration accounts" on public.integration_accounts;
create policy "Users manage own integration accounts" on public.integration_accounts
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own integration permissions" on public.integration_permissions;
create policy "Users manage own integration permissions" on public.integration_permissions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own AI provider configs" on public.ai_provider_configs;
create policy "Users manage own AI provider configs" on public.ai_provider_configs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Notice: NO policies on public.encrypted_provider_credentials!
-- With RLS enabled and zero policies, anon & authenticated roles have zero direct access;
-- only Edge Functions with SUPABASE_SERVICE_ROLE_KEY can store or decrypt API keys and OAuth tokens.

drop policy if exists "Users read own AI usage records" on public.ai_usage_records;
create policy "Users read own AI usage records" on public.ai_usage_records
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users read own AI request logs" on public.ai_request_logs;
create policy "Users read own AI request logs" on public.ai_request_logs
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users manage own spending limits" on public.workspace_spending_limits;
create policy "Users manage own spending limits" on public.workspace_spending_limits
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own support tickets" on public.support_tickets;
create policy "Users manage own support tickets" on public.support_tickets
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own deletion requests" on public.account_deletion_requests;
create policy "Users manage own deletion requests" on public.account_deletion_requests
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Tamper-proof vote counter trigger for feature_request_votes
create or replace function public.sync_feature_request_vote_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.feature_requests
      set votes_count = votes_count + 1
      where id = new.feature_request_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.feature_requests
      set votes_count = greatest(0, votes_count - 1)
      where id = old.feature_request_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_feature_request_vote_sync on public.feature_request_votes;
create trigger trg_feature_request_vote_sync
  after insert or delete on public.feature_request_votes
  for each row execute function public.sync_feature_request_vote_count();

-- Performance indexes
create index if not exists idx_onboarding_user_id on public.user_onboarding_responses (user_id);
create index if not exists idx_clients_user_id on public.clients (user_id, updated_at desc);
create index if not exists idx_workflows_user_id on public.workflows (user_id, created_at desc);
create index if not exists idx_notifications_user_id on public.notifications (user_id, created_at desc);
create index if not exists idx_integration_accounts_user_id on public.integration_accounts (user_id);
create index if not exists idx_ai_usage_user_id on public.ai_usage_records (user_id, recorded_at desc);
create index if not exists idx_ai_logs_user_id on public.ai_request_logs (user_id, created_at desc);
