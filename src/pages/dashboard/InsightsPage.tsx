import { useMemo, useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AUTOPILOT_INSIGHTS } from '@/src/components/landing/LandingData';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Button, Card, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';

const INSIGHT_CATEGORIES = [
  'All',
  'Client Communication',
  'Project Delivery',
  'Time Savings',
  'Content Planning',
] as const;

const TARGET_ROUTES: Record<string, { label: string; to: string }> = {
  'response-times': { label: 'Open Unified Inbox', to: ROUTES.INBOX },
  'overdue-tasks': { label: 'Review Projects & Tasks', to: ROUTES.PROJECTS },
  'repetitive-work': { label: 'Configure Automations', to: ROUTES.AUTOMATIONS },
  'content-performance': { label: 'Open Social Publisher', to: ROUTES.SOCIAL },
};

export function InsightsPage() {
  useDocumentTitle('AUTOPILOT INSIGHTS');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const visibleInsights = useMemo(() => {
    if (selectedCategory === 'All') return AUTOPILOT_INSIGHTS;
    return AUTOPILOT_INSIGHTS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="AUTOPILOT INSIGHTS"
        description="Practical recommendations derived from your workspace workflows, client response times, and project deadlines."
        action={
          <Link to={ROUTES.AUTOMATIONS}>
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Manage Automations
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface p-1.5">
        {INSIGHT_CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                active
                  ? 'bg-brand-gradient text-ink shadow-accent-sm'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleInsights.map((insight) => {
          const target = TARGET_ROUTES[insight.id] ?? {
            label: 'Open AI Workforce',
            to: ROUTES.WORKFORCE,
          };

          return (
            <Card key={insight.id} padding="lg" className="flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-accent">{insight.category}</span>
                  <Lightbulb className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                </div>

                <h2 className="text-lg font-semibold text-ink">{insight.title}</h2>
                <Text size="sm" tone="secondary">
                  {insight.observation}
                </Text>

                <div className="border-t border-line pt-3">
                  <p className="text-xs font-medium text-ink-secondary">Recommended action</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink">
                    {insight.recommendedAction}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <Link
                  to={target.to}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-soft transition-colors hover:text-accent hover:underline"
                >
                  <span>{target.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
