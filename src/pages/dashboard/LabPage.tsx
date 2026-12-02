import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowBigUp, FlaskConical, Paperclip, Plus, ShieldAlert } from 'lucide-react';
import { PageHeader } from '@/src/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Textarea,
} from '@/src/components/ui';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { workspaceDataService } from '@/src/services/workspaceData.service';
import type {
  FeatureRequestItem,
  FeatureRequestStatus,
  FeatureRequestType,
} from '@/src/types/platform';

const REQUEST_TYPE_OPTIONS: { value: FeatureRequestType; label: string }[] = [
  { value: 'ai_capability', label: 'New AI Capability' },
  { value: 'integration', label: 'Suggest Integration' },
  { value: 'automation', label: 'Request Automation Template' },
  { value: 'problem_report', label: 'Describe Problem / Improvement' },
];

const STATUS_BADGE_MAP: Record<
  FeatureRequestStatus,
  { label: string; variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  received: { label: 'Received', variant: 'neutral' },
  under_review: { label: 'Under Review', variant: 'info' },
  planned: { label: 'Planned', variant: 'info' },
  in_development: { label: 'In Development', variant: 'warning' },
  testing: { label: 'Testing', variant: 'warning' },
  released: { label: 'Released', variant: 'success' },
  declined: { label: 'Declined', variant: 'danger' },
};

export function LabPage() {
  useDocumentTitle('AUTOPILOT LAB');
  const { user } = useAuth();

  const [requests, setRequests] = useState<FeatureRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | FeatureRequestStatus>('all');
  const [migrationRequired, setMigrationRequired] = useState(false);

  const [requestType, setRequestType] = useState<FeatureRequestType>('ai_capability');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [attachmentMeta, setAttachmentMeta] = useState<{ name: string; size: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    const res = await workspaceDataService.listFeatureRequests(user?.id ?? null);
    setRequests(res.requests);
    setMigrationRequired(res.migrationRequired);
  }, [user?.id]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return requests;
    return requests.filter((r) => r.status === statusFilter);
  }, [requests, statusFilter]);

  const handleSubmit = async () => {
    if (!user?.id) {
      setFeedback('Sign in to submit feature requests and vote on roadmap priorities.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setFeedback('Provide both a request title and detailed description.');
      return;
    }

    setIsSubmitting(true);
    const res = await workspaceDataService.createFeatureRequest(user.id, {
      requestType,
      title,
      description,
      attachmentName: attachmentMeta?.name ?? null,
      attachmentSizeBytes: attachmentMeta?.size ?? null,
      isPublic,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setFeedback(res.error ?? 'Failed to submit request.');
      return;
    }

    setTitle('');
    setDescription('');
    setAttachmentMeta(null);
    setFeedback('Request logged under Received. Product engineering reviews submissions regularly.');
    await loadRequests();
  };

  const handleVote = async (item: FeatureRequestItem) => {
    if (!user?.id) {
      setFeedback('Sign in to vote on public feature requests.');
      return;
    }
    await workspaceDataService.toggleFeatureVote(user.id, item);
    await loadRequests();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AUTOPILOT LAB"
        description="Suggest new AI capabilities, integrations, and automations, attach supporting context, and track real review statuses."
      />

      {migrationRequired ? (
        <div className="flex items-start gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Run <code className="font-mono">20261201_platform_core_and_integrations.sql</code> in Supabase to persist feature requests and community votes.
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Submit Request Form */}
        <Card padding="lg" className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <FlaskConical className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">Submit a Proposal</h2>
          </div>

          <Select
            label="Submission category"
            options={REQUEST_TYPE_OPTIONS}
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as FeatureRequestType)}
          />

          <Input
            label="Title"
            placeholder="e.g. Two-way Linear issue sync for Developer AI"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <Textarea
            label="Details & workflow impact"
            rows={4}
            placeholder="Explain the problem, desired outcome, and which tools or assistants are involved."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink">
              Supporting file (optional screenshot or specification)
            </label>
            <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary cursor-pointer hover:border-line-strong">
              <span className="flex items-center gap-2 truncate">
                <Paperclip className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>{attachmentMeta ? attachmentMeta.name : 'Select supporting file...'}</span>
              </span>
              <input
                type="file"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setAttachmentMeta(file ? { name: file.name, size: file.size } : null);
                }}
              />
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="accent-accent"
            />
            <span>Allow other workspace users to view and upvote this public request</span>
          </label>

          {feedback ? (
            <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
              {feedback}
            </p>
          ) : null}

          <div className="space-y-2 border-t border-line pt-3">
            <Button
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
              onClick={handleSubmit}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Submit Request
            </Button>
            <p className="text-[11px] leading-relaxed text-ink-muted">
              Every submission is logged for review; roadmap prioritisation depends on technical feasibility, security, and demand—not every proposal is guaranteed for development.
            </p>
          </div>
        </Card>

        {/* Public Tracker & Voting */}
        <Card padding="lg" className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Feature &amp; Improvement Tracker</h2>
              <p className="text-xs text-ink-secondary">
                Vote on public proposals and monitor triage status.
              </p>
            </div>
            <div className="w-44">
              <Select
                options={[
                  { value: 'all', label: 'All statuses' },
                  ...Object.entries(STATUS_BADGE_MAP).map(([value, cfg]) => ({
                    value,
                    label: cfg.label,
                  })),
                ]}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | FeatureRequestStatus)}
              />
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="h-5 w-5" />}
              title="No feature requests found"
              description="Submit the first feature idea, integration suggestion, or automation improvement on the left."
            />
          ) : (
            <div className="divide-y divide-line">
              {filteredRequests.map((item) => {
                const statusMeta = STATUS_BADGE_MAP[item.status];
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <span className="text-xs capitalize text-ink-muted">
                          {item.requestType.replace('_', ' ')}
                        </span>
                        {item.attachmentName ? (
                          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                            <Paperclip className="h-3 w-3" />
                            {item.attachmentName}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleVote(item)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                        item.hasVoted
                          ? 'border-accent bg-accent/15 text-ink'
                          : 'border-line bg-canvas text-ink-secondary hover:border-line-strong hover:text-ink'
                      }`}
                    >
                      <ArrowBigUp className="h-4 w-4 text-accent" aria-hidden="true" />
                      <span>{item.votesCount}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
