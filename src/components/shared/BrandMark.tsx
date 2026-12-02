import { Link } from 'react-router-dom';
import { BRAND } from '@/src/constants/brand';
import { ROUTES } from '@/src/constants/routes';
import { cn } from '@/src/lib/cn';

interface BrandMarkProps {
  to?: string;
  compact?: boolean;
  className?: string;
}

export function BrandMark({ to = ROUTES.HOME, compact = false, className }: BrandMarkProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="7"
          fill="var(--color-bg-card)"
          stroke="var(--color-border-default)"
          strokeWidth="1.5"
        />
        <path
          d="M8.5 19.5L14 7.5L19.5 19.5"
          stroke="url(#autopilot-brand-grad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10.75 15.5H17.25"
          stroke="var(--color-accent-primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient
            id="autopilot-brand-grad"
            x1="8.5"
            y1="7.5"
            x2="20"
            y2="19.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="var(--color-accent-primary)" />
            <stop offset="1" stopColor="var(--color-accent-soft)" />
          </linearGradient>
        </defs>
      </svg>

      {!compact ? (
        <span className="text-base font-bold tracking-tight text-ink">
          {BRAND.name}
        </span>
      ) : null}
    </span>
  );

  return (
    <Link to={to} className="inline-flex items-center whitespace-nowrap shrink-0">
      {content}
    </Link>
  );
}
