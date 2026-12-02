import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type SupabaseKeySource =
  | 'VITE_SUPABASE_ANON_KEY'
  | 'VITE_SUPABASE_PUBLISHABLE_KEY'
  | 'VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY';

export interface SupabaseConfiguration {
  url: string | undefined;
  anonKey: string | undefined;
  keySource: SupabaseKeySource | null;
  isConfigured: boolean;
  missingFields: string[];
  invalidFields: string[];
  configurationError: string | null;
}

export type SupabaseConnectionStatus =
  | 'connected'
  | 'missing_config'
  | 'invalid_config'
  | 'invalid_credentials'
  | 'network_error'
  | 'service_error';

export interface SupabaseConnectionCheckResult {
  status: SupabaseConnectionStatus;
  ok: boolean;
  message: string;
  httpStatus?: number;
  googleOAuthEnabled?: boolean;
  signupEnabled?: boolean;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function sanitizeEnvValue(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  let trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed.length > 0 ? trimmed : undefined;
}

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function isForbiddenSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) {
    return true;
  }

  // Detect legacy JWT keys carrying role === "service_role" without exposing key material.
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payloadJson =
        typeof atob === 'function'
          ? atob(padded)
          : Buffer.from(padded, 'base64').toString('utf8');
      const payload = JSON.parse(payloadJson) as { role?: unknown };
      if (payload.role === 'service_role') {
        return true;
      }
    } catch {
      // Non-JWT or unreadable payload; not classified as a JWT service_role key.
    }
  }

  return false;
}

function readPublicKeyFromViteEnv(): {
  key: string | undefined;
  source: SupabaseKeySource | null;
} {
  // Static property accesses are required so Vite statically injects VITE_* vars in all modes.
  const anonKey = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);
  if (anonKey) {
    return { key: anonKey, source: 'VITE_SUPABASE_ANON_KEY' };
  }

  const publishableKey = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  if (publishableKey) {
    return { key: publishableKey, source: 'VITE_SUPABASE_PUBLISHABLE_KEY' };
  }

  const publishableDefaultKey = sanitizeEnvValue(
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY
  );
  if (publishableDefaultKey) {
    return { key: publishableDefaultKey, source: 'VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY' };
  }

  return { key: undefined, source: null };
}

export function getSupabaseConfig(): SupabaseConfiguration {
  const rawUrl = sanitizeEnvValue(import.meta.env.VITE_SUPABASE_URL);
  const { key: rawKey, source: keySource } = readPublicKeyFromViteEnv();

  const missingFields: string[] = [];
  const invalidFields: string[] = [];

  if (!rawUrl) {
    missingFields.push('VITE_SUPABASE_URL');
  } else if (!isValidSupabaseUrl(rawUrl)) {
    invalidFields.push('VITE_SUPABASE_URL must be a valid http:// or https:// URL.');
  }

  if (!rawKey) {
    missingFields.push('VITE_SUPABASE_ANON_KEY or VITE_SUPABASE_PUBLISHABLE_KEY');
  } else if (isForbiddenSecretKey(rawKey)) {
    invalidFields.push(
      'Detected a Supabase secret/service_role key. Browser code must only use an anon or publishable key.'
    );
  }

  const normalizedUrl = rawUrl && isValidSupabaseUrl(rawUrl) ? rawUrl.replace(/\/+$/, '') : undefined;
  const validKey = rawKey && !isForbiddenSecretKey(rawKey) ? rawKey : undefined;
  const isConfigured = Boolean(normalizedUrl && validKey && invalidFields.length === 0);

  let configurationError: string | null = null;
  if (invalidFields.length > 0) {
    configurationError = invalidFields.join(' ');
  } else if (missingFields.length > 0) {
    configurationError = `Missing Supabase environment configuration: ${missingFields.join(', ')}.`;
  }

  return {
    url: normalizedUrl,
    anonKey: validKey,
    keySource: validKey ? keySource : null,
    isConfigured,
    missingFields,
    invalidFields,
    configurationError,
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured || !url || !anonKey) {
    return null;
  }

  const signature = `${url}::${anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedSignature = signature;

  return cachedClient;
}

export async function verifySupabaseConnection(): Promise<SupabaseConnectionCheckResult> {
  const config = getSupabaseConfig();

  if (config.missingFields.length > 0) {
    return {
      status: 'missing_config',
      ok: false,
      message:
        config.configurationError ??
        `Missing Supabase environment configuration: ${config.missingFields.join(', ')}.`,
    };
  }

  if (!config.isConfigured || !config.url || !config.anonKey) {
    return {
      status: 'invalid_config',
      ok: false,
      message: config.configurationError ?? 'Invalid Supabase client configuration.',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      status: 'invalid_config',
      ok: false,
      message: 'Supabase client could not be initialized from the current configuration.',
    };
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: config.anonKey,
      },
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      return {
        status: 'invalid_credentials',
        ok: false,
        httpStatus: response.status,
        message: `Supabase rejected the key from ${config.keySource ?? 'environment configuration'} (HTTP ${response.status}).`,
      };
    }

    if (response.status >= 500) {
      return {
        status: 'service_error',
        ok: false,
        httpStatus: response.status,
        message: `Supabase authentication service returned HTTP ${response.status}.`,
      };
    }

    if (!response.ok) {
      return {
        status: 'service_error',
        ok: false,
        httpStatus: response.status,
        message: `Unexpected response from Supabase Auth endpoint (HTTP ${response.status}).`,
      };
    }

    const payload = (await response.json()) as {
      external?: { google?: boolean };
      disable_signup?: boolean;
    };

    const { error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      return {
        status: 'service_error',
        ok: false,
        httpStatus: response.status,
        message: `Supabase Auth session check failed: ${sessionError.message}`,
      };
    }

    return {
      status: 'connected',
      ok: true,
      httpStatus: response.status,
      googleOAuthEnabled: Boolean(payload.external?.google),
      signupEnabled: payload.disable_signup !== true,
      message: `Connected to Supabase Auth (${config.keySource}).`,
    };
  } catch (error) {
    const isAbort = error instanceof DOMException && error.name === 'AbortError';
    return {
      status: 'network_error',
      ok: false,
      message: isAbort
        ? 'Timed out waiting for Supabase Auth. Credentials are present, but the server did not respond in time.'
        : 'Network error reaching Supabase Auth. Credentials are present, but the request failed.',
    };
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
