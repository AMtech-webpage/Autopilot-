import { useEffect, useState } from 'react';
import { Activity, DollarSign, Save, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input } from '@/src/components/ui';
import { AI_PROVIDER_DEFINITIONS } from '@/src/constants/integrationsCatalog';
import type { AiCreditBalance } from '@/src/types/billing';
import type {
  AiProviderSlug,
  AiRequestLogItem,
  AiUsageRecordItem,
  WorkspaceSpendingLimit,
} from '@/src/types/integrations';

interface Props {
  creditBalance: AiCreditBalance;
  usage: AiUsageRecordItem[];
  logs: AiRequestLogItem[];
  limits: WorkspaceSpendingLimit;
  onSaveLimits: (next: WorkspaceSpendingLimit) => Promise<{ ok: boolean; error?: string }>;
}

export function AiUsageCostPanel({
  creditBalance,
  usage,
  logs,
  limits,
  onSaveLimits,
}: Props) {
  const [draftLimits, setDraftLimits] = useState<WorkspaceSpendingLimit>(limits);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setDraftLimits(limits);
  }, [limits]);

  const totalTokens = usage.reduce((sum, u) => sum + u.inputTokens + u.outputTokens, 0);
  const totalEstimatedUsd = usage.reduce((sum, u) => sum + u.estimatedCostUsd, 0);

  const providerBreakdown = AI_PROVIDER_DEFINITIONS.map((provider) => {
    const rows = usage.filter((u) => u.providerSlug === provider.slug);
    return {
      slug: provider.slug,
      name: provider.name,
      requests: rows.length,
      credits: rows.reduce((s, r) => s + r.creditsConsumed, 0),
      usd: rows.reduce((s, r) => s + r.estimatedCostUsd, 0),
    };
  });

  const toggleAllowedProvider = (slug: AiProviderSlug) => {
    setDraftLimits((prev) => ({
      ...prev,
      allowedProviders: prev.allowedProviders.includes(slug)
        ? prev.allowedProviders.filter((p) => p !== slug)
        : [...prev.allowedProviders, slug],
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    const res = await onSaveLimits(draftLimits);
    setIsSaving(false);
    setFeedback(res.ok ? 'Spending limits & safety guardrails saved.' : res.error ?? 'Failed.');
  };

  return (
    <div className="space-y-6">
      {/* Real Metric Strip — Zero Fabricated Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card padding="md">
          <p className="text-xs text-ink-secondary">AI Credits Consumed</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            {creditBalance.usedCredits}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            of {creditBalance.totalCredits} plan credits
          </p>
        </Card>

        <Card padding="md">
          <p className="text-xs text-ink-secondary">Remaining Allowance</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            {creditBalance.availableCredits}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Active workspace balance</p>
        </Card>

        <Card padding="md">
          <p className="text-xs text-ink-secondary">Gateway Tokens Logged</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            {totalTokens.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Recorded across {usage.length} AI runs</p>
        </Card>

        <Card padding="md">
          <p className="text-xs text-ink-secondary">Estimated Spend</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            ${totalEstimatedUsd.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Monthly cap: ${draftLimits.monthlyBudgetUsd.toFixed(2)}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Spending Limits & Safety Controls */}
        <Card padding="lg" className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <DollarSign className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="text-base font-semibold text-ink">Spending Limits &amp; Auto-Pause</h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Monthly budget cap (USD)"
              type="number"
              min={0}
              step={1}
              value={String(draftLimits.monthlyBudgetUsd)}
              onChange={(e) =>
                setDraftLimits((p) => ({
                  ...p,
                  monthlyBudgetUsd: Math.max(0, Number(e.target.value) || 0),
                }))
              }
            />
            <Input
              label="Alert threshold (%)"
              type="number"
              min={10}
              max={100}
              value={String(draftLimits.alertThresholdPercent)}
              onChange={(e) =>
                setDraftLimits((p) => ({
                  ...p,
                  alertThresholdPercent: Math.min(100, Math.max(10, Number(e.target.value) || 80)),
                }))
              }
            />
          </div>

          <Input
            label="Per-agent daily credit limit"
            type="number"
            min={1}
            value={String(draftLimits.perAgentDailyCreditLimit)}
            onChange={(e) =>
              setDraftLimits((p) => ({
                ...p,
                perAgentDailyCreditLimit: Math.max(1, Number(e.target.value) || 200),
              }))
            }
          />

          <div className="space-y-2">
            <p className="text-xs font-medium text-ink">Allowed providers</p>
            <div className="flex flex-wrap gap-2">
              {AI_PROVIDER_DEFINITIONS.map((prov) => {
                const allowed = draftLimits.allowedProviders.includes(prov.slug);
                return (
                  <button
                    key={prov.slug}
                    type="button"
                    onClick={() => toggleAllowedProvider(prov.slug)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      allowed
                        ? 'border-accent bg-accent/15 text-ink'
                        : 'border-line bg-canvas text-ink-muted hover:border-line-strong'
                    }`}
                  >
                    {prov.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-t border-line pt-3 text-xs">
            <label className="flex items-start gap-2.5 text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={draftLimits.autoPauseOnLimit}
                onChange={(e) =>
                  setDraftLimits((p) => ({ ...p, autoPauseOnLimit: e.target.checked }))
                }
                className="mt-0.5 accent-accent"
              />
              <span>Automatically pause AI execution and notify me when monthly limits are reached</span>
            </label>

            <label className="flex items-start gap-2.5 text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={draftLimits.allowPaidFallback}
                onChange={(e) =>
                  setDraftLimits((p) => ({ ...p, allowPaidFallback: e.target.checked }))
                }
                className="mt-0.5 accent-accent"
              />
              <span>
                Allow fallback to approved paid providers when free tiers hit rate limits (stays OFF unless explicitly enabled)
              </span>
            </label>
          </div>

          {feedback ? (
            <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
              {feedback}
            </p>
          ) : null}

          <Button
            variant="primary"
            className="w-full"
            isLoading={isSaving}
            onClick={handleSave}
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save Spending Guardrails
          </Button>
        </Card>

        {/* Provider Breakdown & Gateway Request Logs */}
        <Card padding="lg" className="space-y-5 lg:col-span-7">
          <div className="border-b border-line pb-3">
            <h3 className="text-base font-semibold text-ink">Provider Usage Breakdown</h3>
            <p className="text-xs text-ink-secondary">
              Live telemetry logged by the Central AI Gateway—zero estimated placeholders.
            </p>
          </div>

          <div className="divide-y divide-line">
            {providerBreakdown.map((row) => (
              <div
                key={row.slug}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <span className="font-medium text-ink">{row.name}</span>
                <div className="flex items-center gap-4 font-mono tabular-nums text-ink-secondary">
                  <span>{row.requests} runs</span>
                  <span>{row.credits} credits</span>
                  <span>${row.usd.toFixed(4)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-ink">Recent Gateway Request Log</h4>
            </div>

            {logs.length === 0 ? (
              <EmptyState
                icon={<ShieldAlert className="h-5 w-5" />}
                title="No AI gateway requests logged yet"
                description="Run Workflow Builder or an AI assistant after configuring a provider key to inspect real latency, token, and status logs here."
              />
            ) : (
              <div className="divide-y divide-line rounded-xl border border-line bg-canvas px-4">
                {logs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-medium text-ink">
                        {log.providerSlug} · {log.modelId}
                      </span>
                      <p className="text-ink-muted">{log.taskType.replace('_', ' ')}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {log.latencyMs !== null ? (
                        <span className="font-mono tabular-nums text-ink-muted">
                          {log.latencyMs}ms
                        </span>
                      ) : null}
                      <Badge
                        variant={
                          log.status === 'success'
                            ? 'success'
                            : log.status === 'rate_limited'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {log.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
