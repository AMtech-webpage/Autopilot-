import type { ReactNode } from 'react';
import { Card } from './Card';
import { Heading, Text } from './Typography';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryNote?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryNote,
}: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
      <div className="flex items-start gap-4 max-w-2xl">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-accent">
          {icon}
        </div>
        <div className="space-y-1.5">
          <Heading as="h3" scale="card">
            {title}
          </Heading>
          <Text size="sm" tone="secondary">
            {description}
          </Text>
          {secondaryNote ? (
            <Text size="xs" tone="muted" className="pt-1">
              {secondaryNote}
            </Text>
          ) : null}
        </div>
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </Card>
  );
}
