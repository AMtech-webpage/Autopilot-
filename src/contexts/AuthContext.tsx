import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ROUTES } from '@/src/constants/routes';
import type { SupabaseConnectionCheckResult } from '@/src/lib/supabase';
import { authService } from '@/src/services/auth.service';
import type {
  AuthActionResult,
  AuthSession,
  AuthUser,
  SignInCredentials,
  SignUpCredentials,
} from '@/src/types/auth';

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoadingSession: boolean;
  isBackendConfigured: boolean;
  configurationError: string | null;
  connectionCheck: SupabaseConnectionCheckResult | null;
  onboardingCompleted: boolean;
  verifyConnection: () => Promise<SupabaseConnectionCheckResult>;
  signIn: (credentials: SignInCredentials) => Promise<AuthActionResult>;
  signUp: (credentials: SignUpCredentials) => Promise<AuthActionResult>;
  signInWithGoogle: (nextPath?: string) => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const isBackendConfigured = authService.isBackendConfigured();
  const configurationError = authService.getConfigurationError();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(isBackendConfigured);
  const [connectionCheck, setConnectionCheck] = useState<SupabaseConnectionCheckResult | null>(
    null
  );

  useEffect(() => {
    if (!isBackendConfigured) {
      setIsLoadingSession(false);
      return;
    }

    let isMounted = true;

    void authService.getCurrentSession().then((activeSession) => {
      if (!isMounted) return;
      setSession(activeSession);
      setIsLoadingSession(false);
    });

    const unsubscribe = authService.onAuthStateChange((nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      setIsLoadingSession(false);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isBackendConfigured]);

  const verifyConnection = useCallback(async () => {
    const result = await authService.verifyConnection();
    setConnectionCheck(result);
    return result;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      isLoadingSession,
      isBackendConfigured,
      configurationError,
      connectionCheck,
      onboardingCompleted: session?.user.onboardingCompleted ?? false,
      verifyConnection,
      signIn: (credentials) => authService.signIn(credentials),
      signUp: (credentials) => authService.signUp(credentials),
      signInWithGoogle: (nextPath = ROUTES.ONBOARDING) =>
        authService.signInWithOAuth('google', nextPath),
      sendPasswordReset: (email) => authService.sendPasswordReset(email),
      signOut: () => authService.signOut(),
    }),
    [
      session,
      isLoadingSession,
      isBackendConfigured,
      configurationError,
      connectionCheck,
      verifyConnection,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
