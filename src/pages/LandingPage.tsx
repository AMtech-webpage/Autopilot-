import { useEffect } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Info,
  Layers,
  Lightbulb,
  ShieldCheck,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { FaqSection } from '@/src/components/landing/FaqSection';
import { HeroDashboardPreview } from '@/src/components/landing/HeroDashboardPreview';
import {
  AUDIENCE_PROFILES,
  AUTOPILOT_INSIGHTS,
  HOW_IT_WORKS_STEPS,
  PLATFORM_FEATURES,
  PLATFORM_INTEGRATIONS,
} from '@/src/components/landing/LandingData';
import { PricingSection } from '@/src/components/landing/PricingSection';
import { WorkforceShowcase } from '@/src/components/landing/WorkforceShowcase';
import { Reveal } from '@/src/components/shared/Reveal';
import { Button, Card, Heading, Text } from '@/src/components/ui';
import { BRAND } from '@/src/constants/brand';
import { ROUTES } from '@/src/constants/routes';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

const PROBLEM_POINTS = [
  'Jumping between email, chat apps, spreadsheets, and project boards breaks your focus.',
  'Repetitive client follow-ups, folder setups, and invoice reminders eat into productive hours.',
  'Important enquiries and project deadlines slip when client information is scattered.',
];

const SOLUTION_POINTS = [
  'Manage client conversations, projects, files, and finances from one central workspace.',
  'Delegate routine admin to specialised AI assistants tailored to the way you work.',
  'Keep final approval over client replies, scheduled posts, and important workflow actions.',
];

export function LandingPage() {
  useDocumentTitle();
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.slice(1);
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const scrollToFeatures = () => {
    const element = document.getElementById('features');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="relative border-b border-line bg-canvas">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[440px] ambient-hero-red"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
          <div className="space-y-6 lg:col-span-5">
            <p className="text-sm font-medium text-accent">{BRAND.name}</p>

            <Heading as="h1" scale="display">
              Your Work. Your AI Workforce. One Platform.
            </Heading>

            <Text size="lg" tone="secondary" className="max-w-xl">
              Take control of your digital work with an intelligent AI workforce that
              helps you manage clients, organise projects, handle communications and
              automate repetitive tasks.
            </Text>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link to={ROUTES.SIGNUP}>
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Get Started Free
                </Button>
              </Link>
              <Button variant="outline" size="lg" onClick={scrollToFeatures}>
                Explore Features
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 text-xs text-ink-secondary">
              <span>Specialised AI Assistants</span>
              <span aria-hidden="true">·</span>
              <span>Human Approval Controls</span>
              <span aria-hidden="true">·</span>
              <span>One Central Workspace</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <HeroDashboardPreview />
          </div>
        </div>
      </section>

      {/* 2. PROBLEM AND SOLUTION */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="max-w-3xl space-y-3">
              <p className="text-sm font-medium text-accent">Why AUTOPILOT AI</p>
              <Heading as="h2" scale="section">
                Too Much Work. Too Many Tools. One Smarter Way.
              </Heading>
              <Text tone="secondary">
                Freelancers, creators, and growing teams lose hours every week switching
                between disconnected apps, repeating manual admin, and trying to keep
                track of client updates. AUTOPILOT AI brings your work together into one
                central workspace supported by specialised AI assistants.
              </Text>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Reveal>
              <Card padding="lg" className="h-full">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-ink-secondary">
                    <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-ink">
                      The Cost of Scattered Tools
                    </h3>
                    <p className="text-xs text-ink-secondary">
                      When everyday work lives across too many separate apps
                    </p>
                  </div>
                </div>

                <ul className="mt-6 space-y-3.5 border-t border-line pt-5">
                  {PROBLEM_POINTS.map((point) => (
                    <li
                      key={point}
                      className="text-sm leading-relaxed text-ink-secondary"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>

            <Reveal delay={0.05}>
              <Card padding="lg" variant="elevated" className="h-full border-accent/45">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-accent/50 bg-brand-gradient text-ink">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-ink">
                      One Central Workspace with AUTOPILOT AI
                    </h3>
                    <p className="text-xs text-accent-soft">
                      Clear coordination across clients, projects, and tasks
                    </p>
                  </div>
                </div>

                <ul className="mt-6 space-y-3.5 border-t border-line pt-5">
                  {SOLUTION_POINTS.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-ink"
                    >
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 3. CORE FEATURES */}
      <section id="features" className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-accent">Core Features</p>
              <Heading as="h2" scale="section">
                Everything you need to run your daily operations
              </Heading>
              <Text tone="secondary">
                Nine integrated capabilities built to keep your clients, projects, files,
                communications, and finances organised in one place.
              </Text>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal key={feature.id} delay={Math.min(index * 0.03, 0.18)}>
                  <Card
                    padding="md"
                    className="group h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-elevated"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-accent transition-colors group-hover:border-accent/50">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-semibold text-ink group-hover:text-accent-soft transition-colors">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {feature.description}
                    </p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SPECIALISED AI WORKFORCE SHOWCASE */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-accent">Meet Your AI Workforce</p>
              <Heading as="h2" scale="section">
                Specialised assistants configured around how you work
              </Heading>
              <Text tone="secondary">
                Select any assistant below to see what it handles. Enable the roles you
                need and set clear rules for what requires your review.
              </Text>
            </div>
          </Reveal>

          <WorkforceShowcase />
        </div>
      </section>

      {/* 4. WHO IT IS FOR */}
      <section id="solutions" className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-accent">Who It Is For</p>
              <Heading as="h2" scale="section">
                Practical support for independent professionals and teams
              </Heading>
              <Text tone="secondary">
                Whether you work solo with a handful of clients or manage delivery across
                an agency, AUTOPILOT AI adapts to your daily workload.
              </Text>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {AUDIENCE_PROFILES.map((audience, index) => {
              const Icon = audience.icon;
              return (
                <Reveal key={audience.id} delay={index * 0.04}>
                  <Card
                    padding="lg"
                    className="h-full transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-accent">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-lg font-semibold text-ink">
                        {audience.title}
                      </h3>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                      {audience.value}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-line pt-4">
                      {audience.outcomes.map((outcome) => (
                        <li
                          key={outcome}
                          className="flex items-center gap-2 text-xs font-medium text-ink"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                          <span>{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-accent">How It Works</p>
              <Heading as="h2" scale="section">
                Get up and running in five clear steps
              </Heading>
              <Text tone="secondary">
                Set up your workspace around your own tools, preferences, and approval
                comfort level.
              </Text>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((item, index) => (
              <Reveal key={item.step} delay={index * 0.05}>
                <Card padding="md" className="h-full flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-lg font-bold tabular-nums text-accent">
                      Step {Number(item.step)}
                    </span>
                    <h3 className="mt-3 text-base font-semibold text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {item.description}
                    </p>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. AI RECOMMENDATIONS */}
      <section className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="max-w-3xl space-y-3">
              <p className="text-sm font-medium text-accent">AUTOPILOT INSIGHTS</p>
              <Heading as="h2" scale="section">
                Your AI Doesn&apos;t Just Work. It Helps You Improve.
              </Heading>
              <Text tone="secondary">
                Using the authorised data available in your workspace, AUTOPILOT INSIGHTS
                can spot emerging opportunities, highlight potential problems early, and
                suggest practical ways to save time and serve clients better.
              </Text>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {AUTOPILOT_INSIGHTS.map((insight, index) => (
              <Reveal key={insight.id} delay={index * 0.05}>
                <Card
                  padding="lg"
                  className="h-full transition-colors duration-150 hover:border-line-strong"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-accent">
                      {insight.category}
                    </span>
                    <Lightbulb className="h-4 w-4 text-accent-soft" aria-hidden="true" />
                  </div>

                  <h3 className="mt-3 text-lg font-semibold text-ink">
                    {insight.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {insight.observation}
                  </p>

                  <div className="mt-5 rounded-lg border border-line bg-canvas p-3.5">
                    <p className="text-xs font-medium text-ink-secondary">
                      Suggested Improvement
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink">
                      {insight.recommendedAction}
                    </p>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INTEGRATIONS */}
      <section id="integrations" className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-3">
                <p className="text-sm font-medium text-accent">Integrations</p>
                <Heading as="h2" scale="section">
                  Connect the tools you already rely on
                </Heading>
                <Text tone="secondary">
                  Bring together email, cloud storage, calendars, client messaging, and
                  social channels in one organised place.
                </Text>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-line bg-card px-4 py-3 text-xs text-ink-secondary max-w-md">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  Supported features for each platform depend on official API access and
                  the permissions you choose to grant.
                </span>
              </div>
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {PLATFORM_INTEGRATIONS.map((integration, index) => {
              const Icon = integration.icon;
              return (
                <Reveal key={integration.name} delay={Math.min(index * 0.03, 0.2)}>
                  <Card
                    padding="md"
                    className="group h-full transition-all duration-150 hover:-translate-y-0.5 hover:border-line-strong"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-accent transition-colors group-hover:border-accent/50">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-ink">
                      {integration.name}
                    </h3>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {integration.category}
                    </p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. PRICING */}
      <PricingSection />

      {/* 9. FAQ */}
      <FaqSection />

      {/* 10. FINAL CALL TO ACTION */}
      <section className="bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <div className="relative overflow-hidden rounded-2xl border border-line bg-card px-6 py-12 shadow-subtle sm:px-12 sm:py-16">
              <div
                className="pointer-events-none absolute inset-0 ambient-cta-red"
                aria-hidden="true"
              />

              <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-accent">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{BRAND.tagline}</span>
                  </div>
                  <Heading as="h2" scale="title" className="text-3xl sm:text-4xl">
                    Spend Less Time Managing Work. More Time Getting It Done.
                  </Heading>
                  <Text size="lg" tone="secondary">
                    Build your AI workforce and bring your digital operations together.
                  </Text>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Link to={ROUTES.SIGNUP}>
                    <Button
                      variant="primary"
                      size="lg"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Get Started Free
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
