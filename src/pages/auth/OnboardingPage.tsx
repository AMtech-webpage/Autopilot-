import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  LogIn,
  Plug,
  ShieldAlert,
  SkipForward,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Heading, Input, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import {
  deriveRecommendations,
  getDefaultOnboardingProfile,
  onboardingService,
} from '@/src/services/onboarding.service';
import type { OnboardingProfile, OnboardingRole } from '@/src/types/platform';

const PRIMARY_USE_OPTIONS = [
  'Client communication & inbox triage',
  'Project & deadline coordination',
  'Workflow & task automation',
  'Social content planning',
  'Invoice & retainer tracking',
];

const ROLE_OPTIONS: { value: OnboardingRole; label: string; summary: string }[] = [
  { value: 'freelancer', label: 'Freelancer', summary: 'Independent consultant managing clients & retainers' },
  { value: 'developer', label: 'Developer', summary: 'Software engineer, indie hacker, or technical builder' },
  { value: 'content_creator', label: 'Content Creator', summary: 'Creator managing brand partnerships & publishing' },
  { value: 'remote_worker', label: 'Remote Worker', summary: 'Async contributor coordinating meetings, docs & tasks' },
  { value: 'agency', label: 'Agency', summary: 'Multi-client studio delivering creative or ops services' },
  { value: 'business_owner', label: 'Business Owner', summary: 'Founder overseeing operations, billing & team' },
];

const ROLE_SERVICES_MAP: Record<OnboardingRole, string[]> = {
  freelancer: ['Design & Creative', 'Consulting & Strategy', 'Copywriting', 'Operations Support', 'Coaching'],
  developer: ['Web & App Engineering', 'SaaS Product Building', 'API Integrations', 'Technical Consulting', 'Maintenance Retainers'],
  content_creator: ['Short-form Video', 'Newsletter & Writing', 'Social Campaigns', 'Brand Sponsorships', 'Community Management'],
  remote_worker: ['Product Management', 'Customer Success', 'Operations & Admin', 'Research & Reporting', 'Cross-team Coordination'],
  agency: ['Performance Marketing', 'Web & Brand Studio', 'Automation Consulting', 'Client Account Management', 'Content Production'],
  business_owner: ['B2B Services', 'E-commerce Operations', 'Client Onboarding', 'Finance & Invoicing', 'Team Coordination'],
};

const CURRENT_APPS_OPTIONS = [
  'Gmail',
  'Google Drive',
  'Google Calendar',
  'WhatsApp Business',
  'Slack',
  'Notion',
  'Trello',
  'Asana',
  'Instagram',
  'LinkedIn',
  'Paystack',
  'Stripe',
];

const REPETITIVE_TASK_OPTIONS = [
  'Sorting client emails & drafting replies',
  'Following up on unanswered proposals',
  'Creating tasks from client messages',
  'Organising uploaded client briefs & files',
  'Scheduling social posts & recaps',
  'Tracking overdue invoices & reminders',
];

const RESPONSIBILITY_OPTIONS = [
  'Triage inbox & prepare approval-gated drafts',
  'Track client follow-ups & CRM notes',
  'Turn plain-English requests into workflows',
  'Summarise uploaded briefs & meeting notes',
  'Prepare weekly deliverable & deadline digests',
];

const VOLUME_OPTIONS = ['1-5', '6-15', '16-40', '40+'];

const CHALLENGE_OPTIONS = [
  'Scattered conversations across email & chat apps',
  'Missed client follow-ups or deadlines',
  'Too much manual copy-pasting between tools',
  'Hard to keep clients updated without interrupting deep work',
  'Unclear AI costs or unreliable automations',
];

const TOTAL_STEPS = 5;

function toggleArrayItem(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function OnboardingPage() {
  useDocumentTitle('Workspace Onboarding');
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoadingSession } = useAuth();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<OnboardingProfile>(getDefaultOnboardingProfile);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setForm(getDefaultOnboardingProfile());
      setIsLoadingProfile(false);
      return;
    }

    setIsLoadingProfile(true);
    onboardingService.loadProfile(user.id).then((res) => {
      if (!active) return;
      if (res.profile) {
        setForm(res.profile);
      }
      if (res.error) {
        setSaveFailed(true);
        setSaveMessage(res.error);
      }
      setIsLoadingProfile(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const recommendations = useMemo(() => deriveRecommendations(form), [form]);
  const conditionalServices = ROLE_SERVICES_MAP[form.roleCategory];

  const handleSaveAndFinish = async (skipped = false) => {
    setIsSaving(true);
    setSaveMessage(null);
    setSaveFailed(false);
    const result = await onboardingService.saveProfile(user?.id ?? null, {
      ...form,
      skipped,
    });
    setIsSaving(false);
    setSaveMessage(result.message);
    setSaveFailed(!result.ok || !result.persistedToDatabase);
    if (result.ok && result.persistedToDatabase) {
      setTimeout(() => navigate(ROUTES.DASHBOARD), 500);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Card padding="lg" variant="elevated">
        <div className="space-y-6">
          {!isLoadingSession && !isAuthenticated ? (
            <div className="flex flex-col gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Sign in to save your onboarding answers permanently to your Supabase account.
                </span>
              </div>
              <Link to={`${ROUTES.LOGIN}?redirect=${encodeURIComponent(ROUTES.ONBOARDING)}`}>
                <Button variant="primary" size="sm" leftIcon={<LogIn className="h-3.5 w-3.5" />}>
                  Sign In
                </Button>
              </Link>
            </div>
          ) : null}

          {isLoadingProfile ? (
            <p className="text-xs text-ink-muted">Loading your saved workspace preferences...</p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-accent">
                Personalised Workspace Setup
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Optional setup—edit anytime from Profile &amp; Account.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-ink-secondary">
                Step {step} of {TOTAL_STEPS}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSaveAndFinish(true)}
                isLoading={isSaving}
                leftIcon={<SkipForward className="h-3.5 w-3.5" />}
              >
                Skip for now
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className={`h-1.5 rounded-full transition-colors ${
                  index <= step ? 'bg-brand-gradient' : 'bg-line'
                }`}
              />
            ))}
          </div>

          {step === 1 ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <Heading as="h1" scale="card" className="text-xl">
                  What best describes your role and primary goals?
                </Heading>
                <Text size="sm" tone="secondary">
                  Select how you plan to use AUTOPILOT AI and your primary role category.
                </Text>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">1. Primary use of AUTOPILOT AI (multi-select)</p>
                <div className="flex flex-wrap gap-2">
                  {PRIMARY_USE_OPTIONS.map((option) => {
                    const active = form.primaryUse.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            primaryUse: toggleArrayItem(prev.primaryUse, option),
                          }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                <Input
                  label="Custom goal (optional)"
                  placeholder="Describe another workflow you want to streamline..."
                  value={form.primaryUseCustom}
                  onChange={(e) => setForm((p) => ({ ...p, primaryUseCustom: e.target.value }))}
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">2. Your role</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ROLE_OPTIONS.map((role) => {
                    const active = form.roleCategory === role.value;
                    return (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            roleCategory: role.value,
                            servicesProvided: [],
                          }))
                        }
                        className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-elevated'
                            : 'border-line bg-canvas hover:border-line-strong'
                        }`}
                      >
                        <p className="text-sm font-semibold text-ink">{role.label}</p>
                        <p className="mt-1 text-xs text-ink-secondary">{role.summary}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <Heading as="h1" scale="card" className="text-xl">
                  Services &amp; active applications
                </Heading>
                <Text size="sm" tone="secondary">
                  Tailored options for your{' '}
                  <span className="capitalize text-ink">
                    {form.roleCategory.replace('_', ' ')}
                  </span>{' '}
                  workflow and existing stack.
                </Text>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">3. Services or deliverables you provide</p>
                <div className="flex flex-wrap gap-2">
                  {conditionalServices.map((service) => {
                    const active = form.servicesProvided.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            servicesProvided: toggleArrayItem(p.servicesProvided, service),
                          }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {service}
                      </button>
                    );
                  })}
                </div>
                <Input
                  label="Other services (optional)"
                  placeholder="e.g. Legal drafting, Shopify consulting"
                  value={form.servicesCustom}
                  onChange={(e) => setForm((p) => ({ ...p, servicesCustom: e.target.value }))}
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">4. Applications you already use</p>
                <div className="flex flex-wrap gap-2">
                  {CURRENT_APPS_OPTIONS.map((app) => {
                    const active = form.currentApps.includes(app);
                    return (
                      <button
                        key={app}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            currentApps: toggleArrayItem(p.currentApps, app),
                          }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {app}
                      </button>
                    );
                  })}
                </div>
                <Input
                  label="Other applications (optional)"
                  placeholder="e.g. Linear, HubSpot, Dropbox"
                  value={form.currentAppsCustom}
                  onChange={(e) => setForm((p) => ({ ...p, currentAppsCustom: e.target.value }))}
                />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <Heading as="h1" scale="card" className="text-xl">
                  Repetitive tasks &amp; AI responsibilities
                </Heading>
                <Text size="sm" tone="secondary">
                  Tell your AI workforce what drains time today and where approval boundaries matter.
                </Text>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">5. Repetitive, time-consuming tasks</p>
                <div className="flex flex-wrap gap-2">
                  {REPETITIVE_TASK_OPTIONS.map((task) => {
                    const active = form.repetitiveTasks.includes(task);
                    return (
                      <button
                        key={task}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            repetitiveTasks: toggleArrayItem(p.repetitiveTasks, task),
                          }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {task}
                      </button>
                    );
                  })}
                </div>
                <Input
                  label="Other repetitive work (optional)"
                  placeholder="Describe any manual routine..."
                  value={form.repetitiveTasksCustom}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, repetitiveTasksCustom: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">6. Desired AI workforce responsibilities</p>
                <div className="flex flex-wrap gap-2">
                  {RESPONSIBILITY_OPTIONS.map((item) => {
                    const active = form.desiredResponsibilities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            desiredResponsibilities: toggleArrayItem(
                              p.desiredResponsibilities,
                              item
                            ),
                          }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <Input
                  label="Custom assistant rule (optional)"
                  placeholder="e.g. Always require review before replying to VIP clients"
                  value={form.desiredResponsibilitiesCustom}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, desiredResponsibilitiesCustom: e.target.value }))
                  }
                />
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <Heading as="h1" scale="card" className="text-xl">
                  Client volume &amp; productivity bottlenecks
                </Heading>
                <Text size="sm" tone="secondary">
                  Helps size notification digests, CRM views, and recommended workflows.
                </Text>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">7. Active clients or concurrent projects</p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {VOLUME_OPTIONS.map((vol) => {
                    const active = form.clientProjectVolume === vol;
                    return (
                      <button
                        key={vol}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, clientProjectVolume: vol }))}
                        className={`rounded-lg border px-3 py-3 font-mono text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {vol}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-ink">8. Main productivity challenges</p>
                <div className="flex flex-wrap gap-2">
                  {CHALLENGE_OPTIONS.map((item) => {
                    const active = form.productivityChallenges.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            productivityChallenges: toggleArrayItem(
                              p.productivityChallenges,
                              item
                            ),
                          }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <Input
                  label="Other challenge (optional)"
                  placeholder="Anything else slowing your week down?"
                  value={form.productivityChallengesCustom}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, productivityChallengesCustom: e.target.value }))
                  }
                />
              </div>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <Heading as="h1" scale="card" className="text-xl">
                  Your tailored workspace plan
                </Heading>
                <Text size="sm" tone="secondary">
                  Based on your answers, AUTOPILOT AI highlights these assistants and integrations first.
                </Text>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-canvas p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                    <span>Recommended AI Agents</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink-secondary">
                    {recommendations.agents.map((slug) => (
                      <li key={slug} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        <span className="capitalize">{slug.replace(/-/g, ' ')}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-line bg-canvas p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                    <Plug className="h-4 w-4" aria-hidden="true" />
                    <span>Suggested Integrations</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink-secondary">
                    {recommendations.integrations.map((slug) => (
                      <li key={slug} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        <span className="capitalize">{slug.replace(/_/g, ' ')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {saveMessage ? (
                <div
                  className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                    saveFailed
                      ? 'border-status-danger/40 bg-status-danger/10 text-red-200'
                      : 'border-status-success/40 bg-status-success/10 text-emerald-200'
                  }`}
                >
                  {saveMessage}
                </div>
              ) : null}
            </div>
          ) : null}

          {step !== 5 && saveMessage && saveFailed ? (
            <div className="rounded-lg border border-status-danger/40 bg-status-danger/10 px-3.5 py-2.5 text-xs text-red-200">
              {saveMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Back
            </Button>

            {step < TOTAL_STEPS ? (
              <Button
                variant="primary"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                isLoading={isSaving}
                disabled={!isAuthenticated}
                onClick={() => handleSaveAndFinish(false)}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Save &amp; Enter Dashboard
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
