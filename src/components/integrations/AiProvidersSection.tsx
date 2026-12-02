import { useState } from 'react';
import { Bot, Check, Cpu, Sliders } from 'lucide-react';
import { Badge, Button, Card } from '@/src/components/ui';
import {
  AI_PROVIDER_DEFINITIONS,
  AI_TASK_LABELS,
} from '@/src/constants/integrationsCatalog';
import { AiProviderConfigModal } from './AiProviderConfigModal';
import { PlatformLogo } from './PlatformLogo';
import type {
  AiProviderConfigState,
  AiProviderDefinition,
  AiProviderSlug,
  AiTaskType,
} from '@/src/types/integrations';

interface Props {
  configs: AiProviderConfigState[];
  onSaveKey: (
    providerSlug: AiProviderSlug,
    apiKey: string,
    modelId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteKey: (providerSlug: AiProviderSlug) => Promise<{ ok: boolean; error?: string }>;
  onSaveRouting: (updated: AiProviderConfigState) => Promise<{ ok: boolean; error?: string }>;
}

const TASK_KEYS = Object.keys(AI_TASK_LABELS) as AiTaskType[];

export function AiProvidersSection({
  configs,
  onSaveKey,
  onDeleteKey,
  onSaveRouting,
}: Props) {
  const [selectedProvider, setSelectedProvider] = useState<AiProviderDefinition | null>(null);
  const [routingNotice, setRoutingNotice] = useState<string | null>(null);

  const configBySlug = new Map(configs.map((c) => [c.providerSlug, c]));

  const toggleTaskRouting = async (providerSlug: AiProviderSlug, taskType: AiTaskType) => {
    const current = configBySlug.get(providerSlug);
    if (!current) return;
    const updated: AiProviderConfigState = {
      ...current,
      taskRouting: {
        ...current.taskRouting,
        [taskType]: !current.taskRouting?.[taskType],
      },
    };
    const res = await onSaveRouting(updated);
    setRoutingNotice(
      res.ok
        ? `Updated ${AI_TASK_LABELS[taskType].label} routing preference.`
        : res.error ?? 'Could not save routing preference.'
    );
  };

  return (
    <div className="space-y-6">
      <Card padding="lg" className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Cpu className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Central AI Gateway &amp; Provider Management</span>
        </div>
        <p className="text-xs leading-relaxed text-ink-secondary">
          Configure API keys securely on our backend (never stored in browser localStorage), choose models with clear free-tier vs pay-as-you-go indicators, and route tasks intentionally. AUTOPILOT AI never switches silently to an unapproved paid provider.
        </p>
      </Card>

      {/* Provider Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {AI_PROVIDER_DEFINITIONS.map((provider) => {
          const cfg = configBySlug.get(provider.slug);
          const connected = cfg?.hasApiKey || cfg?.status === 'connected';

          return (
            <Card key={provider.slug} padding="lg" className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PlatformLogo slug={provider.slug} name={provider.name} />
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{provider.name}</h3>
                      <p className="font-mono text-xs text-ink-muted">
                        {cfg?.selectedModel || provider.models[0]?.id}
                      </p>
                    </div>
                  </div>
                  <Badge variant={connected ? 'success' : 'neutral'}>
                    {connected ? 'Configured' : 'Not Configured'}
                  </Badge>
                </div>

                <p className="text-xs leading-relaxed text-ink-secondary">
                  {provider.shortDescription}
                </p>

                <div className="space-y-1 border-t border-line pt-3 text-xs">
                  <p className="font-medium text-ink">Available models</p>
                  {provider.models.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 text-ink-secondary">
                      <span className="truncate">{m.label}</span>
                      <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                        {m.pricingTier}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                <span className="font-mono text-[11px] text-ink-muted">
                  {cfg?.keyFingerprint ?? 'No key stored'}
                </span>
                <Button
                  variant={connected ? 'outline' : 'primary'}
                  size="sm"
                  leftIcon={<Sliders className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedProvider(provider)}
                >
                  {connected ? 'Manage Key & Models' : 'Configure Key'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Task-Based Routing Matrix */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="text-base font-semibold text-ink">Task-Based Gateway Routing</h3>
          </div>
          {routingNotice ? (
            <span className="text-xs text-accent-soft">{routingNotice}</span>
          ) : null}
        </div>

        <div className="divide-y divide-line">
          {TASK_KEYS.map((taskKey) => {
            const meta = AI_TASK_LABELS[taskKey];
            return (
              <div
                key={taskKey}
                className="flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{meta.label}</p>
                  <p className="text-xs text-ink-secondary">{meta.description}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {AI_PROVIDER_DEFINITIONS.map((provider) => {
                    const cfg = configBySlug.get(provider.slug);
                    const routed = Boolean(cfg?.taskRouting?.[taskKey]);
                    return (
                      <button
                        key={`${taskKey}-${provider.slug}`}
                        type="button"
                        onClick={() => toggleTaskRouting(provider.slug, taskKey)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          routed
                            ? 'border-accent bg-accent/15 text-ink'
                            : 'border-line bg-canvas text-ink-muted hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {routed ? <Check className="h-3 w-3 text-accent" /> : null}
                        <span>{provider.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <AiProviderConfigModal
        provider={selectedProvider}
        config={selectedProvider ? configBySlug.get(selectedProvider.slug) ?? null : null}
        onClose={() => setSelectedProvider(null)}
        onSaveKey={onSaveKey}
        onDeleteKey={onDeleteKey}
        onSaveRouting={onSaveRouting}
      />
    </div>
  );
}
