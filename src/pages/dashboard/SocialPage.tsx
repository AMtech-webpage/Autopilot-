import { Share2 } from 'lucide-react';
import { ModulePlaceholder } from '@/src/components/shared/ModulePlaceholder';

export function SocialPage() {
  return (
    <ModulePlaceholder
      title="Social Publisher"
      description="Plan your content calendar, review post drafts, and publish across connected channels."
      icon={<Share2 className="h-5 w-5" />}
      emptyTitle="Connect social accounts to start scheduling"
      emptyDescription="Link your supported social channels in Integrations so Social Media AI can prepare drafts for your approval."
      actionLabel="Publishing Rules"
      modalDetails="Social Publisher holds every scheduled post for your sign-off before publishing to connected channels such as LinkedIn, Instagram, Facebook, TikTok, or YouTube."
      plannedCapabilities={[
        {
          title: 'Content Calendar',
          description: 'Plan upcoming posts across supported channels without switching dashboards.',
          readiness: 'Calendar view',
        },
        {
          title: 'Channel Formatting',
          description: 'Adapt announcements and project wins cleanly for each social network.',
          readiness: 'Social Media AI',
        },
        {
          title: 'Sign-Off Controls',
          description: 'Ensure nothing publishes externally until you review and approve the draft.',
          readiness: 'Approval required',
        },
      ]}
    />
  );
}
