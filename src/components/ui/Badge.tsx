import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/src/lib/cn';
import type { BadgeVariant } from '@/src/types/ui';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-canvas text-ink-secondary border-line',
  info: 'bg-accent/12 text-accent-soft border-accent/35',
  success: 'bg-status-success/12 text-emerald-300 border-status-success/35',
  warning: 'bg-status-warning/12 text-amber-300 border-status-warning/35',
  danger: 'bg-status-danger/12 text-red-300 border-status-danger/35',
};

export function Badge({
  variant = 'neutral',
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {icon ? (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </span>
  );
}
