import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PRICING_TIERS } from './LandingData';
import { Button, Card, Heading, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { cn } from '@/src/lib/cn';

type BillingCadence = 'monthly' | 'annual';

export function PricingSection() {
  const [cadence, setCadence] = useState<BillingCadence>('monthly');

  return (
    <section id="pricing" className="border-b border-line bg-canvas">
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-medium text-accent">Pricing</p>
            <Heading as="h2" scale="section">
              Plans built to grow with your work
            </Heading>
            <Text tone="secondary">
              Start free to set up your workspace and upgrade as your team or automation
              needs expand. Listed prices are configurable placeholders.
            </Text>
          </div>

          <div className="inline-flex self-start rounded-lg border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setCadence('monthly')}
              className={cn(
                'rounded-md px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                cadence === 'monthly'
                  ? 'bg-brand-gradient text-ink border border-accent/50 shadow-accent-sm'
                  : 'text-ink-secondary border border-transparent hover:text-ink'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCadence('annual')}
              className={cn(
                'rounded-md px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                cadence === 'annual'
                  ? 'bg-brand-gradient text-ink border border-accent/50 shadow-accent-sm'
                  : 'text-ink-secondary border border-transparent hover:text-ink'
              )}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PRICING_TIERS.map((tier) => {
            const displayPrice =
              cadence === 'monthly' ? tier.monthlyPrice : tier.annualPrice;
            const isNumericPrice = displayPrice.startsWith('$');
            const targetRoute =
              tier.id === 'enterprise'
                ? ROUTES.ONBOARDING
                : `${ROUTES.SIGNUP}?plan=${tier.id}`;

            return (
              <Card
                key={tier.id}
                padding="lg"
                className={cn(
                  'flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5',
                  tier.highlighted
                    ? 'border-accent bg-elevated shadow-subtle'
                    : 'border-line bg-card hover:border-line-strong'
                )}
              >
                <div className="space-y-5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold text-ink">{tier.name}</h3>
                      {tier.highlighted ? (
                        <span className="text-xs font-medium text-accent">
                          Most Popular
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink-secondary">{tier.audience}</p>
                  </div>

                  <div className="flex items-baseline gap-1.5 border-y border-line py-4">
                    <span className="font-mono text-3xl font-bold tabular-nums text-ink">
                      {displayPrice}
                    </span>
                    {isNumericPrice ? (
                      <span className="text-xs text-ink-secondary">
                        / month
                        {cadence === 'annual' && displayPrice !== '$0'
                          ? ' · billed annually'
                          : ''}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {tier.description}
                  </p>

                  <ul className="space-y-2.5">
                    {tier.features.map((feature) => (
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

                <div className="mt-8 pt-2">
                  <Link to={targetRoute} className="block">
                    <Button
                      variant={tier.highlighted ? 'primary' : 'outline'}
                      fullWidth
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {tier.ctaLabel}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
