import { Activity } from 'lucide-react';
import { ModulePlaceholder } from '@/src/components/shared/ModulePlaceholder';

export function AnalyticsPage() {
  return (
    <ModulePlaceholder
      title="Analytics"
      description="Operational throughput, execution reliability, and workspace usage reporting."
      icon={<Activity className="h-5 w-5" />}
      emptyTitle="Analytics reporting awaits live execution events"
      emptyDescription="Charts and tabular performance breakdowns will populate exclusively from verified backend run logs—no fabricated metrics are shown here."
      actionLabel="Telemetry Scope"
      modalDetails="Analytics queries will aggregate actual workflow durations, error rates, and operator review times stored in Supabase."
      plannedCapabilities={[
        {
          title: 'Execution Cadence',
          description: 'Completed vs. failed workflow runs with tabular time-series alignment.',
          readiness: 'Typography Ready',
        },
        {
          title: 'Review Latency',
          description: 'Measure turnaround time on human-in-the-loop approval checkpoints.',
          readiness: 'Awaiting Events',
        },
        {
          title: 'Usage Accounting',
          description: 'Transparent resource consumption per workspace module.',
          readiness: 'Awaiting Backend',
        },
      ]}
    />
  );
}
