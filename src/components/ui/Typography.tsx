import type { HTMLAttributes } from 'react';
import { cn } from '@/src/lib/cn';

type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
type HeadingScale = 'display' | 'title' | 'section' | 'card';

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel;
  scale?: HeadingScale;
}

const scaleClasses: Record<HeadingScale, string> = {
  display: 'text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-ink',
  title: 'text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-ink',
  section: 'text-xl sm:text-2xl font-semibold leading-snug tracking-tight text-ink',
  card: 'text-base sm:text-lg font-semibold leading-snug tracking-tight text-ink',
};

export function Heading({
  as: Tag = 'h2',
  scale = 'section',
  className,
  children,
  ...props
}: HeadingProps) {
  return (
    <Tag className={cn(scaleClasses[scale], className)} {...props}>
      {children}
    </Tag>
  );
}

type TextTone = 'primary' | 'secondary' | 'muted';
type TextSize = 'lg' | 'base' | 'sm' | 'xs';

export interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  tone?: TextTone;
  size?: TextSize;
}

const toneClasses: Record<TextTone, string> = {
  primary: 'text-ink',
  secondary: 'text-ink-secondary',
  muted: 'text-ink-muted',
};

const sizeClasses: Record<TextSize, string> = {
  lg: 'text-base sm:text-lg leading-relaxed',
  base: 'text-sm sm:text-base leading-relaxed',
  sm: 'text-sm leading-relaxed',
  xs: 'text-xs leading-normal',
};

export function Text({
  tone = 'secondary',
  size = 'base',
  className,
  children,
  ...props
}: TextProps) {
  return (
    <p className={cn(toneClasses[tone], sizeClasses[size], className)} {...props}>
      {children}
    </p>
  );
}

export function MonoValue({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn('font-mono tabular-nums text-ink', className)} {...props}>
      {children}
    </span>
  );
}
