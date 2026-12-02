import { INTEGRATIONS_CATALOG } from '@/src/constants/integrationsCatalog';
import { ROUTES } from '@/src/constants/routes';
import { getSupabaseClient } from '@/src/lib/supabase';
import type {
  IntegrationAccountState,
  IntegrationCatalogItem,
  IntegrationStatus,
} from '@/src/types/integrations';

function isMissingTable(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export const integrationsService = {
  buildDefaultAccounts(): Record<string, IntegrationAccountState> {
    const map: Record<string, IntegrationAccountState> = {};
    for (const item of INTEGRATIONS_CATALOG) {
      map[item.slug] = {
        platformSlug: item.slug,
        accountLabel: null,
        status: 'not_connected',
        grantedScopes: [],
        enabledCapabilities: [],
        lastCheckedAt: null,
        lastError: null,
        consentAcceptedAt: null,
      };
    }
    return map;
  },

  async loadAccountStates(userId: string | null): Promise<{
    accounts: Record<string, IntegrationAccountState>;
    migrationRequired: boolean;
  }> {
    const accounts = this.buildDefaultAccounts();
    const client = getSupabaseClient();
    if (!client || !userId) {
      return { accounts, migrationRequired: false };
    }

    const { data, error } = await client
      .from('integration_accounts')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      return { accounts, migrationRequired: isMissingTable(error.code) };
    }

    for (const row of data ?? []) {
      const slug = String(row.platform_slug);
      accounts[slug] = {
        platformSlug: slug,
        accountLabel: row.account_label ? String(row.account_label) : null,
        status: (row.status as IntegrationStatus) ?? 'not_connected',
        grantedScopes: Array.isArray(row.granted_scopes) ? row.granted_scopes.map(String) : [],
        enabledCapabilities: Array.isArray(row.enabled_capabilities)
          ? row.enabled_capabilities.map(String)
          : [],
        lastCheckedAt: row.last_checked_at ? String(row.last_checked_at) : null,
        lastError: row.last_error ? String(row.last_error) : null,
        consentAcceptedAt: row.consent_accepted_at ? String(row.consent_accepted_at) : null,
      };
    }

    return { accounts, migrationRequired: false };
  },

  async recordConsentAndStartOAuth(
    userId: string,
    item: IntegrationCatalogItem
  ): Promise<{
    ok: boolean;
    status: IntegrationStatus;
    authorizationUrl?: string;
    message: string;
  }> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        status: 'requires_configuration',
        message: 'Supabase authentication must be configured before initiating OAuth.',
      };
    }

    const nowIso = new Date().toISOString();
    await client.from('integration_accounts').upsert(
      {
        user_id: userId,
        platform_slug: item.slug,
        platform_name: item.name,
        connection_mode: item.connectionMode,
        status: 'awaiting_approval',
        consent_accepted_at: nowIso,
        last_checked_at: nowIso,
      },
      { onConflict: 'user_id,platform_slug' }
    );

    try {
      const redirectUri = `${window.location.origin}${ROUTES.INTEGRATIONS}`;
      const { data, error } = await client.functions.invoke('integration-oauth', {
        body: {
          action: 'initiate_oauth',
          platformSlug: item.slug,
          redirectUri,
          requestedScopes: item.capabilities.map((c) => c.requiredScope),
        },
      });

      if (error || !data) {
        return {
          ok: false,
          status: 'requires_configuration',
          message:
            'Backend OAuth Edge Function (integration-oauth) is not deployed or provider credentials are not configured yet.',
        };
      }

      if (data.ok && typeof data.authorizationUrl === 'string') {
        return {
          ok: true,
          status: 'awaiting_approval',
          authorizationUrl: data.authorizationUrl,
          message: 'Official OAuth URL generated. Redirecting to provider consent screen.',
        };
      }

      return {
        ok: false,
        status: (data.status as IntegrationStatus) ?? 'requires_configuration',
        message:
          typeof data.message === 'string'
            ? data.message
            : 'OAuth provider credentials are not configured on the backend yet.',
      };
    } catch {
      return {
        ok: false,
        status: 'requires_configuration',
        message: 'Unable to reach integration-oauth Edge Function.',
      };
    }
  },

  async toggleCapability(
    userId: string,
    platformSlug: string,
    enabledCapabilities: string[]
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client
      .from('integration_accounts')
      .update({
        enabled_capabilities: enabledCapabilities,
        last_checked_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('platform_slug', platformSlug);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async disconnectIntegration(
    userId: string,
    platformSlug: string
  ): Promise<{ ok: boolean; message: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Supabase not configured.' };
    }

    try {
      await client.functions.invoke('integration-oauth', {
        body: { action: 'disconnect', platformSlug },
      });
    } catch {
      // Fallback to updating state row directly if Edge Function is not deployed yet
    }

    const { error } = await client
      .from('integration_accounts')
      .update({
        status: 'disconnected',
        granted_scopes: [],
        enabled_capabilities: [],
        last_checked_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('platform_slug', platformSlug);

    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true, message: 'Integration disconnected and local scope permissions cleared.' };
  },

  isGoogleWorkspaceClientSlug(slug: string): boolean {
    return [
      'gmail',
      'google_drive',
      'google_calendar',
      'google_tasks',
      'google_chat',
      'google_contacts',
      'google_picker',
    ].includes(slug);
  },

  async markGoogleWorkspaceConnected(userId: string, accountLabel: string): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;

    const nowIso = new Date().toISOString();
    const googleItems = INTEGRATIONS_CATALOG.filter((item) =>
      this.isGoogleWorkspaceClientSlug(item.slug)
    );

    await Promise.all(
      googleItems.map((item) =>
        client.from('integration_accounts').upsert(
          {
            user_id: userId,
            platform_slug: item.slug,
            platform_name: item.name,
            account_label: accountLabel,
            connection_mode: 'oauth2',
            status: 'connected',
            granted_scopes: item.capabilities.map((c) => c.requiredScope),
            enabled_capabilities: item.capabilities.map((c) => c.key),
            consent_accepted_at: nowIso,
            last_checked_at: nowIso,
            last_error: null,
          },
          { onConflict: 'user_id,platform_slug' }
        )
      )
    );
  },

  async disconnectGoogleWorkspaceBundle(userId: string): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;

    const slugs = [
      'gmail',
      'google_drive',
      'google_calendar',
      'google_tasks',
      'google_chat',
      'google_contacts',
      'google_picker',
    ];
    await client
      .from('integration_accounts')
      .update({
        status: 'disconnected',
        granted_scopes: [],
        enabled_capabilities: [],
        last_checked_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .in('platform_slug', slugs);
  },
};
