import { SUBSCRIPTION_PLANS } from '@/src/constants/billing';
import { ROUTES } from '@/src/constants/routes';
import { getSupabaseClient } from '@/src/lib/supabase';
import type {
  AiCreditBalance,
  BillingActionResult,
  BillingCycle,
  BillingTransaction,
  BillingWorkspaceSnapshot,
  PlanSlug,
  SubscriptionPlan,
  UsageRecord,
  UserSubscription,
} from '@/src/types/billing';

function createDefaultFreeSnapshot(
  userId: string | null,
  notice: string | null = null
): BillingWorkspaceSnapshot {
  const freePlan = SUBSCRIPTION_PLANS[0];
  return {
    subscription: {
      id: 'default-free',
      userId: userId ?? 'anonymous',
      workspaceId: null,
      planSlug: 'free',
      planName: freePlan.name,
      status: 'active',
      billingCycle: 'monthly',
      provider: 'none',
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    },
    creditBalance: {
      totalCredits: freePlan.monthlyAiCredits,
      usedCredits: 0,
      reservedCredits: 0,
      availableCredits: freePlan.monthlyAiCredits,
      periodStart: null,
      periodEnd: null,
    },
    usageRecords: [],
    transactions: [],
    dataSource: 'default_free_tier',
    notice,
  };
}

function getPlanNameBySlug(slug: PlanSlug): string {
  return SUBSCRIPTION_PLANS.find((plan) => plan.slug === slug)?.name ?? 'Free';
}

function sanitizeCheckoutUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('paystack.com')) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export const billingService = {
  async loadPlans(): Promise<SubscriptionPlan[]> {
    const client = getSupabaseClient();
    if (!client) return SUBSCRIPTION_PLANS;

    try {
      const { data, error } = await client
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true);

      if (error || !data || data.length === 0) {
        return SUBSCRIPTION_PLANS;
      }

      const order: PlanSlug[] = ['free', 'starter', 'pro', 'business'];
      const mapped: SubscriptionPlan[] = data
        .map((row) => {
          const slug = row.slug as PlanSlug;
          const fallback = SUBSCRIPTION_PLANS.find((p) => p.slug === slug);
          const monthlyDollars = Math.round((Number(row.monthly_price_cents) || 0) / 100);
          const annualMonthlyDollars = Math.round(
            (Number(row.annual_price_cents) || 0) / 1200
          );

          return {
            id: String(row.id),
            slug,
            name: String(row.name ?? fallback?.name ?? slug),
            tagline: String(row.tagline ?? fallback?.tagline ?? ''),
            monthlyPricePlaceholder: `$${monthlyDollars}`,
            annualPricePlaceholder: `$${annualMonthlyDollars}`,
            monthlyPriceCents: Number(row.monthly_price_cents) || 0,
            annualPriceCents: Number(row.annual_price_cents) || 0,
            currency: String(row.currency ?? 'USD'),
            monthlyAiCredits: Number(row.monthly_ai_credits) || 0,
            maxAssistants: String(row.max_assistants ?? fallback?.maxAssistants ?? ''),
            maxTeamMembers: String(row.max_team_members ?? fallback?.maxTeamMembers ?? ''),
            features: Array.isArray(row.features)
              ? row.features.map(String)
              : fallback?.features ?? [],
            isPopular: Boolean(row.is_popular),
            ctaLabel: fallback?.ctaLabel ?? `Choose ${row.name}`,
          };
        })
        .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));

      return mapped.length === 4 ? mapped : SUBSCRIPTION_PLANS;
    } catch {
      return SUBSCRIPTION_PLANS;
    }
  },

  async loadBillingSnapshot(userId: string | null): Promise<BillingWorkspaceSnapshot> {
    const client = getSupabaseClient();
    if (!client) {
      return createDefaultFreeSnapshot(
        userId,
        'Showing default Free tier overview. Connect Supabase to load account billing records.'
      );
    }

    if (!userId) {
      return createDefaultFreeSnapshot(
        null,
        'Sign in to view your workspace subscription, AI credit balance, and billing invoices.'
      );
    }

    try {
      const [subRes, balanceRes, usageRes, txRes] = await Promise.all([
        client.from('user_subscriptions').select('*').eq('user_id', userId).maybeSingle(),
        client.from('ai_credit_balances').select('*').eq('user_id', userId).maybeSingle(),
        client
          .from('usage_records')
          .select('*')
          .eq('user_id', userId)
          .order('recorded_at', { ascending: false })
          .limit(20),
        client
          .from('subscription_transactions')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      const tableMissing =
        subRes.error?.code === '42P01' ||
        subRes.error?.code === 'PGRST205' ||
        balanceRes.error?.code === '42P01';

      if (tableMissing) {
        return createDefaultFreeSnapshot(
          userId,
          'Billing tables are not yet migrated in Supabase. Run the subscription schema migration to store live subscriptions and AI credit balances.'
        );
      }

      const fallback = createDefaultFreeSnapshot(userId);

      const subscription: UserSubscription = subRes.data
        ? {
            id: String(subRes.data.id),
            userId: String(subRes.data.user_id),
            workspaceId: subRes.data.workspace_id ? String(subRes.data.workspace_id) : null,
            planSlug: subRes.data.plan_slug as PlanSlug,
            planName: getPlanNameBySlug(subRes.data.plan_slug as PlanSlug),
            status: subRes.data.status,
            billingCycle: subRes.data.billing_cycle,
            provider: subRes.data.provider,
            currentPeriodStart: subRes.data.current_period_start,
            currentPeriodEnd: subRes.data.current_period_end,
            cancelAtPeriodEnd: Boolean(subRes.data.cancel_at_period_end),
          }
        : fallback.subscription;

      const totalCredits = balanceRes.data
        ? Number(balanceRes.data.total_credits) || 0
        : SUBSCRIPTION_PLANS.find((p) => p.slug === subscription.planSlug)?.monthlyAiCredits ??
          250;
      const usedCredits = balanceRes.data ? Number(balanceRes.data.used_credits) || 0 : 0;
      const reservedCredits = balanceRes.data
        ? Number(balanceRes.data.reserved_credits) || 0
        : 0;

      const creditBalance: AiCreditBalance = {
        totalCredits,
        usedCredits,
        reservedCredits,
        availableCredits: Math.max(0, totalCredits - usedCredits - reservedCredits),
        periodStart: balanceRes.data?.period_start ?? subscription.currentPeriodStart,
        periodEnd: balanceRes.data?.period_end ?? subscription.currentPeriodEnd,
      };

      const usageRecords: UsageRecord[] = Array.isArray(usageRes.data)
        ? usageRes.data.map((row) => ({
            id: String(row.id),
            assistantKey: String(row.assistant_key),
            actionType: String(row.action_type),
            creditsConsumed: Number(row.credits_consumed) || 0,
            recordedAt: String(row.recorded_at),
          }))
        : [];

      const transactions: BillingTransaction[] = Array.isArray(txRes.data)
        ? txRes.data.map((row) => ({
            id: String(row.id),
            planSlug: row.plan_slug as PlanSlug,
            planName: getPlanNameBySlug(row.plan_slug as PlanSlug),
            provider: row.provider,
            providerReference: String(row.provider_reference),
            amountCents: Number(row.amount_cents) || 0,
            currency: String(row.currency ?? 'USD'),
            status: row.status,
            invoiceNumber: row.invoice_number ? String(row.invoice_number) : null,
            invoiceUrl: row.invoice_url ? String(row.invoice_url) : null,
            paidAt: row.paid_at ? String(row.paid_at) : null,
            createdAt: String(row.created_at),
          }))
        : [];

      return {
        subscription,
        creditBalance,
        usageRecords,
        transactions,
        dataSource: 'supabase',
        notice: null,
      };
    } catch {
      return createDefaultFreeSnapshot(
        userId,
        'Unable to load live billing records right now. Showing default Free tier view.'
      );
    }
  },

  async initiatePlanChange(
    planSlug: PlanSlug,
    billingCycle: BillingCycle
  ): Promise<BillingActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        providerConfigured: false,
        message: 'Supabase authentication must be configured before changing subscription plans.',
      };
    }

    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) {
      return {
        ok: false,
        providerConfigured: false,
        message: 'Please sign in to your account before upgrading or managing your subscription.',
      };
    }

    if (planSlug === 'free') {
      try {
        const { data, error } = await client.functions.invoke('paystack-billing', {
          body: { action: 'cancel_subscription', planSlug: 'free' },
        });

        if (error) {
          return {
            ok: false,
            providerConfigured: false,
            message:
              'Backend billing endpoint (paystack-billing Edge Function) is not deployed yet. Plan changes cannot be applied until backend verification is connected.',
          };
        }

        if (data?.cancelled) {
          return {
            ok: true,
            providerConfigured: true,
            message: 'Your subscription will downgrade to Free at the end of the current period.',
          };
        }
      } catch {
        return {
          ok: false,
          providerConfigured: false,
          message:
            'Unable to reach the backend billing service. No subscription change was applied.',
        };
      }
    }

    try {
      const callbackUrl = `${window.location.origin}${ROUTES.BILLING}`;
      const { data, error } = await client.functions.invoke('paystack-billing', {
        body: {
          action: 'initialize_checkout',
          planSlug,
          billingCycle,
          callbackUrl,
        },
      });

      if (error || !data) {
        return {
          ok: false,
          providerConfigured: false,
          message:
            'Paystack checkout is not yet active on the backend. Deploy the paystack-billing Edge Function with PAYSTACK_SECRET_KEY to enable verified paid upgrades.',
        };
      }

      if (typeof data.error === 'string' && data.error) {
        return {
          ok: false,
          providerConfigured: false,
          message: data.error,
        };
      }

      const safeUrl =
        typeof data.authorizationUrl === 'string'
          ? sanitizeCheckoutUrl(data.authorizationUrl)
          : null;

      if (!safeUrl) {
        return {
          ok: false,
          providerConfigured: false,
          message: 'Payment provider did not return a valid Paystack checkout URL.',
        };
      }

      return {
        ok: true,
        requiresCheckoutRedirect: true,
        checkoutUrl: safeUrl,
        reference: typeof data.reference === 'string' ? data.reference : undefined,
        providerConfigured: true,
        message: 'Redirecting to Paystack checkout for payment verification.',
      };
    } catch {
      return {
        ok: false,
        providerConfigured: false,
        message:
          'Paystack backend verification service is unavailable. No payment was processed and your plan was not changed.',
      };
    }
  },

  async verifyPaymentReference(reference: string): Promise<BillingActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        providerConfigured: false,
        message: 'Supabase client is not configured.',
      };
    }

    try {
      const { data, error } = await client.functions.invoke('paystack-billing', {
        body: {
          action: 'verify_transaction',
          reference,
        },
      });

      if (error || !data?.verified) {
        return {
          ok: false,
          providerConfigured: false,
          message:
            (typeof data?.error === 'string' && data.error) ||
            'Payment could not be verified by the backend. Paid plans only activate after server-side confirmation.',
        };
      }

      return {
        ok: true,
        providerConfigured: true,
        reference,
        message: 'Payment verified and subscription activated.',
      };
    } catch {
      return {
        ok: false,
        providerConfigured: false,
        message: 'Unable to verify payment reference with the backend billing service.',
      };
    }
  },

  async cancelSubscription(): Promise<BillingActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        providerConfigured: false,
        message: 'Supabase client is not configured.',
      };
    }

    try {
      const { data, error } = await client.functions.invoke('paystack-billing', {
        body: { action: 'cancel_subscription' },
      });

      if (error || !data?.cancelled) {
        return {
          ok: false,
          providerConfigured: false,
          message:
            'Subscription cancellation requires the backend paystack-billing Edge Function.',
        };
      }

      return {
        ok: true,
        providerConfigured: true,
        message: 'Cancellation scheduled for the end of your current billing period.',
      };
    } catch {
      return {
        ok: false,
        providerConfigured: false,
        message: 'Unable to contact backend cancellation service.',
      };
    }
  },
};
