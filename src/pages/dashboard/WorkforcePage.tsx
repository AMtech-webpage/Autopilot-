import { Bot } from 'lucide-react';
import { ModulePlaceholder } from '@/src/components/shared/ModulePlaceholder';

export function WorkforcePage() {
  return (
    <ModulePlaceholder
      title="AI Workforce"
      description="Configure your specialised AI assistants, responsibilities, and approval rules."
      icon={<Bot className="h-5 w-5" />}
      emptyTitle="Choose the assistants that fit your workflow"
      emptyDescription="Enable specialised roles such as Email Assistant, Project Manager AI, or Finance Assistant and decide which actions wait for your approval."
      actionLabel="Approval Rules"
      modalDetails="Your AI Workforce lets you customise each assistant's tone, working boundaries, and approval checkpoints so routine admin runs safely."
      plannedCapabilities={[
        {
          title: 'Specialised Roles',
          description: 'Assign focused responsibilities across email, clients, projects, social, and finance.',
          readiness: '8 assistant roles',
        },
        {
          title: 'Approval Boundaries',
          description: 'Require your review before sending client replies, publishing posts, or updating records.',
          readiness: 'Human-in-the-loop',
        },
        {
          title: 'Activity History',
          description: 'See a clear summary of every draft and update prepared by your assistants.',
          readiness: 'Audit visibility',
        },
      ]}
    />
  );
}
