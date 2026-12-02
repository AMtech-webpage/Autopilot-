import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { Button, Card, Heading, Input, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  useDocumentTitle('Reset Password');
  const { sendPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      return;
    }

    setEmailError(undefined);
    setSubmitError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const result = await sendPasswordReset(trimmedEmail);
      if (result.ok) {
        setSubmittedEmail(trimmedEmail);
        setSuccessMessage(result.message);
        return;
      }
      setSubmitError(result.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetView = () => {
    setSuccessMessage(null);
    setSubmittedEmail(null);
    setSubmitError(null);
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <Card padding="lg" variant="elevated" className="border-line bg-surface">
        <div className="space-y-4">
          <BrandMark to={ROUTES.HOME} />

          <div className="space-y-1.5">
            <Heading as="h1" scale="title" className="text-2xl">
              Reset your password.
            </Heading>
            <Text size="sm" tone="secondary">
              Enter your email address and we will send you a secure link to recover your account.
            </Text>
          </div>
        </div>

        {successMessage ? (
          <div className="mt-6 space-y-5">
            <div
              role="status"
              className="rounded-xl border border-status-success/40 bg-status-success/10 p-4 text-sm text-emerald-100"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <p className="font-semibold text-ink">Recovery link sent</p>
                  <p className="text-xs text-emerald-200/90 leading-relaxed">
                    {successMessage}
                  </p>
                  {submittedEmail ? (
                    <p className="text-xs font-mono text-ink-secondary">{submittedEmail}</p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Link to={ROUTES.LOGIN} className="block">
                <Button fullWidth leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Return to login
                </Button>
              </Link>
              <Button variant="ghost" fullWidth onClick={handleResetView}>
                Try a different email address
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
              }}
              error={emailError}
              leftIcon={<Mail className="h-4 w-4" />}
              autoComplete="email"
              disabled={isSubmitting}
            />

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-status-danger/45 bg-status-danger/10 p-3.5 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <Button type="submit" fullWidth isLoading={isSubmitting}>
              Send recovery link
            </Button>
          </form>
        )}

        <div className="mt-6 border-t border-line pt-5 text-center">
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to login</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
