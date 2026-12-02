// AUTOPILOT AI — Business Integrations OAuth & Capability Edge Function
// Required Edge Function secrets:
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY
// - OAUTH_STATE_SECRET (used to sign CSRF state tokens)
// - CREDENTIAL_ENCRYPTION_KEY (used to encrypt OAuth refresh/access tokens)
// Provider OAuth Client IDs & Secrets are read strictly server-side from Deno.env (never exposed to browser).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OAuthBody {
  action: 'initiate_oauth' | 'disconnect' | 'check_health' | 'update_capabilities';
  platformSlug: string;
  redirectUri?: string;
  requestedScopes?: string[];
  enabledCapabilities?: string[];
}

const PROVIDER_OAUTH_METADATA: Record<
  string,
  { authUrl: string; clientIdEnv: string; clientSecretEnv: string; requiresAppReview: boolean }
> = {
  gmail: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_OAUTH_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_OAUTH_CLIENT_SECRET',
    requiresAppReview: true,
  },
  google_drive: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_OAUTH_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_OAUTH_CLIENT_SECRET',
    requiresAppReview: true,
  },
  google_calendar: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_OAUTH_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_OAUTH_CLIENT_SECRET',
    requiresAppReview: false,
  },
  google_sheets: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_OAUTH_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_OAUTH_CLIENT_SECRET',
    requiresAppReview: true,
  },
  google_docs: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_OAUTH_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_OAUTH_CLIENT_SECRET',
    requiresAppReview: true,
  },
  instagram: {
    authUrl: 'https://www.facebook.com/v20.0/dialog/oauth',
    clientIdEnv: 'META_APP_ID',
    clientSecretEnv: 'META_APP_SECRET',
    requiresAppReview: true,
  },
  facebook: {
    authUrl: 'https://www.facebook.com/v20.0/dialog/oauth',
    clientIdEnv: 'META_APP_ID',
    clientSecretEnv: 'META_APP_SECRET',
    requiresAppReview: true,
  },
  whatsapp_business: {
    authUrl: 'https://www.facebook.com/v20.0/dialog/oauth',
    clientIdEnv: 'META_APP_ID',
    clientSecretEnv: 'META_APP_SECRET',
    requiresAppReview: true,
  },
  tiktok: {
    authUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    clientIdEnv: 'TIKTOK_CLIENT_KEY',
    clientSecretEnv: 'TIKTOK_CLIENT_SECRET',
    requiresAppReview: true,
  },
  linkedin: {
    authUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    clientIdEnv: 'LINKEDIN_CLIENT_ID',
    clientSecretEnv: 'LINKEDIN_CLIENT_SECRET',
    requiresAppReview: true,
  },
  x_twitter: {
    authUrl: 'https://twitter.com/i/oauth2/authorize',
    clientIdEnv: 'X_CLIENT_ID',
    clientSecretEnv: 'X_CLIENT_SECRET',
    requiresAppReview: false,
  },
  youtube: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_OAUTH_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_OAUTH_CLIENT_SECRET',
    requiresAppReview: true,
  },
  slack: {
    authUrl: 'https://slack.com/oauth/v2/authorize',
    clientIdEnv: 'SLACK_CLIENT_ID',
    clientSecretEnv: 'SLACK_CLIENT_SECRET',
    requiresAppReview: false,
  },
  notion: {
    authUrl: 'https://api.notion.com/v1/oauth/authorize',
    clientIdEnv: 'NOTION_CLIENT_ID',
    clientSecretEnv: 'NOTION_CLIENT_SECRET',
    requiresAppReview: false,
  },
  discord: {
    authUrl: 'https://discord.com/api/oauth2/authorize',
    clientIdEnv: 'DISCORD_CLIENT_ID',
    clientSecretEnv: 'DISCORD_CLIENT_SECRET',
    requiresAppReview: false,
  },
  asana: {
    authUrl: 'https://app.asana.com/-/oauth_authorize',
    clientIdEnv: 'ASANA_CLIENT_ID',
    clientSecretEnv: 'ASANA_CLIENT_SECRET',
    requiresAppReview: false,
  },
  trello: {
    authUrl: 'https://trello.com/1/authorize',
    clientIdEnv: 'TRELLO_API_KEY',
    clientSecretEnv: 'TRELLO_API_SECRET',
    requiresAppReview: false,
  },
  dropbox: {
    authUrl: 'https://www.dropbox.com/oauth2/authorize',
    clientIdEnv: 'DROPBOX_APP_KEY',
    clientSecretEnv: 'DROPBOX_APP_SECRET',
    requiresAppReview: false,
  },
  onedrive: {
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    clientIdEnv: 'MICROSOFT_CLIENT_ID',
    clientSecretEnv: 'MICROSOFT_CLIENT_SECRET',
    requiresAppReview: false,
  },
  stripe: {
    authUrl: 'https://connect.stripe.com/oauth/authorize',
    clientIdEnv: 'STRIPE_CONNECT_CLIENT_ID',
    clientSecretEnv: 'STRIPE_SECRET_KEY',
    requiresAppReview: false,
  },
};

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function signState(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return btoa(`${payload}.${hex}`);
}

function isSafeRedirectUri(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Supabase Edge Function service role missing.' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const {
    data: { user },
    error: authError,
  } = await adminClient.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));

  if (authError || !user) {
    return jsonResponse({ error: 'Invalid user session.' }, 401);
  }

  let body: OAuthBody;
  try {
    body = (await req.json()) as OAuthBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  if (body.action === 'initiate_oauth') {
    const provider = PROVIDER_OAUTH_METADATA[body.platformSlug];
    if (!provider) {
      return jsonResponse({
        ok: false,
        status: 'requires_configuration',
        message: `${body.platformSlug} uses webhook or bot-token configuration rather than OAuth redirect.`,
      });
    }

    if (body.redirectUri && !isSafeRedirectUri(body.redirectUri)) {
      return jsonResponse({ error: 'Invalid OAuth redirectUri.' }, 400);
    }

    const clientId = Deno.env.get(provider.clientIdEnv);
    const clientSecret = Deno.env.get(provider.clientSecretEnv);
    if (!clientId || !clientSecret) {
      await adminClient.from('integration_accounts').upsert(
        {
          user_id: user.id,
          platform_slug: body.platformSlug,
          platform_name: body.platformSlug,
          status: 'requires_configuration',
          last_checked_at: new Date().toISOString(),
          last_error: `Missing server OAuth credentials (${provider.clientIdEnv} / ${provider.clientSecretEnv}).`,
        },
        { onConflict: 'user_id,platform_slug' }
      );

      return jsonResponse({
        ok: false,
        status: 'requires_configuration',
        requiresAppReview: provider.requiresAppReview,
        message: `OAuth credentials (${provider.clientIdEnv}) are not configured on the backend Edge Function yet.`,
      });
    }

    const stateSecret = Deno.env.get('OAUTH_STATE_SECRET') || serviceRoleKey;
    const state = await signState(
      JSON.stringify({ uid: user.id, p: body.platformSlug, ts: Date.now() }),
      stateSecret
    );

    const url = new URL(provider.authUrl);
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state);
    if (body.redirectUri) {
      url.searchParams.set('redirect_uri', body.redirectUri);
    }
    if (body.requestedScopes?.length) {
      url.searchParams.set('scope', body.requestedScopes.join(' '));
    }

    return jsonResponse({
      ok: true,
      authorizationUrl: url.toString(),
      requiresAppReview: provider.requiresAppReview,
    });
  }

  if (body.action === 'check_health') {
    const provider = PROVIDER_OAUTH_METADATA[body.platformSlug];
    const credentialsConfigured = provider
      ? Boolean(Deno.env.get(provider.clientIdEnv) && Deno.env.get(provider.clientSecretEnv))
      : false;

    const { data: accountRow } = await adminClient
      .from('integration_accounts')
      .select('status, granted_scopes, last_checked_at')
      .eq('user_id', user.id)
      .eq('platform_slug', body.platformSlug)
      .maybeSingle();

    const checkedAt = new Date().toISOString();
    if (accountRow) {
      await adminClient
        .from('integration_accounts')
        .update({ last_checked_at: checkedAt })
        .eq('user_id', user.id)
        .eq('platform_slug', body.platformSlug);
    }

    return jsonResponse({
      ok: true,
      platformSlug: body.platformSlug,
      credentialsConfigured,
      status: accountRow?.status ?? (credentialsConfigured ? 'not_connected' : 'requires_configuration'),
      lastCheckedAt: checkedAt,
    });
  }

  if (body.action === 'disconnect') {
    await Promise.all([
      adminClient
        .from('encrypted_provider_credentials')
        .delete()
        .eq('user_id', user.id)
        .eq('credential_type', 'oauth_tokens')
        .eq('provider_slug', body.platformSlug),
      adminClient
        .from('integration_accounts')
        .update({
          status: 'disconnected',
          granted_scopes: [],
          enabled_capabilities: [],
          last_checked_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .eq('platform_slug', body.platformSlug),
    ]);

    return jsonResponse({ ok: true, status: 'disconnected' });
  }

  if (body.action === 'update_capabilities') {
    await adminClient
      .from('integration_accounts')
      .update({
        enabled_capabilities: body.enabledCapabilities ?? [],
        last_checked_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .eq('platform_slug', body.platformSlug);

    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Unsupported integration action.' }, 400);
});
