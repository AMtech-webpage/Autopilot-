import type { ReactNode } from 'react';
import { Heading, Text } from '@/src/components/ui';

interface PageHeaderProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5 max-w-2xl">
        <Heading as="h1" scale="title">
          {title}
        </Heading>
        <Text size="sm" tone="secondary">
          {description}
        </Text>
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
