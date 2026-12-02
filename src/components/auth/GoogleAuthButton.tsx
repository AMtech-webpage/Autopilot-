import { Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/cn';

interface GoogleAuthButtonProps {
  label?: string;
  isLoading?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}

export function GoogleAuthButton({
  label = 'Continue with Google',
  isLoading = false,
  disabled = false,
  onClick,
  className,
}: GoogleAuthButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-line bg-card px-4 text-sm font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-elevated cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0 text-ink-secondary" aria-hidden="true" />
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0 text-ink"
        >
          <path
            d="M21.8 12.227c0-.709-.064-1.39-.182-2.045H12v3.868h5.482a4.686 4.686 0 0 1-2.032 3.073v2.554h3.29c1.928-1.777 3.06-4.395 3.06-7.45Z"
            fill="currentColor"
            fillOpacity="0.92"
          />
          <path
            d="M12 22c2.755 0 5.064-.914 6.75-2.473l-3.29-2.554c-.914.614-2.082.977-3.46.977-2.66 0-4.914-1.795-5.718-4.209H2.882v2.636A9.996 9.996 0 0 0 12 22Z"
            fill="currentColor"
            fillOpacity="0.72"
          />
          <path
            d="M6.282 13.741A5.996 5.996 0 0 1 5.968 12c0-.605.109-1.191.314-1.741V7.623H2.882A9.996 9.996 0 0 0 2 12c0 1.614.386 3.141 1.082 4.377l3.2-2.636Z"
            fill="currentColor"
            fillOpacity="0.56"
          />
          <path
            d="M12 6.05c1.5 0 2.845.514 3.905 1.523l2.927-2.927C17.059 3.005 14.75 2 12 2a9.996 9.996 0 0 0-9.118 5.623l3.4 2.636C7.086 7.845 9.34 6.05 12 6.05Z"
            fill="currentColor"
            fillOpacity="0.86"
          />
        </svg>
      )}
      <span>{label}</span>
    </button>
  );
}
