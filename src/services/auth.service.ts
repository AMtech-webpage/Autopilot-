import type { AuthError, Session, User } from '@supabase/supabase-js';
import { ROUTES } from '@/src/constants/routes';
import {
  getSupabaseClient,
  getSupabaseConfig,
  verifySupabaseConnection,
  type SupabaseConnectionCheckResult,
} from '@/src/lib/supabase';
import type {
  AuthActionResult,
  AuthSession,
  AuthUser,
  OAuthProvider,
  SignInCredentials,
  SignUpCredentials,
} from '@/src/types/auth';

const REMEMBER_EMAIL_STORAGE_KEY = 'autopilot_ai_remembered_email';

function sanitizeInternalPath(path: string | undefined, fallback: string): string {
  if (!path) return fallback;
  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }
  return trimmed;
}

function mapSupabaseUser(user: User, onboardingCompleted: boolean): AuthUser {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    typeof metadata.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name.trim()
      : typeof metadata.name === 'string' && metadata.name.trim()
        ? metadata.name.trim()
        : null;

  const avatarUrl =
    typeof metadata.avatar_url === 'string' && metadata.avatar_url.trim()
      ? metadata.avatar_url.trim()
      : null;

  return {
    id: user.id,
    email: user.email ?? '',
    fullName,
    avatarUrl,
    onboardingCompleted,
  };
}

function mapAuthErrorMessage(error: Pick<AuthError, 'message' | 'status' | 'name'>): string {
  const normalized = error.message.toLowerCase();

  if (
    error.name === 'AuthRetryableFetchError' ||
    normalized.includes('failed to fetch') ||
    normalized.includes('networkerror') ||
    normalized.includes('network request failed') ||
    error.status === 0
  ) {
    return 'Network error while contacting Supabase. Your credentials are configured, but the request could not reach the server.';
  }

  if (
    normalized.includes('invalid api key') ||
    normalized.includes('no api key found') ||
    error.status === 401
  ) {
    return 'Supabase rejected the configured anon/publishable key for this project.';
  }

  if (typeof error.status === 'number' && error.status >= 500) {
    return `Supabase authentication service error (HTTP ${error.status}). Please try again shortly.`;
  }

  if (normalized.includes('invalid login credentials')) {
    return 'Incorrect email address or password. Please check your details and try again.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Please confirm your email address using the verification link sent to your inbox before signing in.';
  }
  if (normalized.includes('user already registered')) {
    return 'An account with this email address already exists. Try signing in or resetting your password.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (normalized.includes('provider is not enabled')) {
    return 'Google sign-in is not enabled in the connected Supabase project.';
  }

  return error.message;
}

async function resolveOnboardingCompleted(user: User): Promise<boolean> {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const metadataCompleted = metadata.onboarding_completed === true;

  const client = getSupabaseClient();
  if (!client) {
    return metadataCompleted;
  }

  try {
    const { data, error } = await client
      .from('profiles')
      .select('onboarding_completed')
      .eq('id', user.id)
      .maybeSingle();

    if (!error && data && typeof data.onboarding_completed === 'boolean') {
      return data.onboarding_completed;
    }
  } catch {
    // Fall back to user metadata when the optional profiles table is not provisioned yet.
  }

  return metadataCompleted;
}

async function mapSupabaseSession(session: Session | null): Promise<AuthSession | null> {
  if (!session || !session.user) {
    return null;
  }

  const onboardingCompleted = await resolveOnboardingCompleted(session.user);
  return {
    accessToken: session.access_token,
    expiresAt: session.expires_at ?? 0,
    user: mapSupabaseUser(session.user, onboardingCompleted),
  };
}

function getUnconfiguredMessage(): string {
  return (
    getSupabaseConfig().configurationError ??
    'Supabase client configuration is incomplete.'
  );
}

export const authService = {
  isBackendConfigured(): boolean {
    return getSupabaseConfig().isConfigured;
  },

  getConfigurationError(): string | null {
    return getSupabaseConfig().configurationError;
  },

  verifyConnection(): Promise<SupabaseConnectionCheckResult> {
    return verifySupabaseConnection();
  },

  getRememberedEmail(): string {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(REMEMBER_EMAIL_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  },

  persistRememberedEmail(email: string, remember: boolean): void {
    if (typeof window === 'undefined') return;
    try {
      if (remember && email.trim()) {
        window.localStorage.setItem(REMEMBER_EMAIL_STORAGE_KEY, email.trim());
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_STORAGE_KEY);
      }
    } catch {
      // Ignore browser storage quota or privacy mode errors.
    }
  },

  async getCurrentSession(): Promise<AuthSession | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    const { data, error } = await client.auth.getSession();
    if (error || !data.session) return null;

    return mapSupabaseSession(data.session);
  },

  onAuthStateChange(callback: (session: AuthSession | null) => void): () => void {
    const client = getSupabaseClient();
    if (!client) {
      return () => undefined;
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      void mapSupabaseSession(session).then((mapped) => {
        callback(mapped);
      });
    });

    return () => {
      subscription.unsubscribe();
    };
  },

  async signIn(credentials: SignInCredentials): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        supported: false,
        message: getUnconfiguredMessage(),
      };
    }

    const cleanEmail = credentials.email.trim();
    this.persistRememberedEmail(cleanEmail, Boolean(credentials.rememberMe));

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password: credentials.password,
      });

      if (error) {
        return {
          ok: false,
          supported: true,
          message: mapAuthErrorMessage(error),
        };
      }

      if (!data.user || !data.session) {
        return {
          ok: false,
          supported: true,
          message: 'Sign-in did not return an active session. Please verify your email or try again.',
        };
      }

      const onboardingCompleted = await resolveOnboardingCompleted(data.user);
      return {
        ok: true,
        supported: true,
        message: 'Signed in successfully.',
        redirectTo: onboardingCompleted ? ROUTES.DASHBOARD : ROUTES.ONBOARDING,
      };
    } catch {
      return {
        ok: false,
        supported: true,
        message:
          'Network error while contacting Supabase. Your credentials are configured, but the request could not reach the server.',
      };
    }
  },

  async signUp(credentials: SignUpCredentials): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        supported: false,
        message: getUnconfiguredMessage(),
      };
    }

    const cleanEmail = credentials.email.trim();
    const cleanName = credentials.fullName.trim();
    const onboardingUrl = `${window.location.origin}${ROUTES.ONBOARDING}`;

    try {
      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password: credentials.password,
        options: {
          emailRedirectTo: onboardingUrl,
          data: {
            full_name: cleanName,
            onboarding_completed: false,
            ...(credentials.selectedPlan ? { selected_plan: credentials.selectedPlan } : {}),
          },
        },
      });

      if (error) {
        return {
          ok: false,
          supported: true,
          message: mapAuthErrorMessage(error),
        };
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          ok: false,
          supported: true,
          message: 'An account with this email address already exists. Please sign in instead.',
        };
      }

      if (data.session) {
        return {
          ok: true,
          supported: true,
          message: 'Account created. Continuing to workspace setup.',
          redirectTo: ROUTES.ONBOARDING,
          requiresEmailConfirmation: false,
        };
      }

      return {
        ok: true,
        supported: true,
        message:
          'Account created. Check your inbox for a verification link to finish entering your workspace.',
        requiresEmailConfirmation: true,
      };
    } catch {
      return {
        ok: false,
        supported: true,
        message:
          'Network error while creating your account. Check your connection and try again.',
      };
    }
  },

  async signInWithOAuth(
    provider: OAuthProvider,
    nextPath: string = ROUTES.ONBOARDING
  ): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        supported: false,
        message: getUnconfiguredMessage(),
      };
    }

    const safeNextPath = sanitizeInternalPath(nextPath, ROUTES.ONBOARDING);
    const redirectTo = `${window.location.origin}${safeNextPath}`;

    try {
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
        },
      });

      if (error) {
        return {
          ok: false,
          supported: true,
          message: mapAuthErrorMessage(error),
        };
      }

      return {
        ok: true,
        supported: true,
        message: 'Redirecting to Google authentication...',
      };
    } catch {
      return {
        ok: false,
        supported: true,
        message: 'Network error while starting Google sign-in. Please try again.',
      };
    }
  },

  async sendPasswordReset(email: string): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        supported: false,
        message: getUnconfiguredMessage(),
      };
    }

    const cleanEmail = email.trim();
    const redirectTo = `${window.location.origin}${ROUTES.LOGIN}`;

    try {
      const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo,
      });

      if (error) {
        return {
          ok: false,
          supported: true,
          message: mapAuthErrorMessage(error),
        };
      }

      return {
        ok: true,
        supported: true,
        message:
          'If an account exists for that email address, we have sent a password recovery link.',
      };
    } catch {
      return {
        ok: false,
        supported: true,
        message: 'Network error while sending the recovery email. Please try again.',
      };
    }
  },

  async signOut(): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        supported: false,
        message: getUnconfiguredMessage(),
      };
    }

    try {
      const { error } = await client.auth.signOut();
      if (error) {
        return {
          ok: false,
          supported: true,
          message: mapAuthErrorMessage(error),
        };
      }

      return {
        ok: true,
        supported: true,
        message: 'Signed out successfully.',
        redirectTo: ROUTES.LOGIN,
      };
    } catch {
      return {
        ok: false,
        supported: true,
        message: 'Network error while signing out. Please try again.',
      };
    }
  },
};
