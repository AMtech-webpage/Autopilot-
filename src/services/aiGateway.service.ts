import { AI_PROVIDER_DEFINITIONS } from '@/src/constants/integrationsCatalog';
import { getSupabaseClient } from '@/src/lib/supabase';
import type {
  AiProviderConfigState,
  AiProviderSlug,
  AiRequestLogItem,
  AiTaskType,
  AiUsageRecordItem,
  WorkspaceSpendingLimit,
} from '@/src/types/integrations';

export interface GatewayDispatchInput {
  providerSlug: AiProviderSlug;
  modelId: string;
  taskType: AiTaskType;
  prompt: string;
  systemInstruction?: string;
  agentSlug?: string;
}

export interface GatewayDispatchResult {
  ok: boolean;
  provider?: AiProviderSlug;
  modelId?: string;
  text?: string;
  inputTokens?: number;
  outputTokens?: number;
  creditsConsumed?: number;
  latencyMs?: number;
  error?: string;
  requiresProviderSetup?: boolean;
}

const DEFAULT_SPENDING_LIMIT: WorkspaceSpendingLimit = {
  monthlyBudgetUsd: 25,
  alertThresholdPercent: 80,
  perAgentDailyCreditLimit: 200,
  allowedProviders: ['gemini', 'groq'],
  allowPaidFallback: false,
  autoPauseOnLimit: true,
};

function isMissingTableError(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export const aiGatewayService = {
  buildDefaultProviderConfigs(): AiProviderConfigState[] {
    return AI_PROVIDER_DEFINITIONS.map((def) => ({
      providerSlug: def.slug,
      selectedModel: def.models[0]?.id ?? '',
      status: 'not_configured',
      hasApiKey: false,
      keyFingerprint: null,
      isEnabled: false,
      allowAsFallback: def.slug === 'gemini',
      taskRouting: {},
      lastVerifiedAt: null,
      lastError: null,
    }));
  },

  async loadProviderConfigs(userId: string | null): Promise<{
    configs: AiProviderConfigState[];
    migrationRequired: boolean;
  }> {
    const defaults = this.buildDefaultProviderConfigs();
    const client = getSupabaseClient();
    if (!client || !userId) {
      return { configs: defaults, migrationRequired: false };
    }

    const { data, error } = await client
      .from('ai_provider_configs')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      return {
        configs: defaults,
        migrationRequired: isMissingTableError(error.code),
      };
    }

    const bySlug = new Map((data ?? []).map((row) => [String(row.provider_slug), row]));
    const merged = defaults.map((base) => {
      const row = bySlug.get(base.providerSlug);
      if (!row) return base;
      return {
        providerSlug: base.providerSlug,
        selectedModel: String(row.selected_model || base.selectedModel),
        status: (row.status as AiProviderConfigState['status']) ?? base.status,
        hasApiKey: Boolean(row.has_api_key),
        keyFingerprint: row.key_fingerprint ? String(row.key_fingerprint) : null,
        isEnabled: Boolean(row.is_enabled),
        allowAsFallback: Boolean(row.allow_as_fallback),
        taskRouting: (row.task_routing as Partial<Record<AiTaskType, boolean>>) ?? {},
        lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
        lastError: row.last_error ? String(row.last_error) : null,
      };
    });

    return { configs: merged, migrationRequired: false };
  },

  async saveProviderRouting(
    userId: string,
    config: AiProviderConfigState
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const def = AI_PROVIDER_DEFINITIONS.find((p) => p.slug === config.providerSlug);
    const { error } = await client.from('ai_provider_configs').upsert(
      {
        user_id: userId,
        provider_slug: config.providerSlug,
        display_name: def?.name ?? config.providerSlug,
        selected_model: config.selectedModel,
        is_enabled: config.isEnabled,
        allow_as_fallback: config.allowAsFallback,
        task_routing: config.taskRouting,
      },
      { onConflict: 'user_id,provider_slug' }
    );

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  },

  // Sends raw API key ONLY over authenticated HTTPS request to Supabase Edge Function for AES-GCM encryption.
  // Never writes keys to localStorage, browser state persistence, or regular client tables.
  async saveEncryptedProviderKey(
    providerSlug: AiProviderSlug,
    apiKey: string,
    modelId: string
  ): Promise<{ ok: boolean; keyFingerprint?: string; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) {
      return { ok: false, error: 'Sign in required before storing encrypted provider keys.' };
    }

    try {
      const { data, error } = await client.functions.invoke('ai-gateway', {
        body: {
          action: 'save_provider_key',
          providerSlug,
          apiKey,
          modelId,
        },
      });

      if (error || !data?.ok) {
        return {
          ok: false,
          error:
            (typeof data?.error === 'string' && data.error) ||
            error?.message ||
            'Central AI Gateway Edge Function is not deployed yet. Deploy supabase/functions/ai-gateway with CREDENTIAL_ENCRYPTION_KEY.',
        };
      }

      return {
        ok: true,
        keyFingerprint: typeof data.keyFingerprint === 'string' ? data.keyFingerprint : undefined,
      };
    } catch {
      return {
        ok: false,
        error:
          'Unable to reach the Central AI Gateway Edge Function. Keys are never stored locally in the browser.',
      };
    }
  },

  async removeProviderKey(providerSlug: AiProviderSlug): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    try {
      const { data, error } = await client.functions.invoke('ai-gateway', {
        body: { action: 'delete_provider_key', providerSlug },
      });

      if (error || !data?.ok) {
        return {
          ok: false,
          error: (typeof data?.error === 'string' && data.error) || 'Failed to delete server-side key.',
        };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach Central AI Gateway Edge Function.' };
    }
  },

  async dispatchTask(input: GatewayDispatchInput): Promise<GatewayDispatchResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        requiresProviderSetup: true,
        error: 'Supabase backend is not configured for Central AI Gateway dispatch.',
      };
    }

    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) {
      return {
        ok: false,
        requiresProviderSetup: true,
        error: 'Please sign in to execute AI tasks through the Central AI Gateway.',
      };
    }

    try {
      const { data, error } = await client.functions.invoke('ai-gateway', {
        body: {
          action: 'route_task',
          ...input,
        },
      });

      if (error || !data?.ok) {
        return {
          ok: false,
          requiresProviderSetup: data?.code === 'PROVIDER_KEY_MISSING',
          error:
            (typeof data?.error === 'string' && data.error) ||
            'Central AI Gateway Edge Function is not active or provider key is missing.',
        };
      }

      return {
        ok: true,
        provider: data.provider,
        modelId: data.modelId,
        text: data.text,
        inputTokens: data.inputTokens,
        outputTokens: data.outputTokens,
        creditsConsumed: data.creditsConsumed,
        latencyMs: data.latencyMs,
      };
    } catch {
      return {
        ok: false,
        requiresProviderSetup: true,
        error: 'Unable to reach the Central AI Gateway service.',
      };
    }
  },

  async loadUsageAndBudget(userId: string | null): Promise<{
    usage: AiUsageRecordItem[];
    logs: AiRequestLogItem[];
    limits: WorkspaceSpendingLimit;
    migrationRequired: boolean;
  }> {
    const client = getSupabaseClient();
    if (!client || !userId) {
      return {
        usage: [],
        logs: [],
        limits: DEFAULT_SPENDING_LIMIT,
        migrationRequired: false,
      };
    }

    const [usageRes, logRes, limitRes] = await Promise.all([
      client
        .from('ai_usage_records')
        .select('*')
        .eq('user_id', userId)
        .order('recorded_at', { ascending: false })
        .limit(50),
      client
        .from('ai_request_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(40),
      client.from('workspace_spending_limits').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const migrationRequired =
      isMissingTableError(usageRes.error?.code) ||
      isMissingTableError(logRes.error?.code) ||
      isMissingTableError(limitRes.error?.code);

    const usage: AiUsageRecordItem[] = Array.isArray(usageRes.data)
      ? usageRes.data.map((row) => ({
          id: String(row.id),
          providerSlug: row.provider_slug as AiProviderSlug,
          modelId: String(row.model_id),
          taskType: row.task_type as AiTaskType,
          agentSlug: row.agent_slug ? String(row.agent_slug) : null,
          inputTokens: Number(row.input_tokens) || 0,
          outputTokens: Number(row.output_tokens) || 0,
          creditsConsumed: Number(row.credits_consumed) || 0,
          estimatedCostUsd: Number(row.estimated_cost_usd) || 0,
          recordedAt: String(row.recorded_at),
        }))
      : [];

    const logs: AiRequestLogItem[] = Array.isArray(logRes.data)
      ? logRes.data.map((row) => ({
          id: String(row.id),
          providerSlug: row.provider_slug as AiProviderSlug,
          modelId: String(row.model_id),
          taskType: row.task_type as AiTaskType,
          status: row.status as AiRequestLogItem['status'],
          latencyMs: row.latency_ms !== null ? Number(row.latency_ms) : null,
          usedFallback: Boolean(row.used_fallback),
          errorMessage: row.error_message ? String(row.error_message) : null,
          createdAt: String(row.created_at),
        }))
      : [];

    const limits: WorkspaceSpendingLimit = limitRes.data
      ? {
          monthlyBudgetUsd: Number(limitRes.data.monthly_budget_usd) || 25,
          alertThresholdPercent: Number(limitRes.data.alert_threshold_percent) || 80,
          perAgentDailyCreditLimit: Number(limitRes.data.per_agent_daily_credit_limit) || 200,
          allowedProviders: Array.isArray(limitRes.data.allowed_providers)
            ? (limitRes.data.allowed_providers as AiProviderSlug[])
            : DEFAULT_SPENDING_LIMIT.allowedProviders,
          allowPaidFallback: Boolean(limitRes.data.allow_paid_fallback),
          autoPauseOnLimit: Boolean(limitRes.data.auto_pause_on_limit),
        }
      : DEFAULT_SPENDING_LIMIT;

    return { usage, logs, limits, migrationRequired };
  },

  async saveSpendingLimits(
    userId: string,
    limits: WorkspaceSpendingLimit
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { error } = await client.from('workspace_spending_limits').upsert({
      user_id: userId,
      monthly_budget_usd: limits.monthlyBudgetUsd,
      alert_threshold_percent: limits.alertThresholdPercent,
      per_agent_daily_credit_limit: limits.perAgentDailyCreditLimit,
      allowed_providers: limits.allowedProviders,
      allow_paid_fallback: limits.allowPaidFallback,
      auto_pause_on_limit: limits.autoPauseOnLimit,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
};
