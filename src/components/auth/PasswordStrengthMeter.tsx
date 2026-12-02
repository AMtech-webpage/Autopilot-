import { Check } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import type { PasswordStrengthAssessment } from '@/src/types/auth';

export function evaluatePasswordStrength(password: string): PasswordStrengthAssessment {
  const checks = {
    minLength: password.length >= 8,
    hasMixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return {
      level: 'empty',
      score: 0,
      label: 'Enter a password',
      checks,
    };
  }

  const passedCount = Object.values(checks).filter(Boolean).length;
  const bonusLength = password.length >= 12 ? 1 : 0;
  const rawScore = Math.min(4, passedCount + (passedCount >= 3 ? bonusLength : 0));

  if (!checks.minLength || rawScore <= 1) {
    return { level: 'weak', score: 1, label: 'Weak', checks };
  }
  if (rawScore === 2) {
    return { level: 'fair', score: 2, label: 'Fair', checks };
  }
  if (rawScore === 3) {
    return { level: 'good', score: 3, label: 'Good', checks };
  }
  return { level: 'strong', score: 4, label: 'Strong', checks };
}

interface PasswordStrengthMeterProps {
  password: string;
}

const segmentColors: Record<number, string> = {
  1: 'bg-status-danger',
  2: 'bg-status-warning',
  3: 'bg-accent-soft',
  4: 'bg-status-success',
};

const labelColors: Record<number, string> = {
  0: 'text-ink-muted',
  1: 'text-red-300',
  2: 'text-amber-300',
  3: 'text-accent-soft',
  4: 'text-emerald-300',
};

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const assessment = evaluatePasswordStrength(password);

  if (!password) {
    return null;
  }

  return (
    <div className="space-y-2.5 pt-1" aria-live="polite">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-ink-secondary">Password strength</span>
        <span className={cn('font-medium', labelColors[assessment.score])}>
          {assessment.label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => {
          const active = assessment.score >= step;
          return (
            <div
              key={step}
              className={cn(
                'h-1.5 rounded-full transition-colors duration-200',
                active ? segmentColors[assessment.score] : 'bg-line'
              )}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <RequirementRow met={assessment.checks.minLength} label="8+ characters" />
        <RequirementRow met={assessment.checks.hasMixedCase} label="Upper & lowercase" />
        <RequirementRow met={assessment.checks.hasNumber} label="At least one number" />
        <RequirementRow met={assessment.checks.hasSymbol} label="Special character" />
      </div>
    </div>
  );
}

function RequirementRow({ met, label }: { met: boolean; label: string }) {
  return (
    <div className={cn('flex items-center gap-1.5', met ? 'text-ink' : 'text-ink-muted')}>
      <span
        className={cn(
          'inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors',
          met ? 'border-status-success/60 bg-status-success/15 text-emerald-300' : 'border-line'
        )}
      >
        {met ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : null}
      </span>
      <span>{label}</span>
    </div>
  );
}
