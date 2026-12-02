import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthWorkspaceShowcase } from '@/src/components/auth/AuthWorkspaceShowcase';
import { GoogleAuthButton } from '@/src/components/auth/GoogleAuthButton';
import {
  LegalSummaryModal,
  type LegalDocumentType,
} from '@/src/components/auth/LegalSummaryModal';
import {
  evaluatePasswordStrength,
  PasswordStrengthMeter,
} from '@/src/components/auth/PasswordStrengthMeter';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { Badge, Button, Card, Heading, Input, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupPage() {
  useDocumentTitle('Create Account');
  const navigate = useNavigate();
  const { signUp, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const selectedPlan = searchParams.get('plan');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalDocumentType>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isBusy = isSubmitting || isGoogleLoading;

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const strength = evaluatePasswordStrength(password);

    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Enter your full name (at least 2 characters).';
    }
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!strength.checks.minLength) {
      nextErrors.password = 'Password must be at least 8 characters.';
    } else if (strength.score < 2) {
      nextErrors.password = 'Include uppercase, numbers, or symbols for a stronger password.';
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      nextErrors.terms = 'Please accept the Terms of Service and Privacy Policy to continue.';
    }

    setErrors(nextErrors);
    setAuthError(null);
    setSuccessMessage(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const result = await signUp({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
        selectedPlan,
      });

      if (result.ok) {
        if (result.redirectTo && !result.requiresEmailConfirmation) {
          navigate(result.redirectTo, { replace: true });
          return;
        }
        setSuccessMessage(result.message);
        return;
      }

      setAuthError(result.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (isBusy) return;
    setAuthError(null);
    setSuccessMessage(null);
    setIsGoogleLoading(true);
    try {
      const result = await signInWithGoogle(ROUTES.ONBOARDING);
      if (!result.ok) {
        setAuthError(result.message);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <>
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Panel: Sign Up Form */}
        <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
          <Card padding="lg" variant="elevated" className="border-line bg-surface">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <BrandMark to={ROUTES.HOME} />
                {selectedPlan ? (
                  <Badge variant="info" className="capitalize">
                    {selectedPlan} plan
                  </Badge>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Heading as="h1" scale="title" className="text-2xl sm:text-[1.75rem]">
                  Build Your AI Workforce.
                </Heading>
                <Text size="sm" tone="secondary">
                  Create your account and discover a smarter way to manage your work.
                </Text>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Input
                label="Full name"
                placeholder="Jordan Vance"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError('fullName');
                }}
                error={errors.fullName}
                leftIcon={<User className="h-4 w-4" />}
                autoComplete="name"
                disabled={isBusy}
              />

              <Input
                label="Email address"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                error={errors.email}
                leftIcon={<Mail className="h-4 w-4" />}
                autoComplete="email"
                disabled={isBusy}
              />

              <div className="space-y-2">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError('password');
                  }}
                  error={errors.password}
                  leftIcon={<Lock className="h-4 w-4" />}
                  autoComplete="new-password"
                  disabled={isBusy}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="text-ink-secondary transition-colors hover:text-ink cursor-pointer"
                      disabled={isBusy}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  }
                />
                <PasswordStrengthMeter password={password} />
              </div>

              <Input
                label="Confirm password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFieldError('confirmPassword');
                }}
                error={errors.confirmPassword}
                leftIcon={<Lock className="h-4 w-4" />}
                autoComplete="new-password"
                disabled={isBusy}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="text-ink-secondary transition-colors hover:text-ink cursor-pointer"
                    disabled={isBusy}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-start gap-2.5 text-xs text-ink-secondary">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={acceptedTerms}
                    aria-label="Accept Terms of Service and Privacy Policy"
                    onClick={() => {
                      setAcceptedTerms((prev) => !prev);
                      clearFieldError('terms');
                    }}
                    disabled={isBusy}
                    className={cn(
                      'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer disabled:opacity-50',
                      acceptedTerms
                        ? 'border-accent bg-accent text-ink'
                        : 'border-line-strong bg-canvas hover:border-ink-muted'
                    )}
                  >
                    {acceptedTerms ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                  </button>
                  <span className="leading-relaxed">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModal('terms')}
                      className="font-medium text-ink underline-offset-2 hover:text-accent-soft hover:underline cursor-pointer"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModal('privacy')}
                      className="font-medium text-ink underline-offset-2 hover:text-accent-soft hover:underline cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </div>

                {errors.terms ? (
                  <p className="flex items-center gap-1.5 text-xs text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.terms}</span>
                  </p>
                ) : null}
              </div>

              {authError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-status-danger/45 bg-status-danger/10 p-3.5 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              ) : null}

              {successMessage ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-status-success/45 bg-status-success/10 p-3.5 text-xs text-emerald-200"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  <span>{successMessage}</span>
                </div>
              ) : null}

              <Button type="submit" fullWidth isLoading={isSubmitting} disabled={isGoogleLoading}>
                Create Account
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="text-xs uppercase tracking-wider text-ink-muted">or</span>
              <div className="h-px flex-1 bg-line" />
            </div>

            <GoogleAuthButton
              label="Sign up with Google"
              isLoading={isGoogleLoading}
              disabled={isSubmitting}
              onClick={handleGoogleSignUp}
            />

            <p className="mt-6 border-t border-line pt-5 text-center text-xs text-ink-secondary">
              Already have an account?{' '}
              <Link
                to={ROUTES.LOGIN}
                className="font-semibold text-accent-soft transition-colors hover:text-accent hover:underline"
              >
                Sign in
              </Link>
            </p>
          </Card>
        </div>

        {/* Right Panel: Workspace Showcase */}
        <div className="hidden lg:col-span-7 lg:block">
          <AuthWorkspaceShowcase />
        </div>
      </div>

      <LegalSummaryModal documentType={legalModal} onClose={() => setLegalModal(null)} />
    </>
  );
}
