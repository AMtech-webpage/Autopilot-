import type { PlanSlug, SubscriptionPlan } from '@/src/types/billing';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-free',
    slug: 'free',
    name: 'Free',
    tagline: 'Explore your AI workspace',
    monthlyPricePlaceholder: '$0',
    annualPricePlaceholder: '$0',
    monthlyPriceCents: 0,
    annualPriceCents: 0,
    currency: 'USD',
    monthlyAiCredits: 250,
    maxAssistants: '2 assistants',
    maxTeamMembers: '1 seat',
    features: [
      'Basic AI workforce access',
      'Limited AI credits',
      'Basic automations',
      'Limited integrations',
    ],
    ctaLabel: 'Current Default',
  },
  {
    id: 'plan-starter',
    slug: 'starter',
    name: 'Starter',
    tagline: 'For solo operators & creators',
    monthlyPricePlaceholder: '$19',
    annualPricePlaceholder: '$15',
    monthlyPriceCents: 1900,
    annualPriceCents: 18000,
    currency: 'USD',
    monthlyAiCredits: 1500,
    maxAssistants: '5 assistants',
    maxTeamMembers: '1 seat',
    features: [
      'More AI credits',
      'Additional AI assistants',
      'More automation capacity',
      'Additional integrations',
    ],
    ctaLabel: 'Choose Starter',
  },
  {
    id: 'plan-pro',
    slug: 'pro',
    name: 'Pro',
    tagline: 'Full operational command & insights',
    monthlyPricePlaceholder: '$49',
    annualPricePlaceholder: '$39',
    monthlyPriceCents: 4900,
    annualPriceCents: 46800,
    currency: 'USD',
    monthlyAiCredits: 6000,
    maxAssistants: 'All 8 assistants',
    maxTeamMembers: '3 seats',
    isPopular: true,
    features: [
      'Higher AI usage allowance',
      'Advanced AI workforce',
      'Advanced automations',
      'Social media management',
      'Advanced insights',
      'File monitoring',
      'Priority processing where available',
    ],
    ctaLabel: 'Upgrade to Pro',
  },
  {
    id: 'plan-business',
    slug: 'business',
    name: 'Business',
    tagline: 'Built for agencies & multi-seat teams',
    monthlyPricePlaceholder: '$99',
    annualPricePlaceholder: '$79',
    monthlyPriceCents: 9900,
    annualPriceCents: 94800,
    currency: 'USD',
    monthlyAiCredits: 18000,
    maxAssistants: 'Shared workforce',
    maxTeamMembers: 'Up to 10 seats',
    features: [
      'Higher workspace limits',
      'Multiple team members',
      'Shared AI workforce',
      'Advanced permissions',
      'Higher automation capacity',
      'Team analytics',
    ],
    ctaLabel: 'Upgrade to Business',
  },
];

export const PLAN_RANK: Record<PlanSlug, number> = {
  free: 0,
  starter: 1,
  pro: 2,
  business: 3,
};

export interface PlanComparisonRow {
  capability: string;
  values: Record<PlanSlug, string>;
}

export const PLAN_COMPARISON_ROWS: PlanComparisonRow[] = [
  {
    capability: 'Monthly AI credits (placeholder)',
    values: {
      free: '250',
      starter: '1,500',
      pro: '6,000',
      business: '18,000',
    },
  },
  {
    capability: 'AI Workforce',
    values: {
      free: 'Basic access (2 roles)',
      starter: 'Expanded (5 roles)',
      pro: 'Advanced (All 8 roles)',
      business: 'Shared team workforce',
    },
  },
  {
    capability: 'Automations',
    values: {
      free: 'Basic workflows',
      starter: 'More capacity',
      pro: 'Advanced workflows',
      business: 'High-volume team capacity',
    },
  },
  {
    capability: 'Integrations & File Monitoring',
    values: {
      free: 'Limited connectors',
      starter: 'Additional connectors',
      pro: 'Full suite + File monitoring',
      business: 'Full suite + Team permissions',
    },
  },
  {
    capability: 'Social Media & Insights',
    values: {
      free: 'Overview only',
      starter: 'Standard summaries',
      pro: 'Social management + Insights',
      business: 'Team analytics + Insights',
    },
  },
  {
    capability: 'Processing & Seats',
    values: {
      free: '1 seat · Standard',
      starter: '1 seat · Standard',
      pro: '3 seats · Priority',
      business: 'Up to 10 seats · Priority',
    },
  },
];
