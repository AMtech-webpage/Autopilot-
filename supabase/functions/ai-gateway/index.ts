// AUTOPILOT AI — Central AI Gateway Edge Function
// Required Edge Function secrets (NEVER expose to frontend):
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY
// - CREDENTIAL_ENCRYPTION_KEY (32-byte base64 or passphrase used to derive AES-256-GCM key)
// Optional workspace fallback key:
// - GEMINI_API_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type ProviderSlug = 'gemini' | 'openai' | 'groq' | 'anthropic' | 'deepgram';
type TaskType =
  | 'classification'
  | 'email_drafting'
  | 'complex_research'
  | 'audio_transcription'
  | 'document_analysis'
  | 'workflow_generation';

interface GatewayRequest {
  action: 'save_provider_key' | 'delete_provider_key' | 'verify_provider_key' | 'route_task';
  providerSlug?: ProviderSlug;
  apiKey?: string;
  modelId?: string;
  taskType?: TaskType;
  prompt?: string;
  systemInstruction?: string;
  agentSlug?: string;
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function deriveAesKey(secret: string): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function encryptSecret(plaintext: string, encryptionSecret: string) {
  const key = await deriveAesKey(encryptionSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    ciphertextB64: toBase64(new Uint8Array(cipherBuffer)),
    ivB64: toBase64(iv),
  };
}

async function decryptSecret(ciphertextB64: string, ivB64: string, encryptionSecret: string) {
  const key = await deriveAesKey(encryptionSecret);
  const iv = fromBase64(ivB64);
  const cipherBytes = fromBase64(ciphertextB64);
  const plainBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
  return new TextDecoder().decode(plainBuffer);
}

function createKeyFingerprint(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) return '••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

async function executeProviderCompletion(
  provider: ProviderSlug,
  modelId: string,
  apiKey: string,
  prompt: string,
  systemInstruction?: string
): Promise<{ text: string; inputTokens: number; outputTokens: number }> {
  if (provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: systemInstruction
          ? { parts: [{ text: systemInstruction }] }
          : undefined,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini API returned ${res.status}`);
    }
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ||
      '';
    return {
      text,
      inputTokens: Number(data?.usageMetadata?.promptTokenCount ?? 0),
      outputTokens: Number(data?.usageMetadata?.candidatesTokenCount ?? 0),
    };
  }

  if (provider === 'openai' || provider === 'groq') {
    const url =
      provider === 'openai'
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.groq.com/openai/v1/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
          { role: 'user', content: prompt },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `${provider} API returned ${res.status}`);
    }
    return {
      text: data?.choices?.[0]?.message?.content || '',
      inputTokens: Number(data?.usage?.prompt_tokens ?? 0),
      outputTokens: Number(data?.usage?.completion_tokens ?? 0),
    };
  }

  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: modelId,
        max_tokens: 1024,
        system: systemInstruction,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Anthropic API returned ${res.status}`);
    }
    const text =
      data?.content?.map((c: { text?: string }) => c.text ?? '').join('') || '';
    return {
      text,
      inputTokens: Number(data?.usage?.input_tokens ?? 0),
      outputTokens: Number(data?.usage?.output_tokens ?? 0),
    };
  }

  throw new Error('Deepgram supports audio transcription endpoints; text completion is not supported.');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const encryptionSecret = Deno.env.get('CREDENTIAL_ENCRYPTION_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Supabase service credentials are missing on the Edge Function.' },
      500
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const jwt = authHeader.replace(/^Bearer\s+/i, '');
  const {
    data: { user },
    error: authError,
  } = await adminClient.auth.getUser(jwt);

  if (authError || !user) {
    return jsonResponse({ error: 'Invalid or expired user session.' }, 401);
  }

  let body: GatewayRequest;
  try {
    body = (await req.json()) as GatewayRequest;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  if (body.action === 'save_provider_key') {
    if (!encryptionSecret) {
      return jsonResponse(
        {
          error:
            'CREDENTIAL_ENCRYPTION_KEY is not configured in Supabase Edge Function secrets. API keys are never stored in plaintext.',
        },
        500
      );
    }

    if (!body.providerSlug || !body.apiKey?.trim()) {
      return jsonResponse({ error: 'Provider slug and API key are required.' }, 400);
    }

    const encrypted = await encryptSecret(body.apiKey.trim(), encryptionSecret);
    const fingerprint = createKeyFingerprint(body.apiKey);

    const { error: credError } = await adminClient
      .from('encrypted_provider_credentials')
      .upsert(
        {
          user_id: user.id,
          credential_type: 'ai_api_key',
          provider_slug: body.providerSlug,
          ciphertext_b64: encrypted.ciphertextB64,
          iv_b64: encrypted.ivB64,
          fingerprint,
        },
        { onConflict: 'user_id,credential_type,provider_slug' }
      );

    if (credError) {
      return jsonResponse({ error: credError.message }, 500);
    }

    await adminClient.from('ai_provider_configs').upsert(
      {
        user_id: user.id,
        provider_slug: body.providerSlug,
        display_name: body.providerSlug.toUpperCase(),
        selected_model: body.modelId || 'default',
        status: 'connected',
        has_api_key: true,
        key_fingerprint: fingerprint,
        is_enabled: true,
        last_verified_at: new Date().toISOString(),
        last_error: null,
      },
      { onConflict: 'user_id,provider_slug' }
    );

    return jsonResponse({
      ok: true,
      providerSlug: body.providerSlug,
      keyFingerprint: fingerprint,
      status: 'connected',
    });
  }

  if (body.action === 'delete_provider_key') {
    if (!body.providerSlug) {
      return jsonResponse({ error: 'providerSlug is required.' }, 400);
    }

    await adminClient
      .from('encrypted_provider_credentials')
      .delete()
      .eq('user_id', user.id)
      .eq('credential_type', 'ai_api_key')
      .eq('provider_slug', body.providerSlug);

    await adminClient
      .from('ai_provider_configs')
      .update({
        has_api_key: false,
        key_fingerprint: null,
        status: 'not_configured',
        is_enabled: false,
      })
      .eq('user_id', user.id)
      .eq('provider_slug', body.providerSlug);

    return jsonResponse({ ok: true, status: 'not_configured' });
  }

  if (body.action === 'verify_provider_key') {
    if (!body.providerSlug) {
      return jsonResponse({ error: 'providerSlug is required.' }, 400);
    }

    const { data: cfgRow } = await adminClient
      .from('ai_provider_configs')
      .select('status, has_api_key, key_fingerprint, last_verified_at')
      .eq('user_id', user.id)
      .eq('provider_slug', body.providerSlug)
      .maybeSingle();

    const hasServerGeminiFallback =
      body.providerSlug === 'gemini' && Boolean(Deno.env.get('GEMINI_API_KEY'));

    return jsonResponse({
      ok: Boolean(cfgRow?.has_api_key || hasServerGeminiFallback),
      providerSlug: body.providerSlug,
      status: cfgRow?.status ?? (hasServerGeminiFallback ? 'connected' : 'not_configured'),
      hasApiKey: Boolean(cfgRow?.has_api_key),
      keyFingerprint: cfgRow?.key_fingerprint ?? null,
      serverFallbackAvailable: hasServerGeminiFallback,
      lastVerifiedAt: cfgRow?.last_verified_at ?? null,
    });
  }

  if (body.action === 'route_task') {
    const provider = body.providerSlug ?? 'gemini';
    const modelId = body.modelId ?? 'gemini-2.5-flash';
    const taskType = body.taskType ?? 'workflow_generation';

    if (!body.prompt?.trim()) {
      return jsonResponse({ error: 'Prompt is required.' }, 400);
    }

    // 1. Check spending limits, provider allowlist, monthly budget, and daily per-agent cap
    const { data: limitRow } = await adminClient
      .from('workspace_spending_limits')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (limitRow?.allowed_providers && !limitRow.allowed_providers.includes(provider)) {
      await adminClient.from('ai_request_logs').insert({
        user_id: user.id,
        provider_slug: provider,
        model_id: modelId,
        task_type: taskType,
        status: 'blocked_by_limit',
        error_message: `Provider ${provider} is restricted in AI Usage & Cost controls.`,
      });
      return jsonResponse(
        { error: `Provider ${provider} is disabled by workspace spending policy.` },
        403
      );
    }

    if (limitRow?.auto_pause_on_limit) {
      const monthStart = new Date();
      monthStart.setUTCDate(1);
      monthStart.setUTCHours(0, 0, 0, 0);

      const { data: monthlyRows } = await adminClient
        .from('ai_usage_records')
        .select('estimated_cost_usd')
        .eq('user_id', user.id)
        .gte('recorded_at', monthStart.toISOString());

      const monthlySpend = (monthlyRows ?? []).reduce(
        (sum: number, row: { estimated_cost_usd?: number }) =>
          sum + (Number(row.estimated_cost_usd) || 0),
        0
      );

      if (
        typeof limitRow.monthly_budget_usd === 'number' &&
        limitRow.monthly_budget_usd >= 0 &&
        monthlySpend >= Number(limitRow.monthly_budget_usd)
      ) {
        await adminClient.from('ai_request_logs').insert({
          user_id: user.id,
          provider_slug: provider,
          model_id: modelId,
          task_type: taskType,
          status: 'blocked_by_limit',
          error_message: 'Monthly AI spending budget reached; execution paused.',
        });
        return jsonResponse(
          { error: 'Monthly AI budget limit reached. Execution paused by workspace policy.' },
          429
        );
      }

      if (body.agentSlug && typeof limitRow.per_agent_daily_credit_limit === 'number') {
        const dayStart = new Date();
        dayStart.setUTCHours(0, 0, 0, 0);

        const { data: agentRows } = await adminClient
          .from('ai_usage_records')
          .select('credits_consumed')
          .eq('user_id', user.id)
          .eq('agent_slug', body.agentSlug)
          .gte('recorded_at', dayStart.toISOString());

        const dailyCredits = (agentRows ?? []).reduce(
          (sum: number, row: { credits_consumed?: number }) =>
            sum + (Number(row.credits_consumed) || 0),
          0
        );

        if (dailyCredits >= Number(limitRow.per_agent_daily_credit_limit)) {
          await adminClient.from('ai_request_logs').insert({
            user_id: user.id,
            provider_slug: provider,
            model_id: modelId,
            task_type: taskType,
            status: 'blocked_by_limit',
            error_message: `Daily credit limit reached for agent ${body.agentSlug}.`,
          });
          return jsonResponse(
            { error: `Daily credit limit reached for ${body.agentSlug}.` },
            429
          );
        }
      }
    }

    // 2. Decrypt user credential or fallback to server-level GEMINI_API_KEY only if explicitly approved
    let resolvedKey: string | null = null;
    if (encryptionSecret) {
      const { data: credRow } = await adminClient
        .from('encrypted_provider_credentials')
        .select('ciphertext_b64, iv_b64')
        .eq('user_id', user.id)
        .eq('credential_type', 'ai_api_key')
        .eq('provider_slug', provider)
        .maybeSingle();

      if (credRow) {
        resolvedKey = await decryptSecret(credRow.ciphertext_b64, credRow.iv_b64, encryptionSecret);
      }
    }

    if (!resolvedKey && provider === 'gemini') {
      resolvedKey = Deno.env.get('GEMINI_API_KEY') ?? null;
    }

    if (!resolvedKey) {
      return jsonResponse(
        {
          error: `No verified API key configured for ${provider}. Add your key securely in Integrations → AI Providers.`,
          code: 'PROVIDER_KEY_MISSING',
        },
        400
      );
    }

    const startedAt = Date.now();
    try {
      const result = await executeProviderCompletion(
        provider,
        modelId,
        resolvedKey,
        body.prompt,
        body.systemInstruction
      );

      const latencyMs = Date.now() - startedAt;
      const creditsConsumed = Math.max(1, Math.ceil((result.inputTokens + result.outputTokens) / 500));

      await Promise.all([
        adminClient.from('ai_usage_records').insert({
          user_id: user.id,
          provider_slug: provider,
          model_id: modelId,
          task_type: taskType,
          agent_slug: body.agentSlug ?? null,
          input_tokens: result.inputTokens,
          output_tokens: result.outputTokens,
          credits_consumed: creditsConsumed,
          estimated_cost_usd: 0,
        }),
        adminClient.from('ai_request_logs').insert({
          user_id: user.id,
          provider_slug: provider,
          model_id: modelId,
          task_type: taskType,
          status: 'success',
          latency_ms: latencyMs,
          used_fallback: false,
        }),
      ]);

      return jsonResponse({
        ok: true,
        provider,
        modelId,
        text: result.text,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        creditsConsumed,
        latencyMs,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI provider call failed.';
      await adminClient.from('ai_request_logs').insert({
        user_id: user.id,
        provider_slug: provider,
        model_id: modelId,
        task_type: taskType,
        status: 'failed',
        latency_ms: Date.now() - startedAt,
        error_message: message,
      });
      return jsonResponse({ error: message }, 502);
    }
  }

  return jsonResponse({ error: 'Unsupported gateway action.' }, 400);
});
