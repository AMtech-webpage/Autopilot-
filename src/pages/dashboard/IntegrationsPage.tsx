import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Cpu, DollarSign, Plug, Search, ShieldAlert } from 'lucide-react';
import { AiProvidersSection } from '@/src/components/integrations/AiProvidersSection';
import { AiUsageCostPanel } from '@/src/components/integrations/AiUsageCostPanel';
import { GoogleSignInButton } from '@/src/components/integrations/GoogleSignInButton';
import { IntegrationConnectionModal } from '@/src/components/integrations/IntegrationConnectionModal';
import { PlatformLogo } from '@/src/components/integrations/PlatformLogo';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, Input, Select } from '@/src/components/ui';
import {
  INTEGRATION_CATEGORIES,
  INTEGRATIONS_CATALOG,
} from '@/src/constants/integrationsCatalog';
import { useAuth } from '@/src/contexts/AuthContext';
import { useGoogleWorkspace } from '@/src/contexts/GoogleWorkspaceContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { aiGatewayService } from '@/src/services/aiGateway.service';
import { billingService } from '@/src/services/billing.service';
import { integrationsService } from '@/src/services/integrations.service';
import type { AiCreditBalance } from '@/src/types/billing';
import type {
  AiProviderConfigState,
  AiProviderSlug,
  AiRequestLogItem,
  AiUsageRecordItem,
  IntegrationAccountState,
  IntegrationCatalogItem,
  IntegrationCategory,
  IntegrationStatus,
  WorkspaceSpendingLimit,
} from '@/src/types/integrations';

type ActiveTab = 'marketplace' | 'ai_providers' | 'usage_cost';

function badgeVariantForStatus(
  status: IntegrationStatus
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  if (status === 'connected') return 'success';
  if (status === 'awaiting_approval') return 'info';
  if (
    status === 'requires_configuration' ||
    status === 'permission_missing' ||
    status === 'expired'
  ) {
    return 'warning';
  }
  if (status === 'temporarily_unavailable') return 'danger';
  return 'neutral';
}

export function IntegrationsPage() {
  useDocumentTitle('Integrations Centre');
  const { user } = useAuth();
  const googleWs = useGoogleWorkspace();

  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | IntegrationCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | IntegrationStatus>('all');

  const [accounts, setAccounts] = useState<Record<string, IntegrationAccountState>>(() =>
    integrationsService.buildDefaultAccounts()
  );
  const [providerConfigs, setProviderConfigs] = useState<AiProviderConfigState[]>(() =>
    aiGatewayService.buildDefaultProviderConfigs()
  );
  const [usage, setUsage] = useState<AiUsageRecordItem[]>([]);
  const [logs, setLogs] = useState<AiRequestLogItem[]>([]);
  const [limits, setLimits] = useState<WorkspaceSpendingLimit>({
    monthlyBudgetUsd: 25,
    alertThresholdPercent: 80,
    perAgentDailyCreditLimit: 200,
    allowedProviders: ['gemini', 'groq'],
    allowPaidFallback: false,
    autoPauseOnLimit: true,
  });
  const [creditBalance, setCreditBalance] = useState<AiCreditBalance>({
    totalCredits: 250,
    usedCredits: 0,
    reservedCredits: 0,
    availableCredits: 250,
    periodStart: null,
    periodEnd: null,
  });
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IntegrationCatalogItem | null>(null);

  const loadAll = useCallback(async () => {
    const uid = user?.id ?? null;
    const [intRes, provRes, usageRes, billRes] = await Promise.all([
      integrationsService.loadAccountStates(uid),
      aiGatewayService.loadProviderConfigs(uid),
      aiGatewayService.loadUsageAndBudget(uid),
      billingService.loadBillingSnapshot(uid),
    ]);
    const mergedAccounts = { ...intRes.accounts };
    if (googleWs.isConnected) {
      for (const item of INTEGRATIONS_CATALOG) {
        if (integrationsService.isGoogleWorkspaceClientSlug(item.slug)) {
          const existing = mergedAccounts[item.slug];
          mergedAccounts[item.slug] = {
            platformSlug: item.slug,
            accountLabel:
              googleWs.googleUser?.email ??
              googleWs.googleUser?.displayName ??
              existing?.accountLabel ??
              'Google Account',
            status: 'connected',
            grantedScopes: item.capabilities.map((c) => c.requiredScope),
            enabledCapabilities:
              existing?.enabledCapabilities && existing.enabledCapabilities.length > 0
                ? existing.enabledCapabilities
                : item.capabilities.map((c) => c.key),
            lastCheckedAt: existing?.lastCheckedAt ?? new Date().toISOString(),
            lastError: null,
            consentAcceptedAt: existing?.consentAcceptedAt ?? new Date().toISOString(),
          };
        }
      }
    }
    setAccounts(mergedAccounts);
    setProviderConfigs(provRes.configs);
    setUsage(usageRes.usage);
    setLogs(usageRes.logs);
    setLimits(usageRes.limits);
    setCreditBalance(billRes.creditBalance);
    setMigrationRequired(
      intRes.migrationRequired || provRes.migrationRequired || usageRes.migrationRequired
    );
  }, [user?.id, googleWs.isConnected, googleWs.googleUser?.email, googleWs.googleUser?.displayName]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredCatalog = useMemo(() => {
    return INTEGRATIONS_CATALOG.filter((item) => {
      if (selectedCategory !== 'All' && !item.categories.includes(selectedCategory)) {
        return false;
      }
      const accountStatus = accounts[item.slug]?.status ?? 'not_connected';
      if (statusFilter !== 'all' && accountStatus !== statusFilter) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        item.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [accounts, searchQuery, selectedCategory, statusFilter]);

  const connectedCount = useMemo(
    () => Object.values(accounts).filter((a) => a.status === 'connected').length,
    [accounts]
  );
  const actionNeededCount = useMemo(
    () =>
      Object.values(accounts).filter((a) =>
        ['requires_configuration', 'permission_missing', 'expired'].includes(a.status)
      ).length,
    [accounts]
  );
  const aiReadyCount = useMemo(
    () => providerConfigs.filter((c) => c.hasApiKey).length,
    [providerConfigs]
  );

  const handleStartOAuth = async (item: IntegrationCatalogItem) => {
    if (integrationsService.isGoogleWorkspaceClientSlug(item.slug)) {
      const res = await googleWs.connect();
      await loadAll();
      return {
        ok: res.ok,
        message: res.ok
          ? `${item.name} connected via Google Workspace. Your live data is now available across Inbox, Files, Projects & Tasks, and Client CRM.`
          : res.error ?? 'Google sign-in was cancelled or blocked.',
      };
    }
    if (!user?.id) {
      return { ok: false, message: 'Sign in before connecting external platform integrations.' };
    }
    const res = await integrationsService.recordConsentAndStartOAuth(user.id, item);
    if (res.ok && res.authorizationUrl) {
      window.location.assign(res.authorizationUrl);
    }
    await loadAll();
    return { ok: res.ok, message: res.message };
  };

  const handleDisconnect = async (slug: string) => {
    if (integrationsService.isGoogleWorkspaceClientSlug(slug)) {
      await googleWs.disconnect();
      await loadAll();
      return { ok: true, message: 'Disconnected Google Workspace session and cleared in-memory token.' };
    }
    if (!user?.id) return { ok: false, message: 'Sign in required.' };
    const res = await integrationsService.disconnectIntegration(user.id, slug);
    await loadAll();
    return res;
  };

  const handleToggleCapability = async (slug: string, capKey: string) => {
    if (!user?.id) return;
    const current = accounts[slug]?.enabledCapabilities ?? [];
    const next = current.includes(capKey)
      ? current.filter((c) => c !== capKey)
      : [...current, capKey];
    await integrationsService.toggleCapability(user.id, slug, next);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations Centre"
        description="Connect Google Workspace, Social channels, Productivity tools, File Storage, Payment services, and Central AI Gateway providers."
      />

      {migrationRequired ? (
        <div className="flex items-start gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Run <code className="font-mono">20261201_platform_core_and_integrations.sql</code> in Supabase to persist integration scopes, encrypted provider metadata, and AI usage records.
          </span>
        </div>
      ) : null}

      {/* Google Workspace Quick Connect Strip */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4 border-line-strong">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">Google Workspace Suite</p>
          <p className="text-xs text-ink-secondary">
            {googleWs.isConnected
              ? `Connected as ${googleWs.googleUser?.email ?? googleWs.googleUser?.displayName ?? 'Google User'} — Gmail, Drive, Picker, Calendar, Tasks, Chat, and Contacts are active.`
              : 'Connect once with Google to unlock Gmail, Google Drive, Google Picker, Calendar, Tasks, Chat, and Contacts across your workspace.'}
          </p>
          {googleWs.error ? (
            <p className="text-xs text-status-danger">{googleWs.error}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {googleWs.isConnected ? (
            <Button variant="outline" size="sm" onClick={googleWs.disconnect}>
              Disconnect Google
            </Button>
          ) : (
            <GoogleSignInButton
              isLoading={googleWs.isConnecting}
              onClick={() => void googleWs.connect()}
            />
          )}
        </div>
      </Card>

      {/* Connected Overview Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card padding="md">
          <p className="text-xs text-ink-secondary">Connected Platforms</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-ink">
            {connectedCount}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Active OAuth or verified API links</p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-ink-secondary">Needs Configuration / Renewal</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-ink">
            {actionNeededCount}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Missing scopes, keys, or expired tokens</p>
        </Card>
        <Card padding="md">
          <p className="text-xs text-ink-secondary">AI Providers Ready</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-ink">
            {aiReadyCount} / {providerConfigs.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Encrypted server-side keys stored</p>
        </Card>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {[
          { id: 'marketplace' as const, label: 'Connected & Marketplace', icon: Plug },
          { id: 'ai_providers' as const, label: 'AI Providers & Gateway', icon: Cpu },
          { id: 'usage_cost' as const, label: 'AI Usage & Cost', icon: DollarSign },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-accent bg-brand-gradient text-ink shadow-accent-sm'
                  : 'border-line bg-card text-ink-secondary hover:border-line-strong hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'marketplace' ? (
        <div className="space-y-5">
          {/* Search, Category Filter & Status Filter */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Input
                placeholder="Search integrations (Gmail, Instagram, Notion, Paystack...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="lg:col-span-4">
              <Select
                options={[
                  { value: 'All', label: 'All Categories' },
                  ...INTEGRATION_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as 'All' | IntegrationCategory)
                }
              />
            </div>
            <div className="lg:col-span-3">
              <Select
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'connected', label: 'Connected' },
                  { value: 'not_connected', label: 'Not Connected' },
                  { value: 'requires_configuration', label: 'Requires Configuration' },
                  { value: 'awaiting_approval', label: 'Awaiting Approval' },
                  { value: 'permission_missing', label: 'Permission Missing' },
                  { value: 'expired', label: 'Expired' },
                  { value: 'disconnected', label: 'Disconnected' },
                ]}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | IntegrationStatus)}
              />
            </div>
          </div>

          {/* Deduplicated Integration Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredCatalog.map((item) => {
              const state = accounts[item.slug] ?? {
                platformSlug: item.slug,
                accountLabel: null,
                status: 'not_connected' as IntegrationStatus,
                grantedScopes: [],
                enabledCapabilities: [],
                lastCheckedAt: null,
                lastError: null,
                consentAcceptedAt: null,
              };

              return (
                <Card key={item.slug} padding="lg" className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <PlatformLogo slug={item.slug} name={item.name} />
                        <div>
                          <h2 className="text-sm font-semibold text-ink">{item.name}</h2>
                          <p className="text-xs text-ink-muted">{item.categories.join(' · ')}</p>
                        </div>
                      </div>
                      <Badge variant={badgeVariantForStatus(state.status)}>
                        {state.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>

                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {item.shortDescription}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                      <span>{item.connectionMode.toUpperCase()}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.requiresAppReview ? 'External app review required' : 'Standard API / OAuth'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                    <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                      {state.status === 'connected' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                          <span>{state.enabledCapabilities.length} active</span>
                        </>
                      ) : (
                        <span>
                          {state.lastCheckedAt
                            ? `Checked ${new Date(state.lastCheckedAt).toLocaleDateString()}`
                            : 'Ready to review'}
                        </span>
                      )}
                    </span>

                    <Button
                      variant={state.status === 'connected' ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => setSelectedItem(item)}
                    >
                      {item.providerSlugRef
                        ? 'Configure AI'
                        : state.status === 'connected'
                          ? 'Manage'
                          : 'Connect'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}

      {activeTab === 'ai_providers' ? (
        <AiProvidersSection
          configs={providerConfigs}
          onSaveKey={async (slug: AiProviderSlug, apiKey: string, modelId: string) => {
            const res = await aiGatewayService.saveEncryptedProviderKey(slug, apiKey, modelId);
            await loadAll();
            return res;
          }}
          onDeleteKey={async (slug: AiProviderSlug) => {
            const res = await aiGatewayService.removeProviderKey(slug);
            await loadAll();
            return res;
          }}
          onSaveRouting={async (updated) => {
            if (!user?.id) return { ok: false, error: 'Sign in required.' };
            const res = await aiGatewayService.saveProviderRouting(user.id, updated);
            await loadAll();
            return res;
          }}
        />
      ) : null}

      {activeTab === 'usage_cost' ? (
        <AiUsageCostPanel
          creditBalance={creditBalance}
          usage={usage}
          logs={logs}
          limits={limits}
          onSaveLimits={async (next) => {
            if (!user?.id) return { ok: false, error: 'Sign in required.' };
            const res = await aiGatewayService.saveSpendingLimits(user.id, next);
            await loadAll();
            return res;
          }}
        />
      ) : null}

      <IntegrationConnectionModal
        item={selectedItem}
        account={selectedItem ? accounts[selectedItem.slug] ?? null : null}
        onClose={() => setSelectedItem(null)}
        onStartOAuth={handleStartOAuth}
        onDisconnect={handleDisconnect}
        onToggleCapability={handleToggleCapability}
        onOpenAiProviderTab={() => setActiveTab('ai_providers')}
      />
    </div>
  );
}
