export type PlanSlug = 'free' | 'starter' | 'pro' | 'business';

export type BillingCycle = 'monthly' | 'annual';

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'cancelled'
  | 'pending_verification';

export type TransactionStatus = 'pending' | 'verified' | 'failed' | 'refunded';

export type PaymentProviderName = 'paystack' | 'none';

export interface SubscriptionPlan {
  id: string;
  slug: PlanSlug;
  name: string;
  tagline: string;
  monthlyPricePlaceholder: string;
  annualPricePlaceholder: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  currency: string;
  monthlyAiCredits: number;
  maxAssistants: string;
  maxTeamMembers: string;
  features: string[];
  isPopular?: boolean;
  ctaLabel: string;
}

export interface UserSubscription {
  id: string;
  userId: string;
  workspaceId: string | null;
  planSlug: PlanSlug;
  planName: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  provider: PaymentProviderName;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export interface AiCreditBalance {
  totalCredits: number;
  usedCredits: number;
  reservedCredits: number;
  availableCredits: number;
  periodStart: string | null;
  periodEnd: string | null;
}

export interface UsageRecord {
  id: string;
  assistantKey: string;
  actionType: string;
  creditsConsumed: number;
  recordedAt: string;
}

export interface BillingTransaction {
  id: string;
  planSlug: PlanSlug;
  planName: string;
  provider: PaymentProviderName;
  providerReference: string;
  amountCents: number;
  currency: string;
  status: TransactionStatus;
  invoiceNumber: string | null;
  invoiceUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface BillingWorkspaceSnapshot {
  subscription: UserSubscription;
  creditBalance: AiCreditBalance;
  usageRecords: UsageRecord[];
  transactions: BillingTransaction[];
  dataSource: 'supabase' | 'default_free_tier';
  notice: string | null;
}

export interface BillingActionResult {
  ok: boolean;
  requiresCheckoutRedirect?: boolean;
  checkoutUrl?: string;
  reference?: string;
  providerConfigured: boolean;
  message: string;
}
