import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bot, Check, Power, Search, ShieldCheck, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, Input, Modal, Select } from '@/src/components/ui';
import { MARKETPLACE_AGENTS, MARKETPLACE_CATEGORIES } from '@/src/constants/marketplaceAgents';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { integrationsService } from '@/src/services/integrations.service';
import { workspaceDataService } from '@/src/services/workspaceData.service';
import type { IntegrationAccountState } from '@/src/types/integrations';
import type {
  InstalledAgentRecord,
  MarketplaceAgent,
  MarketplaceCategory,
} from '@/src/types/platform';

export function MarketplacePage() {
  useDocumentTitle('AI Workforce Marketplace');
  const { user } = useAuth();

  const [category, setCategory] = useState<MarketplaceCategory>('All');
  const [search, setSearch] = useState('');
  const [installed, setInstalled] = useState<InstalledAgentRecord[]>([]);
  const [integrationStates, setIntegrationStates] = useState<
    Record<string, IntegrationAccountState>
  >({});
  const [configuringAgent, setConfiguringAgent] = useState<MarketplaceAgent | null>(null);
  const [approvalMode, setApprovalMode] = useState<InstalledAgentRecord['approvalMode']>(
    'require_approval'
  );
  const [notice, setNotice] = useState<string | null>(null);

  const loadMarketplaceData = useCallback(async () => {
    const [instRes, intRes] = await Promise.all([
      workspaceDataService.listInstalledAgents(user?.id ?? null),
      integrationsService.loadAccountStates(user?.id ?? null),
    ]);
    setInstalled(instRes.installed);
    setIntegrationStates(intRes.accounts);
  }, [user?.id]);

  useEffect(() => {
    loadMarketplaceData();
  }, [loadMarketplaceData]);

  const installedBySlug = useMemo(
    () => new Map(installed.map((item) => [item.agentSlug, item])),
    [installed]
  );

  const filteredAgents = useMemo(() => {
    return MARKETPLACE_AGENTS.filter((agent) => {
      if (category === 'Featured' && !agent.featured) return false;
      if (category !== 'All' && category !== 'Featured' && agent.category !== category) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        agent.name.toLowerCase().includes(q) ||
        agent.description.toLowerCase().includes(q) ||
        agent.category.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const getMissingIntegrations = (agent: MarketplaceAgent): string[] => {
    return agent.requiredIntegrations.filter(
      (slug) => integrationStates[slug]?.status !== 'connected'
    );
  };

  const handleInstall = async (agent: MarketplaceAgent) => {
    if (!user?.id) {
      setNotice('Sign in to install and configure AI agents in your workspace.');
      return;
    }
    const missing = getMissingIntegrations(agent);
    // Never mark an agent requiring unconfigured integrations as fully active until tools are connected
    const res = await workspaceDataService.installAgent(user.id, agent, missing.length === 0);
    if (!res.ok) {
      setNotice(res.error ?? 'Could not install agent.');
      return;
    }
    setNotice(
      missing.length === 0
        ? `${agent.name} installed and activated.`
        : `${agent.name} installed in standby. Connect ${missing.join(', ')} in Integrations to activate.`
    );
    await loadMarketplaceData();
  };

  const handleToggleActive = async (agent: MarketplaceAgent, record: InstalledAgentRecord) => {
    if (!user?.id) return;
    const missing = getMissingIntegrations(agent);
    if (!record.isActive && missing.length > 0) {
      setNotice(
        `Cannot activate ${agent.name} while required integrations (${missing.join(', ')}) are disconnected.`
      );
      return;
    }
    await workspaceDataService.updateInstalledAgent(user.id, agent.slug, {
      isActive: !record.isActive,
    });
    await loadMarketplaceData();
  };

  const handleSaveConfig = async () => {
    if (!user?.id || !configuringAgent) return;
    await workspaceDataService.updateInstalledAgent(user.id, configuringAgent.slug, {
      approvalMode,
    });
    setConfiguringAgent(null);
    setNotice(`Updated governance policy for ${configuringAgent.name}.`);
    await loadMarketplaceData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Workforce Marketplace"
        description="Discover specialised AI agents, review required permissions, and install assistants aligned with your connected stack."
        action={
          <Link to={ROUTES.INTEGRATIONS}>
            <Button variant="outline" size="sm">
              Manage Integrations
            </Button>
          </Link>
        }
      />

      {notice ? (
        <div className="rounded-xl border border-line bg-card px-4 py-3 text-xs text-ink-secondary">
          {notice}
        </div>
      ) : null}

      {/* Search & Category Strip */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {MARKETPLACE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? 'border-accent bg-brand-gradient text-ink shadow-accent-sm'
                  : 'border-line bg-card text-ink-secondary hover:border-line-strong hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="w-full lg:w-72">
          <Input
            placeholder="Search agents or capabilities..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Agent Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filteredAgents.map((agent) => {
          const record = installedBySlug.get(agent.slug);
          const missing = getMissingIntegrations(agent);

          return (
            <Card key={agent.slug} padding="lg" className="flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent/35 bg-accent/10 text-accent">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-ink">{agent.name}</h2>
                      <p className="text-xs text-ink-muted">
                        {agent.category} · {agent.pricingCategory}
                      </p>
                    </div>
                  </div>
                  {record ? (
                    <Badge variant={record.isActive ? 'success' : 'warning'}>
                      {record.isActive ? 'Active' : 'Standby'}
                    </Badge>
                  ) : null}
                </div>

                <p className="text-xs leading-relaxed text-ink-secondary">{agent.description}</p>

                <div className="space-y-1.5 border-t border-line pt-3">
                  <p className="text-xs font-medium text-ink">Capabilities</p>
                  <ul className="space-y-1 text-xs text-ink-secondary">
                    {agent.capabilities.map((cap) => (
                      <li key={cap} className="flex items-center gap-1.5">
                        <Check className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5 border-t border-line pt-3 text-xs">
                  <p className="font-medium text-ink">Required integrations</p>
                  <p className="text-ink-secondary capitalize">
                    {agent.requiredIntegrations.map((s) => s.replace(/_/g, ' ')).join(', ')}
                  </p>
                  {missing.length > 0 ? (
                    <p className="text-amber-300">
                      Connect {missing.map((s) => s.replace(/_/g, ' ')).join(', ')} before live execution.
                    </p>
                  ) : (
                    <p className="flex items-center gap-1 text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>All required integrations connected</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1 text-xs text-ink-muted">
                  <span className="font-medium text-ink-secondary">Permissions: </span>
                  {agent.requiredPermissions.join(' · ')}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                {!record ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={() => handleInstall(agent)}
                  >
                    Install Agent
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Sliders className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setConfiguringAgent(agent);
                        setApprovalMode(record.approvalMode);
                      }}
                    >
                      Configure
                    </Button>
                    <Button
                      variant={record.isActive ? 'secondary' : 'primary'}
                      size="sm"
                      leftIcon={<Power className="h-3.5 w-3.5" />}
                      onClick={() => handleToggleActive(agent, record)}
                    >
                      {record.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(configuringAgent)}
        onClose={() => setConfiguringAgent(null)}
        title={`Configure ${configuringAgent?.name ?? 'Agent'}`}
        description="Control when this installed assistant requires explicit human approval."
      >
        <div className="space-y-4">
          <Select
            label="Approval policy"
            options={[
              { value: 'require_approval', label: 'Require explicit approval for external actions' },
              { value: 'draft_only', label: 'Prepare workspace drafts only' },
              { value: 'autonomous_low_risk', label: 'Auto-run low-risk internal tagging' },
            ]}
            value={approvalMode}
            onChange={(e) =>
              setApprovalMode(e.target.value as InstalledAgentRecord['approvalMode'])
            }
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfiguringAgent(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveConfig}>
              Save Agent Policy
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
