import { Workflow } from 'lucide-react';
import { ModulePlaceholder } from '@/src/components/shared/ModulePlaceholder';

export function AutomationsPage() {
  return (
    <ModulePlaceholder
      title="Automations"
      description="Automate recurring tasks, client follow-ups, and file organisation with approval checkpoints."
      icon={<Workflow className="h-5 w-5" />}
      emptyTitle="Create your first workflow automation"
      emptyDescription="Turn repeated weekly follow-ups, file filing, or deadline reminders into reliable automations that keep you in control."
      actionLabel="Workflow Guide"
      modalDetails="Automations trigger when new emails, calendar events, or files arrive—and pause for your sign-off whenever an external action is involved."
      plannedCapabilities={[
        {
          title: 'Trigger Rules',
          description: 'Start workflows on new client emails, uploaded briefs, or weekly schedules.',
          readiness: 'Event & schedule triggers',
        },
        {
          title: 'Approval Gates',
          description: 'Hold outgoing client messages or social posts in your approval queue before dispatch.',
          readiness: 'Approval-first',
        },
        {
          title: 'Run History',
          description: 'Track completed runs and see what each automation prepared for your workspace.',
          readiness: 'Clear run logs',
        },
      ]}
    />
  );
}
