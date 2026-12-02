import { useState } from 'react';
import {
  Activity,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Lightbulb,
  Workflow,
  X,
} from 'lucide-react';
import { cn } from '@/src/lib/cn';

type PreviewTab = 'operations' | 'approvals' | 'insights';

interface ApprovalItem {
  id: string;
  title: string;
  assistant: string;
  context: string;
  status: 'pending' | 'approved' | 'deferred';
}

const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'apr-1',
    title: 'Send Q4 retainer renewal proposal to Northstar Studio',
    assistant: 'Client Management AI',
    context: 'Drafted from project notes · 3 attachments ready',
    status: 'pending',
  },
  {
    id: 'apr-2',
    title: 'Publish LinkedIn weekly progress summary',
    assistant: 'Social Media AI',
    context: 'Scheduled 09:30 tomorrow · Ready for review',
    status: 'pending',
  },
];

const ACTIVE_ASSISTANTS = [
  { name: 'Email Assistant', task: 'Sorted 14 client messages into priority folders', state: 'Active' },
  { name: 'Project Manager AI', task: 'Updated 6 task deadlines across 2 client projects', state: 'Active' },
  { name: 'Finance Assistant', task: 'Matched 9 invoices with incoming payment records', state: 'Review' },
];

const CLIENT_MESSAGES = [
  {
    sender: 'Elena Rostova · Meridian Labs',
    snippet: 'Confirmed Tuesday milestone; waiting on the updated proposal.',
    time: '4m ago',
  },
  {
    sender: 'Marcus Reid · Kestrel Retail',
    snippet: 'Requested access to the Q1 campaign folder.',
    time: '18m ago',
  },
];

const ACTIVE_AUTOMATIONS = [
  { name: 'Client Onboarding Flow', runs: '18 runs today', detail: 'Enquiry -> Shared Folder -> Welcome Draft' },
  { name: 'Invoice Reminder Check', runs: '6 queued', detail: 'Payment Check -> Draft Follow-Up -> Approval' },
];

export function HeroDashboardPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('operations');
  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);

  const handleDecision = (id: string, decision: 'approved' | 'deferred') => {
    setApprovals((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: decision } : item))
    );
  };

  const resetApprovals = () => setApprovals(INITIAL_APPROVALS);

  const pendingCount = approvals.filter((item) => item.status === 'pending').length;

  return (
    <div className="rounded-xl border border-line bg-surface shadow-preview overflow-hidden">
      {/* Window Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line glass-surface px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold tracking-tight text-ink">
            AUTOPILOT AI Workspace
          </span>
          <span className="text-xs text-ink-muted" aria-hidden="true">·</span>
          <span className="text-xs text-ink-secondary">Sample Preview</span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-line bg-canvas p-0.5">
          {(
            [
              { id: 'operations', label: 'Overview' },
              { id: 'approvals', label: `Approvals (${pendingCount})` },
              { id: 'insights', label: 'Insights' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                activeTab === tab.id
                  ? 'bg-brand-gradient text-ink border border-accent/50 shadow-accent-sm'
                  : 'text-ink-secondary border border-transparent hover:text-ink'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Preview Body */}
      <div className="p-4 sm:p-5 space-y-4 bg-canvas/70">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-line bg-card p-3">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>AI Assistants</span>
              <Bot className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-ink">
              06 Active
            </p>
          </div>

          <div className="rounded-lg border border-line bg-card p-3">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>Client Messages</span>
              <Inbox className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-ink">
              14 Sorted
            </p>
          </div>

          <div className="rounded-lg border border-line bg-card p-3">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>Automations</span>
              <Workflow className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-ink">
              24 Runs
            </p>
          </div>

          <div className="rounded-lg border border-line bg-card p-3">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>Approvals</span>
              <Clock className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-ink">
              {String(pendingCount).padStart(2, '0')} Waiting
            </p>
          </div>
        </div>

        {activeTab === 'operations' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* AI Workforce Activity */}
            <div className="rounded-lg border border-line bg-card p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-ink">AI Workforce Activity</p>
                <span className="text-[11px] font-medium text-accent">In Progress</span>
              </div>
              <div className="divide-y divide-line">
                {ACTIVE_ASSISTANTS.map((agent) => (
                  <div key={agent.name} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-ink">{agent.name}</p>
                      <span className="text-[11px] font-medium text-accent-soft">
                        {agent.state}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">{agent.task}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Client Messages & Automations */}
            <div className="space-y-4">
              <div className="rounded-lg border border-line bg-card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink">Client Messages</p>
                  <span className="text-[11px] text-ink-secondary">Unified Inbox</span>
                </div>
                <div className="divide-y divide-line">
                  {CLIENT_MESSAGES.map((msg) => (
                    <div key={msg.sender} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-ink truncate">{msg.sender}</span>
                        <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                          {msg.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-secondary line-clamp-1">
                        {msg.snippet}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-line bg-card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink">Active Automations</p>
                  <span className="text-[11px] text-ink-secondary">2 Workflows</span>
                </div>
                <div className="space-y-2">
                  {ACTIVE_AUTOMATIONS.map((auto) => (
                    <div
                      key={auto.name}
                      className="flex items-center justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-ink truncate">{auto.name}</p>
                        <p className="text-[11px] text-ink-muted truncate">{auto.detail}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-accent tabular-nums">
                        {auto.runs}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'approvals' ? (
          <div className="rounded-lg border border-line bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink">Waiting for Your Approval</p>
              <button
                type="button"
                onClick={resetApprovals}
                className="text-xs font-medium text-accent hover:underline cursor-pointer"
              >
                Reset Sample
              </button>
            </div>

            <div className="space-y-2.5">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border border-line bg-canvas p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-ink">{item.title}</p>
                    <p className="text-[11px] text-ink-secondary">
                      {item.assistant} · {item.context}
                    </p>
                  </div>

                  {item.status === 'pending' ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDecision(item.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-md bg-brand-gradient px-2.5 py-1.5 text-xs font-medium text-ink hover:brightness-110 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(item.id, 'deferred')}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Defer</span>
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="capitalize">{item.status}</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {activeTab === 'insights' ? (
          <div className="rounded-lg border border-line bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-accent" aria-hidden="true" />
                <p className="text-xs font-semibold text-ink">AUTOPILOT INSIGHTS</p>
              </div>
              <span className="text-[11px] text-ink-secondary">Weekly Summary</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-canvas p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">Client Response Time</span>
                  <Activity className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary">
                  Three priority client threads waited over four hours on Monday. Morning
                  reply drafts can help you reply sooner.
                </p>
              </div>

              <div className="rounded-lg border border-line bg-canvas p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">Repetitive Setup Tasks</span>
                  <Workflow className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary">
                  You created 11 similar client folders manually this month. Turn this
                  into a one-step workflow.
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
