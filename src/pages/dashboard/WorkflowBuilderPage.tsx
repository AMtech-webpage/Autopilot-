import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  GitBranch,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, Input, Select, Textarea } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { aiGatewayService } from '@/src/services/aiGateway.service';
import { integrationsService } from '@/src/services/integrations.service';
import { workspaceDataService } from '@/src/services/workspaceData.service';
import type { IntegrationAccountState } from '@/src/types/integrations';
import type { WorkflowDefinition, WorkflowNodeItem } from '@/src/types/platform';

const SAMPLE_PROMPTS = [
  'When a new client sends an email, create a client record, notify me and prepare a response.',
  'When a file is uploaded to Google Drive client assets, summarise the brief and add tasks to Notion.',
  'Every Friday afternoon, check overdue client invoices in Paystack and prepare polite follow-up drafts.',
];

function deterministicFallbackBlueprint(
  prompt: string,
  connectedAccounts: Record<string, IntegrationAccountState>
): {
  name: string;
  nodes: WorkflowNodeItem[];
  requiredIntegrations: string[];
  missingPermissions: string[];
} {
  const lower = prompt.toLowerCase();
  const required = new Set<string>();
  const nodes: WorkflowNodeItem[] = [];

  if (lower.includes('email') || lower.includes('gmail')) {
    required.add('gmail');
    nodes.push({
      id: 'node-trigger',
      kind: 'trigger',
      title: 'Inbound Client Email Received',
      integrationSlug: 'gmail',
      detail: 'Triggers when an email arrives from a client or unknown enquiry address.',
      requiredPermission: 'gmail.readonly',
    });
  } else if (lower.includes('drive') || lower.includes('file')) {
    required.add('google_drive');
    nodes.push({
      id: 'node-trigger',
      kind: 'trigger',
      title: 'New File Uploaded to Monitored Folder',
      integrationSlug: 'google_drive',
      detail: 'Detects newly added client briefs or project documents.',
      requiredPermission: 'drive.metadata.readonly',
    });
  } else if (lower.includes('invoice') || lower.includes('paystack')) {
    required.add('paystack');
    nodes.push({
      id: 'node-trigger',
      kind: 'trigger',
      title: 'Scheduled Invoice Status Check',
      integrationSlug: 'paystack',
      detail: 'Evaluates pending or paid invoice webhooks on schedule.',
      requiredPermission: 'paystack.webhook',
    });
  } else {
    nodes.push({
      id: 'node-trigger',
      kind: 'trigger',
      title: 'Workspace Event Trigger',
      integrationSlug: null,
      detail: 'Initiates when matching workspace event criteria occur.',
    });
  }

  if (lower.includes('client record') || lower.includes('crm')) {
    nodes.push({
      id: 'node-crm',
      kind: 'action',
      title: 'Create or Update Client CRM Record',
      integrationSlug: null,
      detail: 'Stores verified email/company metadata without guessing cross-platform matches.',
    });
  }

  if (lower.includes('notion')) {
    required.add('notion');
    nodes.push({
      id: 'node-notion',
      kind: 'action',
      title: 'Create Project Tasks in Notion',
      integrationSlug: 'notion',
      detail: 'Appends extracted action items into the linked Notion database.',
      requiredPermission: 'notion.write',
    });
  }

  if (lower.includes('notify')) {
    nodes.push({
      id: 'node-notify',
      kind: 'action',
      title: 'Send Workspace Notification',
      integrationSlug: null,
      detail: 'Alerts you inside Notifications Centre with direct review link.',
    });
  }

  required.add('gemini');
  nodes.push({
    id: 'node-ai',
    kind: 'ai_step',
    title: 'Prepare Summary or Response Draft',
    integrationSlug: 'gemini',
    detail: 'Routes through the Central AI Gateway using your configured provider limits.',
    requiredPermission: 'ai_gateway.gemini',
  });

  nodes.push({
    id: 'node-approval',
    kind: 'approval',
    title: 'Explicit Human Approval Gate',
    integrationSlug: null,
    detail: 'Workflow pauses here before any external reply or state-changing action is sent.',
  });

  const requiredList = Array.from(required);
  const missingPermissions = requiredList.filter(
    (slug) => connectedAccounts[slug]?.status !== 'connected'
  );

  return {
    name: prompt.slice(0, 54).trim() + (prompt.length > 54 ? '...' : ''),
    nodes,
    requiredIntegrations: requiredList,
    missingPermissions,
  };
}

export function WorkflowBuilderPage() {
  useDocumentTitle('Workflow Builder');
  const { user } = useAuth();

  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0]);
  const [workflowName, setWorkflowName] = useState('New Client Email Intake');
  const [nodes, setNodes] = useState<WorkflowNodeItem[]>([]);
  const [requiredIntegrations, setRequiredIntegrations] = useState<string[]>([]);
  const [missingPermissions, setMissingPermissions] = useState<string[]>([]);
  const [savedWorkflows, setSavedWorkflows] = useState<WorkflowDefinition[]>([]);
  const [connectedAccounts, setConnectedAccounts] = useState<
    Record<string, IntegrationAccountState>
  >({});
  const [generationSource, setGenerationSource] = useState<'gateway' | 'structural_preview' | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [explicitApprovalChecked, setExplicitApprovalChecked] = useState(false);

  const loadData = useCallback(async () => {
    const [wfRes, intRes] = await Promise.all([
      workspaceDataService.listWorkflows(user?.id ?? null),
      integrationsService.loadAccountStates(user?.id ?? null),
    ]);
    setSavedWorkflows(wfRes.workflows);
    setConnectedAccounts(intRes.accounts);
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerateBlueprint = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setFeedback(null);
    setExplicitApprovalChecked(false);

    const gatewayResult = await aiGatewayService.dispatchTask({
      providerSlug: 'gemini',
      modelId: 'gemini-2.5-flash',
      taskType: 'workflow_generation',
      systemInstruction:
        'Return strict JSON with keys: name (string), requiredIntegrations (string[]), nodes (array of {id, kind: trigger|condition|ai_step|action|approval, title, integrationSlug, detail}). Always include a final approval node.',
      prompt,
    });

    if (gatewayResult.ok && gatewayResult.text) {
      try {
        const cleaned = gatewayResult.text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned) as {
          name?: string;
          requiredIntegrations?: string[];
          nodes?: WorkflowNodeItem[];
        };
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          const reqs = Array.isArray(parsed.requiredIntegrations)
            ? parsed.requiredIntegrations
            : [];
          setWorkflowName(parsed.name || 'Generated Workflow');
          setNodes(parsed.nodes);
          setRequiredIntegrations(reqs);
          setMissingPermissions(
            reqs.filter((slug) => connectedAccounts[slug]?.status !== 'connected')
          );
          setGenerationSource('gateway');
          setIsGenerating(false);
          return;
        }
      } catch {
        // Fall through to deterministic structural parser notice below
      }
    }

    const preview = deterministicFallbackBlueprint(prompt, connectedAccounts);
    setWorkflowName(preview.name);
    setNodes(preview.nodes);
    setRequiredIntegrations(preview.requiredIntegrations);
    setMissingPermissions(preview.missingPermissions);
    setGenerationSource('structural_preview');
    setFeedback(
      gatewayResult.error
        ? `${gatewayResult.error} Showing local structural blueprint preview so you can still inspect and edit nodes.`
        : 'Showing local structural blueprint preview.'
    );
    setIsGenerating(false);
  };

  const handleUpdateNodeDetail = (nodeId: string, field: 'title' | 'detail' | 'kind', value: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, [field]: value } : n))
    );
  };

  const handleAddStep = () => {
    setNodes((prev) => [
      ...prev,
      {
        id: `node-${Date.now()}`,
        kind: 'action',
        title: 'Custom Workspace Step',
        integrationSlug: null,
        detail: 'Describe what this step should inspect or prepare.',
      },
    ]);
  };

  const handleSaveWorkflow = async (activate: boolean) => {
    if (!user?.id) {
      setFeedback('Sign in to save workflows to your Supabase workspace.');
      return;
    }
    if (activate && !explicitApprovalChecked) {
      setFeedback('Confirm explicit approval checkbox before activating any workflow.');
      return;
    }
    if (activate && missingPermissions.length > 0) {
      setFeedback(
        `Cannot activate while required integrations (${missingPermissions.join(', ')}) are disconnected. Save as draft instead.`
      );
      return;
    }

    const res = await workspaceDataService.saveWorkflow(user.id, {
      name: workflowName.trim() || 'Untitled Workflow',
      naturalLanguagePrompt: prompt,
      nodes,
      requiredIntegrations,
      missingPermissions,
      status: activate ? 'approved_active' : 'draft_pending_approval',
      approvedAt: activate ? new Date().toISOString() : null,
    });

    if (!res.ok) {
      setFeedback(res.error ?? 'Failed to save workflow.');
      return;
    }
    setFeedback(
      activate
        ? 'Workflow explicitly approved and activated.'
        : 'Workflow saved as draft (not executing until explicitly approved).'
    );
    await loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Builder"
        description="Describe an automation in plain English, review every node and missing permission, and approve before activation."
        action={
          <Link to={ROUTES.AUTOMATIONS}>
            <Button variant="outline" size="sm">
              Active Automations
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: NL Input & Saved Workflows */}
        <div className="space-y-6 lg:col-span-5">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Natural-Language Prompt</span>
            </div>

            <Textarea
              label="Describe what should happen"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />

            <div className="space-y-1.5">
              <p className="text-xs text-ink-muted">Try a workflow example:</p>
              <div className="flex flex-col gap-1.5">
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setPrompt(sample)}
                    className="rounded-lg border border-line bg-canvas px-3 py-2 text-left text-xs text-ink-secondary transition-colors hover:border-line-strong hover:text-ink cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <Button
              variant="primary"
              isLoading={isGenerating}
              onClick={handleGenerateBlueprint}
              leftIcon={<GitBranch className="h-4 w-4" />}
            >
              Generate Visual Workflow
            </Button>
          </Card>

          <Card padding="md" className="space-y-3">
            <h2 className="text-sm font-semibold text-ink">Saved Workflows</h2>
            {savedWorkflows.length === 0 ? (
              <p className="text-xs text-ink-muted">No saved workflows yet.</p>
            ) : (
              <div className="divide-y divide-line">
                {savedWorkflows.map((wf) => (
                  <div key={wf.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{wf.name}</p>
                      <p className="truncate text-ink-muted">
                        {wf.nodes.length} nodes · {wf.requiredIntegrations.join(', ') || 'Internal'}
                      </p>
                    </div>
                    <Badge
                      variant={
                        wf.status === 'approved_active'
                          ? 'success'
                          : wf.status === 'paused'
                            ? 'neutral'
                            : 'warning'
                      }
                    >
                      {wf.status === 'approved_active' ? 'Approved' : 'Draft'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Visual Connected Nodes & Approval Gate */}
        <Card padding="lg" className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Connected Workflow Graph</h2>
              <p className="text-xs text-ink-secondary">
                {generationSource === 'gateway'
                  ? 'Generated via Central AI Gateway. Inspect and edit before approving.'
                  : generationSource === 'structural_preview'
                    ? 'Structural draft preview. Review permissions and edit steps freely.'
                    : 'Generate a workflow blueprint from the prompt panel to inspect nodes.'}
              </p>
            </div>
            {nodes.length > 0 ? (
              <Button variant="outline" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={handleAddStep}>
                Add Step
              </Button>
            ) : null}
          </div>

          {feedback ? (
            <div className="rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
              {feedback}
            </div>
          ) : null}

          {nodes.length > 0 ? (
            <>
              <Input
                label="Workflow title"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
              />

              {missingPermissions.length > 0 ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-status-warning/40 bg-status-warning/10 p-3.5 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Missing integration permissions</p>
                    <p className="mt-0.5">
                      Connect{' '}
                      <span className="font-mono">
                        {missingPermissions.join(', ')}
                      </span>{' '}
                      in{' '}
                      <Link to={ROUTES.INTEGRATIONS} className="underline">
                        Integrations Centre
                      </Link>{' '}
                      before activating live execution.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-status-success/40 bg-status-success/10 p-3 text-xs text-emerald-200">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>All required integrations are connected.</span>
                </div>
              )}

              <div className="space-y-2">
                {nodes.map((node, index) => (
                  <div key={node.id} className="space-y-2">
                    <div className="rounded-xl border border-line bg-canvas p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs uppercase tracking-wider text-accent">
                          Step {index + 1} · {node.kind.replace('_', ' ')}
                        </span>
                        {node.integrationSlug ? (
                          <Badge variant="neutral">{node.integrationSlug}</Badge>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <Input
                            label="Node label"
                            value={node.title}
                            onChange={(e) => handleUpdateNodeDetail(node.id, 'title', e.target.value)}
                          />
                        </div>
                        <Select
                          label="Node type"
                          value={node.kind}
                          options={[
                            { value: 'trigger', label: 'Trigger' },
                            { value: 'condition', label: 'Condition' },
                            { value: 'ai_step', label: 'AI Step' },
                            { value: 'action', label: 'Action' },
                            { value: 'approval', label: 'Approval Gate' },
                          ]}
                          onChange={(e) => handleUpdateNodeDetail(node.id, 'kind', e.target.value)}
                        />
                      </div>
                      <Input
                        label="Execution detail"
                        value={node.detail}
                        onChange={(e) => handleUpdateNodeDetail(node.id, 'detail', e.target.value)}
                      />
                    </div>
                    {index < nodes.length - 1 ? (
                      <div className="flex justify-center text-ink-muted" aria-hidden="true">
                        <ArrowDown className="h-4 w-4" />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-line pt-4">
                <label className="flex items-start gap-2.5 text-xs text-ink-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={explicitApprovalChecked}
                    onChange={(e) => setExplicitApprovalChecked(e.target.checked)}
                    className="mt-0.5 accent-accent"
                  />
                  <span>
                    I have reviewed every step, required integration permission, and approval gate, and explicitly approve this workflow for execution.
                  </span>
                </label>

                <div className="flex flex-wrap justify-end gap-2.5">
                  <Button
                    variant="outline"
                    onClick={() => handleSaveWorkflow(false)}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Save as Draft
                  </Button>
                  <Button
                    variant="primary"
                    disabled={!explicitApprovalChecked || missingPermissions.length > 0}
                    onClick={() => handleSaveWorkflow(true)}
                    leftIcon={<Play className="h-4 w-4" />}
                  >
                    Approve &amp; Activate
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-canvas p-10 text-center text-xs text-ink-muted">
              Enter a workflow description on the left and click &ldquo;Generate Visual Workflow&rdquo; to build an approval-gated automation graph.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
