import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  clearCachedGoogleWorkspaceToken,
  disconnectGoogleWorkspaceAuth,
  getGoogleWorkspaceAccessToken,
  initGoogleWorkspaceAuth,
  signInWithGoogleWorkspace,
} from '@/src/lib/googleWorkspaceAuth';
import { integrationsService } from '@/src/services/integrations.service';

export interface GoogleWorkspaceContextValue {
  googleUser: User | null;
  isConnected: boolean;
  needsAuth: boolean;
  isConnecting: boolean;
  error: string | null;
  connect: () => Promise<{ ok: boolean; error?: string }>;
  disconnect: () => Promise<void>;
  getToken: () => Promise<string | null>;
  markTokenExpired: () => void;
}

const GoogleWorkspaceContext = createContext<GoogleWorkspaceContextValue | undefined>(undefined);

export function GoogleWorkspaceProvider({ children }: { children: ReactNode }) {
  const { user: supabaseUser } = useAuth();
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initGoogleWorkspaceAuth(
      (user) => {
        setGoogleUser(user);
        setIsConnected(true);
        setError(null);
      },
      (user) => {
        setGoogleUser(user);
        setIsConnected(false);
      }
    );
    return unsubscribe;
  }, []);

  const connect = useCallback(async () => {
    setIsConnecting(true);
    setError(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setGoogleUser(res.user);
      setIsConnected(true);

      if (supabaseUser?.id) {
        await integrationsService.markGoogleWorkspaceConnected(
          supabaseUser.id,
          res.user.email ?? res.user.displayName ?? 'Google Account'
        );
      }

      return { ok: true };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google Workspace sign-in.';
      setError(message);
      setIsConnected(false);
      return { ok: false, error: message };
    } finally {
      setIsConnecting(false);
    }
  }, [supabaseUser?.id]);

  const disconnect = useCallback(async () => {
    setError(null);
    await disconnectGoogleWorkspaceAuth();
    setGoogleUser(null);
    setIsConnected(false);

    if (supabaseUser?.id) {
      await integrationsService.disconnectGoogleWorkspaceBundle(supabaseUser.id);
    }
  }, [supabaseUser?.id]);

  const markTokenExpired = useCallback(() => {
    clearCachedGoogleWorkspaceToken();
    setIsConnected(false);
    setError('Google Workspace session expired. Sign in with Google again to continue.');
  }, []);

  return (
    <GoogleWorkspaceContext.Provider
      value={{
        googleUser,
        isConnected,
        needsAuth: !isConnected,
        isConnecting,
        error,
        connect,
        disconnect,
        getToken: getGoogleWorkspaceAccessToken,
        markTokenExpired,
      }}
    >
      {children}
    </GoogleWorkspaceContext.Provider>
  );
}

export function useGoogleWorkspace() {
  const ctx = useContext(GoogleWorkspaceContext);
  if (!ctx) {
    throw new Error('useGoogleWorkspace must be used within a GoogleWorkspaceProvider.');
  }
  return ctx;
}
