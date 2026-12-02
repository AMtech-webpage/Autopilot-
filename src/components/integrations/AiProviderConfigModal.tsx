import { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge, Button, Input, Modal, Select } from '@/src/components/ui';
import type {
  AiProviderConfigState,
  AiProviderDefinition,
} from '@/src/types/integrations';

interface Props {
  provider: AiProviderDefinition | null;
  config: AiProviderConfigState | null;
  onClose: () => void;
  onSaveKey: (
    providerSlug: AiProviderDefinition['slug'],
    apiKey: string,
    modelId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteKey: (
    providerSlug: AiProviderDefinition['slug']
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveRouting: (updated: AiProviderConfigState) => Promise<{ ok: boolean; error?: string }>;
}

export function AiProviderConfigModal({
  provider,
  config,
  onClose,
  onSaveKey,
  onDeleteKey,
  onSaveRouting,
}: Props) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [allowAsFallback, setAllowAsFallback] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (provider && config) {
      setSelectedModel(config.selectedModel || provider.models[0]?.id || '');
      setAllowAsFallback(config.allowAsFallback);
      setApiKeyInput('');
      setFeedback(null);
    }
  }, [provider, config]);

  if (!provider || !config) return null;

  const handleSaveKey = async () => {
    if (!apiKeyInput.trim()) {
      setFeedback('Paste a valid API key to encrypt and store on the server.');
      return;
    }
    setIsSaving(true);
    const res = await onSaveKey(provider.slug, apiKeyInput.trim(), selectedModel);
    setIsSaving(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Failed to store API key.');
      return;
    }
    setApiKeyInput('');
    setFeedback('API key encrypted server-side and verified in Central AI Gateway.');
  };

  const handleDeleteKey = async () => {
    setIsSaving(true);
    const res = await onDeleteKey(provider.slug);
    setIsSaving(false);
    setFeedback(res.ok ? 'Encrypted server-side API key removed.' : res.error ?? 'Failed.');
  };

  const handleSaveModelAndFallback = async () => {
    setIsSaving(true);
    const res = await onSaveRouting({
      ...config,
      selectedModel,
      allowAsFallback,
    });
    setIsSaving(false);
    setFeedback(res.ok ? 'Provider model and fallback preference saved.' : res.error ?? 'Failed.');
  };

  return (
    <Modal
      open={Boolean(provider)}
      onClose={onClose}
      title={`${provider.name} Configuration`}
      description={provider.shortDescription}
      size="lg"
    >
      <div className="space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="text-ink-secondary">
              {config.hasApiKey
                ? `Encrypted key stored (${config.keyFingerprint ?? 'verified'})`
                : 'No personal API key stored'}
            </span>
          </div>
          <Badge variant={config.hasApiKey ? 'success' : 'neutral'}>
            {config.status.replace(/_/g, ' ')}
          </Badge>
        </div>

        {/* Setup Steps */}
        <div className="space-y-2 rounded-xl border border-line bg-canvas p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-ink">Setup instructions</p>
            <a
              href={provider.docsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-accent-soft hover:underline"
            >
              <span>Official Docs</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <ol className="space-y-1 text-ink-secondary list-decimal list-inside">
            {provider.setupSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="border-t border-line pt-2 text-[11px] text-ink-muted">
            {provider.pricingSummary}
          </p>
        </div>

        {/* Model Selection */}
        <Select
          label="Default model"
          options={provider.models.map((m) => ({
            value: m.id,
            label: `${m.label} (${m.contextWindow} · ${m.pricingTier})`,
          }))}
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
        />

        {/* Encrypted Server-Side API Key Input */}
        <div className="space-y-2 rounded-xl border border-line bg-canvas p-4">
          <Input
            label="API Key (encrypted server-side — never stored in browser)"
            type="password"
            autoComplete="off"
            placeholder={provider.keyFormatHint}
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            leftIcon={<KeyRound className="h-4 w-4" />}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {config.hasApiKey ? (
              <Button
                variant="danger"
                size="sm"
                isLoading={isSaving}
                onClick={handleDeleteKey}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Delete Stored Key
              </Button>
            ) : (
              <span className="text-[11px] text-ink-muted">
                Transmitted only to Supabase Edge Function <code className="font-mono">ai-gateway</code>.
              </span>
            )}
            <Button variant="primary" size="sm" isLoading={isSaving} onClick={handleSaveKey}>
              Encrypt &amp; Save Key
            </Button>
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas p-3 text-ink-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={allowAsFallback}
            onChange={(e) => setAllowAsFallback(e.target.checked)}
            className="mt-0.5 accent-accent"
          />
          <span>
            Allow Central AI Gateway to use this provider as an approved fallback when the primary provider is rate-limited.
          </span>
        </label>

        {feedback ? (
          <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-ink-secondary">
            {feedback}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" size="sm" isLoading={isSaving} onClick={handleSaveModelAndFallback}>
            Save Model &amp; Routing
          </Button>
        </div>
      </div>
    </Modal>
  );
}
