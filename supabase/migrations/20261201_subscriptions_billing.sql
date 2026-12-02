-- AUTOPILOT AI — Subscriptions, AI Credits, Usage & Paystack Billing Schema
-- Run in Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists pgcrypto;

-- 1. Subscription Plans Catalog
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('free', 'starter', 'pro', 'business')),
  name text not null,
  tagline text not null,
  monthly_price_cents integer not null default 0 check (monthly_price_cents >= 0),
  annual_price_cents integer not null default 0 check (annual_price_cents >= 0),
  currency text not null default 'USD',
  monthly_ai_credits integer not null default 0 check (monthly_ai_credits >= 0),
  max_assistants text not null,
  max_team_members text not null,
  features jsonb not null default '[]'::jsonb,
  paystack_monthly_plan_code text,
  paystack_annual_plan_code text,
  is_popular boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. User / Workspace Subscriptions
create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id text,
  plan_id uuid not null references public.subscription_plans (id),
  plan_slug text not null check (plan_slug in ('free', 'starter', 'pro', 'business')),
  status text not null default 'active' check (
    status in ('active', 'trialing', 'past_due', 'cancelled', 'pending_verification')
  ),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'annual')),
  provider text not null default 'none' check (provider in ('paystack', 'none')),
  provider_customer_code text,
  provider_subscription_code text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

-- 3. Subscription Transactions & Invoices (written only by verified backend Edge Functions)
create table if not exists public.subscription_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id text,
  subscription_id uuid references public.user_subscriptions (id) on delete set null,
  plan_id uuid not null references public.subscription_plans (id),
  plan_slug text not null check (plan_slug in ('free', 'starter', 'pro', 'business')),
  provider text not null default 'paystack' check (provider in ('paystack', 'none')),
  provider_reference text not null unique,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD',
  status text not null default 'pending' check (
    status in ('pending', 'verified', 'failed', 'refunded')
  ),
  invoice_number text,
  invoice_url text,
  paid_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. AI Credit Balances
create table if not exists public.ai_credit_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id text,
  plan_id uuid references public.subscription_plans (id) on delete set null,
  total_credits integer not null default 250 check (total_credits >= 0),
  used_credits integer not null default 0 check (used_credits >= 0),
  reserved_credits integer not null default 0 check (reserved_credits >= 0),
  period_start timestamptz not null default now(),
  period_end timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id)
);

-- 5. Usage Records
create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id text,
  assistant_key text not null,
  action_type text not null,
  credits_consumed integer not null check (credits_consumed > 0),
  metadata jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_user_subscriptions_user_id on public.user_subscriptions (user_id);
create index if not exists idx_subscription_transactions_user_id on public.subscription_transactions (user_id, created_at desc);
create index if not exists idx_ai_credit_balances_user_id on public.ai_credit_balances (user_id);
create index if not exists idx_usage_records_user_id on public.usage_records (user_id, recorded_at desc);

-- Row Level Security (RLS)
alter table public.subscription_plans enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.subscription_transactions enable row level security;
alter table public.ai_credit_balances enable row level security;
alter table public.usage_records enable row level security;

-- Plans are readable by signed-in and public catalog consumers; mutations restricted to service_role.
drop policy if exists "Plans are readable" on public.subscription_plans;
create policy "Plans are readable"
  on public.subscription_plans
  for select
  using (is_active = true);

-- Users can read only their own subscription, transactions, credit balances, and usage records.
-- All paid activations, upgrades, and balance adjustments happen strictly server-side via service_role.
drop policy if exists "Users read own subscriptions" on public.user_subscriptions;
create policy "Users read own subscriptions"
  on public.user_subscriptions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own transactions" on public.subscription_transactions;
create policy "Users read own transactions"
  on public.subscription_transactions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own AI credit balances" on public.ai_credit_balances;
create policy "Users read own AI credit balances"
  on public.ai_credit_balances
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own usage records" on public.usage_records;
create policy "Users read own usage records"
  on public.usage_records
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Seed configurable placeholder plan rows
insert into public.subscription_plans (
  slug, name, tagline, monthly_price_cents, annual_price_cents,
  currency, monthly_ai_credits, max_assistants, max_team_members,
  features, is_popular, is_active
) values
  (
    'free',
    'Free',
    'Explore your AI workspace',
    0,
    0,
    'USD',
    250,
    '2 assistants',
    '1 seat',
    '["Basic AI workforce access", "Limited AI credits", "Basic automations", "Limited integrations"]'::jsonb,
    false,
    true
  ),
  (
    'starter',
    'Starter',
    'For solo operators & creators',
    1900,
    18000,
    'USD',
    1500,
    '5 assistants',
    '1 seat',
    '["More AI credits", "Additional AI assistants", "More automation capacity", "Additional integrations"]'::jsonb,
    false,
    true
  ),
  (
    'pro',
    'Pro',
    'Full operational command & insights',
    4900,
    46800,
    'USD',
    6000,
    'All 8 assistants',
    '3 seats',
    '["Higher AI usage allowance", "Advanced AI workforce", "Advanced automations", "Social media management", "Advanced insights", "File monitoring", "Priority processing where available"]'::jsonb,
    true,
    true
  ),
  (
    'business',
    'Business',
    'Built for agencies & multi-seat teams',
    9900,
    94800,
    'USD',
    18000,
    'Shared workforce',
    'Up to 10 seats',
    '["Higher workspace limits", "Multiple team members", "Shared AI workforce", "Advanced permissions", "Higher automation capacity", "Team analytics"]'::jsonb,
    false,
    true
  )
on conflict (slug) do update set
  name = excluded.name,
  tagline = excluded.tagline,
  monthly_price_cents = excluded.monthly_price_cents,
  annual_price_cents = excluded.annual_price_cents,
  monthly_ai_credits = excluded.monthly_ai_credits,
  max_assistants = excluded.max_assistants,
  max_team_members = excluded.max_team_members,
  features = excluded.features,
  is_popular = excluded.is_popular,
  updated_at = now();
