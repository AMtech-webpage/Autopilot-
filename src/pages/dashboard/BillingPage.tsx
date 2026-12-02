import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Info,
  Receipt,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, Modal } from '@/src/components/ui';
import {
  PLAN_COMPARISON_ROWS,
  PLAN_RANK,
  SUBSCRIPTION_PLANS,
} from '@/src/constants/billing';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import { billingService } from '@/src/services/billing.service';
import type {
  BillingActionResult,
  BillingCycle,
  BillingTransaction,
  BillingWorkspaceSnapshot,
  PlanSlug,
  SubscriptionPlan,
} from '@/src/types/billing';

function formatDate(isoDate: string | null): string {
  if (!isoDate) return 'No renewal required';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Pending schedule';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatAmount(amountCents: number, currency: string): string {
  const value = amountCents / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
    }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

export function BillingPage() {
  useDocumentTitle('Plans & Billing');
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [plans, setPlans] = useState<SubscriptionPlan[]>(SUBSCRIPTION_PLANS);
  const [snapshot, setSnapshot] = useState<BillingWorkspaceSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');

  const [selectedPlanForAction, setSelectedPlanForAction] = useState<SubscriptionPlan | null>(
    null
  );
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<BillingTransaction | null>(null);
  const [actionResult, setActionResult] = useState<BillingActionResult | null>(null);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const refreshBilling = useCallback(async () => {
    setIsLoading(true);
    try {
      const [loadedPlans, loadedSnapshot] = await Promise.all([
        billingService.loadPlans(),
        billingService.loadBillingSnapshot(user?.id ?? null),
      ]);
      setPlans(loadedPlans);
      setSnapshot(loadedSnapshot);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void refreshBilling();
  }, [refreshBilling]);

  // Verify Paystack redirect callback reference when returning from checkout
  useEffect(() => {
    const reference = searchParams.get('reference') ?? searchParams.get('trxref');
    if (!reference) return;

    let active = true;
    void billingService.verifyPaymentReference(reference).then((result) => {
      if (!active) return;
      setActionResult(result);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('reference');
      nextParams.delete('trxref');
      setSearchParams(nextParams, { replace: true });
      if (result.ok) {
        void refreshBilling();
      }
    });

    return () => {
      active = false;
    };
  }, [searchParams, setSearchParams, refreshBilling]);

  const currentPlanSlug: PlanSlug = snapshot?.subscription.planSlug ?? 'free';
  const currentRank = PLAN_RANK[currentPlanSlug];
  const creditBalance = snapshot?.creditBalance;
  const totalCredits = creditBalance?.totalCredits ?? 250;
  const usedCredits = creditBalance?.usedCredits ?? 0;
  const availableCredits = creditBalance?.availableCredits ?? totalCredits;
  const creditUsagePercent =
    totalCredits > 0 ? Math.min(100, Math.round((usedCredits / totalCredits) * 100)) : 0;

  const handlePlanButtonClick = (plan: SubscriptionPlan) => {
    setActionResult(null);
    setSelectedPlanForAction(plan);
  };

  const handleConfirmPlanChange = async () => {
    if (!selectedPlanForAction || isProcessingAction) return;
    setIsProcessingAction(true);
    setActionResult(null);

    try {
      const result = await billingService.initiatePlanChange(
        selectedPlanForAction.slug,
        billingCycle
      );
      setActionResult(result);

      if (result.ok && result.requiresCheckoutRedirect && result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }

      if (result.ok) {
        setSelectedPlanForAction(null);
        await refreshBilling();
      }
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleConfirmCancellation = async () => {
    if (isProcessingAction) return;
    setIsProcessingAction(true);
    setActionResult(null);
    try {
      const result = await billingService.cancelSubscription();
      setActionResult(result);
      if (result.ok) {
        setIsCancelModalOpen(false);
        await refreshBilling();
      }
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleDownloadInvoice = (tx: BillingTransaction) => {
    if (tx.invoiceUrl) {
      window.location.assign(tx.invoiceUrl);
      return;
    }

    const receiptLines = [
      'AUTOPILOT AI — Billing Receipt',
      `Invoice Number: ${tx.invoiceNumber ?? tx.providerReference}`,
      `Plan: ${tx.planName}`,
      `Status: ${tx.status.toUpperCase()}`,
      `Amount: ${formatAmount(tx.amountCents, tx.currency)}`,
      `Payment Provider: ${tx.provider.toUpperCase()}`,
      `Reference: ${tx.providerReference}`,
      `Date: ${formatDate(tx.paidAt ?? tx.createdAt)}`,
    ].join('\n');

    const blob = new Blob([receiptLines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${tx.invoiceNumber ?? tx.providerReference}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const scrollToPlans = () => {
    const el = document.getElementById('subscription-plans');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Plans & Billing"
        description="Monitor AI credit usage, manage your subscription tier, and review verified billing records."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            {!isAuthenticated ? (
              <Link to={ROUTES.LOGIN}>
                <Button variant="outline" size="sm">
                  Sign In to Manage Billing
                </Button>
              </Link>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              onClick={scrollToPlans}
              rightIcon={<ArrowUpRight className="h-4 w-4" />}
            >
              Compare Plans
            </Button>
          </div>
        }
      />

      {/* Feedback Banner for Checkout / Verification Results */}
      {actionResult ? (
        <div
          role={actionResult.ok ? 'status' : 'alert'}
          className={cn(
            'flex items-start gap-3 rounded-xl border p-4 text-sm',
            actionResult.ok
              ? 'border-status-success/40 bg-status-success/10 text-emerald-100'
              : 'border-status-danger/45 bg-status-danger/10 text-red-100'
          )}
        >
          {actionResult.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <p className="font-medium">{actionResult.message}</p>
            {actionResult.reference ? (
              <p className="font-mono text-xs text-ink-secondary">
                Reference: {actionResult.reference}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Honest Data-Source Notice when tables aren't migrated or user is signed out */}
      {snapshot?.notice ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5 text-xs text-ink-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <span>{snapshot.notice}</span>
        </div>
      ) : null}

      {/* 1. CURRENT SUBSCRIPTION & AI CREDITS OVERVIEW */}
      <section aria-label="Current subscription overview" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card padding="lg" className="lg:col-span-7 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-ink-secondary">Current Subscription</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-bold tracking-tight text-ink">
                    {isLoading ? 'Loading…' : `${snapshot?.subscription.planName ?? 'Free'} Plan`}
                  </h2>
                  <Badge
                    variant={
                      snapshot?.subscription.status === 'active'
                        ? 'success'
                        : snapshot?.subscription.status === 'cancelled'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {snapshot?.subscription.cancelAtPeriodEnd
                      ? 'Cancels at period end'
                      : snapshot?.subscription.status === 'active'
                        ? 'Active'
                        : snapshot?.subscription.status ?? 'Active'}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentPlanSlug !== 'free' && !snapshot?.subscription.cancelAtPeriodEnd ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActionResult(null);
                      setIsCancelModalOpen(true);
                    }}
                  >
                    Cancel Subscription
                  </Button>
                ) : null}
                {currentPlanSlug !== 'pro' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const proPlan = plans.find((p) => p.slug === 'pro');
                      if (proPlan) handlePlanButtonClick(proPlan);
                    }}
                  >
                    Upgrade to Pro
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Renewal Date
                </span>
                <p className="font-mono text-sm font-semibold tabular-nums text-ink">
                  {formatDate(snapshot?.subscription.currentPeriodEnd ?? null)}
                </p>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  Billing Cycle
                </span>
                <p className="text-sm font-semibold capitalize text-ink">
                  {snapshot?.subscription.planSlug === 'free'
                    ? 'Free Forever'
                    : snapshot?.subscription.billingCycle ?? 'Monthly'}
                </p>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Payment Verification
                </span>
                <p className="text-sm font-semibold text-ink">
                  {snapshot?.subscription.provider === 'paystack'
                    ? 'Paystack Verified'
                    : 'No active charge'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink-secondary">
            <span>
              Paid upgrades activate only after backend Paystack transaction confirmation.
            </span>
            <button
              type="button"
              onClick={scrollToPlans}
              className="font-semibold text-accent-soft hover:text-accent hover:underline cursor-pointer"
            >
              Upgrade or downgrade plan
            </button>
          </div>
        </Card>

        {/* AI Credit Balance & Usage Stats */}
        <Card padding="lg" className="lg:col-span-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <p className="text-xs font-medium text-ink-secondary">Available AI Credits</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
                  {availableCredits.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-ink-muted">
                    / {totalCredits.toLocaleString()}
                  </span>
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-accent">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-secondary">Cycle consumption</span>
                <span className="font-mono tabular-nums text-ink">{creditUsagePercent}% used</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-canvas border border-line">
                <div
                  className="h-full rounded-full bg-brand-gradient transition-all duration-300"
                  style={{ width: `${creditUsagePercent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
              <div className="border-t border-line pt-3">
                <p className="text-ink-muted">Credits used</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
                  {usedCredits.toLocaleString()}
                </p>
              </div>
              <div className="border-t border-line pt-3">
                <p className="text-ink-muted">Reserved in queue</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
                  {(creditBalance?.reservedCredits ?? 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-5 border-t border-line pt-4 text-xs text-ink-muted">
            Usage metrics reflect verified workspace activity from your Supabase usage ledger.
          </p>
        </Card>
      </section>

      {/* 2. SUBSCRIPTION PLANS (FREE, STARTER, PRO CENTERPIECE, BUSINESS) */}
      <section id="subscription-plans" className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight text-ink">Subscription Plans</h2>
            <p className="text-sm text-ink-secondary">
              Choose the plan that fits your workload. Listed prices are configurable placeholders.
            </p>
          </div>

          <div className="inline-flex self-start rounded-lg border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={cn(
                'rounded-md px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                billingCycle === 'monthly'
                  ? 'bg-brand-gradient text-ink shadow-accent-sm'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={cn(
                'rounded-md px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                billingCycle === 'annual'
                  ? 'bg-brand-gradient text-ink shadow-accent-sm'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4 items-stretch">
          {plans.map((plan) => {
            const isCurrent = plan.slug === currentPlanSlug;
            const targetRank = PLAN_RANK[plan.slug];
            const isUpgrade = targetRank > currentRank;
            const isDowngrade = targetRank < currentRank;
            const priceLabel =
              billingCycle === 'monthly'
                ? plan.monthlyPricePlaceholder
                : plan.annualPricePlaceholder;

            const actionText = isCurrent
              ? 'Current Plan'
              : plan.slug === 'pro' && isUpgrade
                ? 'Upgrade to Pro'
                : isUpgrade
                  ? `Upgrade to ${plan.name}`
                  : isDowngrade
                    ? `Downgrade to ${plan.name}`
                    : plan.ctaLabel;

            if (plan.isPopular) {
              // PREMIUM PRO VISUAL CENTERPIECE: Black background + vibrant red-pink gradient border + subtle ambient glow + MOST POPULAR badge
              return (
                <div
                  key={plan.id}
                  className="relative rounded-2xl bg-brand-gradient p-[1.5px] shadow-accent-sm xl:-my-2"
                >
                  <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[calc(1rem-1.5px)] bg-canvas p-6">
                    <div
                      className="ambient-hero-red pointer-events-none absolute inset-0 opacity-90"
                      aria-hidden="true"
                    />

                    <div className="relative space-y-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-gradient px-2.5 py-1 text-[11px] font-bold tracking-wider text-ink shadow-accent-sm">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          MOST POPULAR
                        </span>
                        {isCurrent ? (
                          <span className="text-xs font-medium text-emerald-300">Active</span>
                        ) : null}
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-xl font-bold tracking-tight text-ink">
                          {plan.name.toUpperCase()}
                        </h3>
                        <p className="text-xs text-ink-secondary">{plan.tagline}</p>
                      </div>

                      <div className="flex items-baseline gap-1.5 border-y border-line py-4">
                        <span className="font-mono text-3xl font-bold tabular-nums text-ink">
                          {priceLabel}
                        </span>
                        <span className="text-xs text-ink-secondary">
                          / month
                          {billingCycle === 'annual' ? ' · billed annually' : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-ink-secondary">
                        <span>AI credits / month</span>
                        <span className="font-mono font-semibold tabular-nums text-ink">
                          {plan.monthlyAiCredits.toLocaleString()}
                        </span>
                      </div>

                      <ul className="space-y-2.5 pt-1">
                        {plan.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2.5 text-xs text-ink"
                          >
                            <Check
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="relative mt-8 pt-2">
                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        disabled={isCurrent}
                        onClick={() => handlePlanButtonClick(plan)}
                        rightIcon={
                          !isCurrent ? <ArrowUpRight className="h-4 w-4" /> : undefined
                        }
                      >
                        {actionText}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <Card
                key={plan.id}
                padding="lg"
                className={cn(
                  'flex h-full flex-col justify-between rounded-2xl',
                  isCurrent ? 'border-accent/55 bg-elevated' : 'border-line bg-card'
                )}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold tracking-tight text-ink">
                      {plan.name.toUpperCase()}
                    </h3>
                    {isCurrent ? <Badge variant="success">Current</Badge> : null}
                  </div>

                  <p className="text-xs text-ink-secondary">{plan.tagline}</p>

                  <div className="flex items-baseline gap-1.5 border-y border-line py-4">
                    <span className="font-mono text-3xl font-bold tabular-nums text-ink">
                      {priceLabel}
                    </span>
                    <span className="text-xs text-ink-secondary">
                      / month
                      {billingCycle === 'annual' && priceLabel !== '$0'
                        ? ' · billed annually'
                        : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-ink-secondary">
                    <span>AI credits / month</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {plan.monthlyAiCredits.toLocaleString()}
                    </span>
                  </div>

                  <ul className="space-y-2.5 pt-1">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-xs text-ink-secondary"
                      >
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-soft"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-2">
                  <Button
                    variant={isCurrent ? 'secondary' : 'outline'}
                    fullWidth
                    disabled={isCurrent}
                    onClick={() => handlePlanButtonClick(plan)}
                    rightIcon={
                      !isCurrent ? (
                        isDowngrade ? (
                          <ArrowDownRight className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )
                      ) : undefined
                    }
                  >
                    {actionText}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. FEATURE COMPARISON */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Plan Comparison</h2>
          <p className="text-xs text-ink-secondary">
            Side-by-side overview across Free, Starter, Pro, and Business tiers.
          </p>
        </div>

        {/* Desktop & Tablet Table */}
        <Card padding="none" className="hidden md:block overflow-hidden">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-xs font-semibold text-ink-secondary">
                <th className="px-5 py-3.5">Capability</th>
                <th className="px-5 py-3.5">Free</th>
                <th className="px-5 py-3.5">Starter</th>
                <th className="px-5 py-3.5 text-accent">Pro</th>
                <th className="px-5 py-3.5">Business</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PLAN_COMPARISON_ROWS.map((row) => (
                <tr key={row.capability} className="hover:bg-elevated/60 transition-colors">
                  <td className="px-5 py-3.5 text-xs font-medium text-ink">{row.capability}</td>
                  <td className="px-5 py-3.5 text-xs text-ink-secondary tabular-nums">
                    {row.values.free}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-ink-secondary tabular-nums">
                    {row.values.starter}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-ink tabular-nums">
                    {row.values.pro}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-ink-secondary tabular-nums">
                    {row.values.business}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Mobile Responsive Comparison Cards */}
        <div className="space-y-3 md:hidden">
          {PLAN_COMPARISON_ROWS.map((row) => (
            <Card key={row.capability} padding="md">
              <p className="text-xs font-semibold text-ink">{row.capability}</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-ink-muted">Free: </span>
                  <span className="text-ink-secondary tabular-nums">{row.values.free}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Starter: </span>
                  <span className="text-ink-secondary tabular-nums">{row.values.starter}</span>
                </div>
                <div>
                  <span className="text-accent-soft">Pro: </span>
                  <span className="font-medium text-ink tabular-nums">{row.values.pro}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Business: </span>
                  <span className="text-ink-secondary tabular-nums">{row.values.business}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. AI CREDIT CONSUMPTION & BILLING HISTORY / INVOICES */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* AI Credit Consumption */}
        <Card padding="lg" className="lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">AI Credit Consumption</h2>
              <p className="text-xs text-ink-secondary">
                Recent assistant and automation usage events.
              </p>
            </div>
            <Zap className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>

          {snapshot && snapshot.usageRecords.length > 0 ? (
            <div className="divide-y divide-line">
              {snapshot.usageRecords.map((record) => (
                <div key={record.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {record.actionType}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {record.assistantKey} · {formatDate(record.recordedAt)}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-accent-soft">
                    -{record.creditsConsumed} credits
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-ink">No AI credit consumption recorded yet</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Usage entries appear here as your AI workforce completes verified tasks.
              </p>
            </div>
          )}
        </Card>

        {/* Billing History & Invoices */}
        <Card padding="lg" className="lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Billing History &amp; Invoices</h2>
              <p className="text-xs text-ink-secondary">
                Verified Paystack transactions and downloadable invoices.
              </p>
            </div>
            <Receipt className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>

          {snapshot && snapshot.transactions.length > 0 ? (
            <div className="divide-y divide-line">
              {snapshot.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink">{tx.planName} Plan</span>
                      <Badge
                        variant={
                          tx.status === 'verified'
                            ? 'success'
                            : tx.status === 'pending'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {tx.status}
                      </Badge>
                    </div>
                    <p className="font-mono text-xs text-ink-muted">
                      {tx.invoiceNumber ?? tx.providerReference} ·{' '}
                      {formatDate(tx.paidAt ?? tx.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                      {formatAmount(tx.amountCents, tx.currency)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedInvoice(tx)}
                      leftIcon={<FileText className="h-3.5 w-3.5" />}
                    >
                      Invoice
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-ink">No billing transactions yet</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Verified Paystack payments and invoices will appear here once a paid plan is
                confirmed by the backend.
              </p>
            </div>
          )}
        </Card>
      </section>

      {/* Plan Upgrade / Downgrade Confirmation Modal */}
      <Modal
        open={Boolean(selectedPlanForAction)}
        onClose={() => {
          if (!isProcessingAction) setSelectedPlanForAction(null);
        }}
        title={
          selectedPlanForAction
            ? `${
                PLAN_RANK[selectedPlanForAction.slug] > currentRank ? 'Upgrade' : 'Change'
              } to ${selectedPlanForAction.name}`
            : ''
        }
        description="Subscription changes only take effect after verified backend confirmation."
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isProcessingAction}
              onClick={() => setSelectedPlanForAction(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={isProcessingAction}
              onClick={handleConfirmPlanChange}
            >
              {selectedPlanForAction?.slug === 'free'
                ? 'Confirm Downgrade'
                : 'Proceed to Paystack Checkout'}
            </Button>
          </>
        }
      >
        {selectedPlanForAction ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-line bg-canvas p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-ink-secondary">Selected Plan</span>
                <span className="font-semibold text-ink">{selectedPlanForAction.name}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
                <span className="text-ink-secondary">Billing Cycle</span>
                <span className="capitalize text-ink">{billingCycle}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
                <span className="text-ink-secondary">Placeholder Rate</span>
                <span className="font-mono tabular-nums text-ink">
                  {billingCycle === 'monthly'
                    ? selectedPlanForAction.monthlyPricePlaceholder
                    : selectedPlanForAction.annualPricePlaceholder}{' '}
                  / month
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
                <span className="text-ink-secondary">Monthly AI Credits</span>
                <span className="font-mono tabular-nums text-accent-soft">
                  {selectedPlanForAction.monthlyAiCredits.toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary">
              Clicking continue calls the backend <span className="font-mono">paystack-billing</span>{' '}
              service to initialise a Paystack checkout session. Your plan will only update after
              the payment reference is verified on the server.
            </p>
          </div>
        ) : null}
      </Modal>

      {/* Cancel Subscription Confirmation Modal */}
      <Modal
        open={isCancelModalOpen}
        onClose={() => {
          if (!isProcessingAction) setIsCancelModalOpen(false);
        }}
        title="Cancel Subscription"
        description="Your workspace will remain on its current tier until the end of the billing period."
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isProcessingAction}
              onClick={() => setIsCancelModalOpen(false)}
            >
              Keep Plan
            </Button>
            <Button
              variant="danger"
              isLoading={isProcessingAction}
              onClick={handleConfirmCancellation}
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-secondary">
          Are you sure you want to schedule cancellation for your{' '}
          <span className="font-semibold text-ink">{snapshot?.subscription.planName}</span> plan?
          No further renewal charges will occur once confirmed by the billing backend.
        </p>
      </Modal>

      {/* Invoice Details Modal */}
      <Modal
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title="Invoice Summary"
        description={selectedInvoice?.invoiceNumber ?? selectedInvoice?.providerReference}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedInvoice(null)}>
              Close
            </Button>
            {selectedInvoice ? (
              <Button
                variant="primary"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => handleDownloadInvoice(selectedInvoice)}
              >
                Download Receipt
              </Button>
            ) : null}
          </>
        }
      >
        {selectedInvoice ? (
          <div className="space-y-3 rounded-xl border border-line bg-canvas p-4 text-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="text-ink-secondary">Plan</span>
              <span className="font-semibold text-ink">{selectedInvoice.planName}</span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
              <span className="text-ink-secondary">Amount</span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {formatAmount(selectedInvoice.amountCents, selectedInvoice.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
              <span className="text-ink-secondary">Status</span>
              <span className="capitalize text-ink">{selectedInvoice.status}</span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
              <span className="text-ink-secondary">Reference</span>
              <span className="font-mono text-ink">{selectedInvoice.providerReference}</span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
              <span className="text-ink-secondary">Date</span>
              <span className="font-mono tabular-nums text-ink">
                {formatDate(selectedInvoice.paidAt ?? selectedInvoice.createdAt)}
              </span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
