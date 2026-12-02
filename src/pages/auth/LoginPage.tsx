import { useState, type FormEvent } from 'react';
import { AlertCircle, Check, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthWorkspaceShowcase } from '@/src/components/auth/AuthWorkspaceShowcase';
import { GoogleAuthButton } from '@/src/components/auth/GoogleAuthButton';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { Button, Card, Heading, Input, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import { authService } from '@/src/services/auth.service';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  useDocumentTitle('Sign In');
  const navigate = useNavigate();
  const { signIn, signInWithGoogle } = useAuth();

  const [rememberedEmail] = useState(() => authService.getRememberedEmail());
  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedEmail));
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isBusy = isSubmitting || isGoogleLoading;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    setErrors(nextErrors);
    setAuthError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const result = await signIn({
        email: trimmedEmail,
        password,
        rememberMe,
      });

      if (result.ok) {
        navigate(result.redirectTo ?? ROUTES.DASHBOARD, { replace: true });
        return;
      }

      setAuthError(result.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isBusy) return;
    setAuthError(null);
    setIsGoogleLoading(true);
    try {
      const result = await signInWithGoogle(ROUTES.DASHBOARD);
      if (!result.ok) {
        setAuthError(result.message);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Left Panel: Sign In Form */}
      <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
        <Card padding="lg" variant="elevated" className="border-line bg-surface">
          <div className="space-y-4">
            <BrandMark to={ROUTES.HOME} />

            <div className="space-y-1.5">
              <Heading as="h1" scale="title" className="text-2xl sm:text-[1.75rem]">
                Welcome Back.
              </Heading>
              <Text size="sm" tone="secondary">
                Your AI workforce is ready when you are.
              </Text>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              leftIcon={<Mail className="h-4 w-4" />}
              autoComplete="email"
              disabled={isBusy}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              leftIcon={<Lock className="h-4 w-4" />}
              autoComplete="current-password"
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

            <div className="flex items-center justify-between gap-3 pt-0.5">
              <label className="inline-flex items-center gap-2.5 text-xs text-ink-secondary select-none cursor-pointer">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={rememberMe}
                  onClick={() => setRememberMe((prev) => !prev)}
                  disabled={isBusy}
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer disabled:opacity-50',
                    rememberMe
                      ? 'border-accent bg-accent text-ink'
                      : 'border-line-strong bg-canvas hover:border-ink-muted'
                  )}
                >
                  {rememberMe ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                </button>
                <span>Remember me</span>
              </label>

              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="text-xs font-medium text-accent-soft transition-colors hover:text-accent hover:underline"
              >
                Forgot password?
              </Link>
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

            <Button type="submit" fullWidth isLoading={isSubmitting} disabled={isGoogleLoading}>
              Sign In
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-line" />
            <span className="text-xs uppercase tracking-wider text-ink-muted">or</span>
            <div className="h-px flex-1 bg-line" />
          </div>

          <GoogleAuthButton
            label="Sign in with Google"
            isLoading={isGoogleLoading}
            disabled={isSubmitting}
            onClick={handleGoogleSignIn}
          />

          <p className="mt-6 border-t border-line pt-5 text-center text-xs text-ink-secondary">
            New to AUTOPILOT AI?{' '}
            <Link
              to={ROUTES.SIGNUP}
              className="font-semibold text-accent-soft transition-colors hover:text-accent hover:underline"
            >
              Create an account
            </Link>
          </p>
        </Card>
      </div>

      {/* Right Panel: Workspace Showcase */}
      <div className="hidden lg:col-span-7 lg:block">
        <AuthWorkspaceShowcase />
      </div>
    </div>
  );
}
