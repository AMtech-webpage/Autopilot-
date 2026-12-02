import {
  Bot,
  CheckCircle2,
  Clock,
  Inbox,
  MessageSquare,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { BRAND } from '@/src/constants/brand';

const WORKFORCE_ACTIVITY = [
  {
    agent: 'Inbox Coordinator',
    task: 'Drafted follow-up for Northstar Studio retainer inquiry',
    time: '2m ago',
  },
  {
    agent: 'Project Strategist',
    task: 'Updated Q3 Launch Deliverables checklist & milestones',
    time: '11m ago',
  },
  {
    agent: 'Social Planner',
    task: 'Prepared 4 LinkedIn carousel briefs for Tuesday queue',
    time: '24m ago',
  },
];

const CLIENT_CONVERSATIONS = [
  {
    client: 'Elena Rostova',
    company: 'Atelier North',
    preview: 'Updated timeline confirmed — ready to review contract terms.',
    channel: 'Email',
    status: 'Draft ready',
  },
  {
    client: 'Marcus Chen',
    company: 'Vektor Labs',
    preview: 'Can we move the automation sprint kickoff to Thursday morning?',
    channel: 'Slack',
    status: 'Needs review',
  },
];

const ACTIVE_AUTOMATIONS = [
  {
    name: 'Client Inquiry Intake & Routing',
    runs: '142 runs',
    cadence: 'Triggered on new email',
  },
  {
    name: 'Weekly Project Digest & Risks',
    runs: '38 runs',
    cadence: 'Every Monday · 08:30',
  },
];

export function AuthWorkspaceShowcase() {
  const shouldReduceMotion = useReducedMotion();

  const motionProps = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <motion.div
      {...motionProps}
      className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-preview"
    >
      <div className="ambient-hero-red pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative space-y-5">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Workspace Preview
            </p>
            <h2 className="text-lg font-semibold tracking-tight text-ink">
              {BRAND.name} Command Center
            </h2>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink-secondary">
            <Bot className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span className="tabular-nums font-medium text-ink">4 assistants active</span>
          </div>
        </div>

        {/* Floating Cards Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* AI Workforce Activity */}
          <div className="rounded-xl border border-line bg-card p-4 shadow-subtle">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Bot className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>AI Workforce Activity</span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-ink-muted">Today</span>
            </div>

            <div className="mt-3.5 space-y-3">
              {WORKFORCE_ACTIVITY.map((item) => (
                <div
                  key={item.agent}
                  className="rounded-lg border border-line/80 bg-canvas p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{item.agent}</span>
                    <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                      {item.time}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary leading-snug">{item.task}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column Stack: Recent Client Conversations + Active Automations */}
          <div className="space-y-4">
            {/* Recent Client Conversations */}
            <div className="rounded-xl border border-line bg-card p-4 shadow-subtle">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <Inbox className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Client Conversations</span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-ink-secondary">
                  2 open
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {CLIENT_CONVERSATIONS.map((thread) => (
                  <div
                    key={thread.client}
                    className="rounded-lg border border-line/80 bg-canvas p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink truncate">
                        {thread.client}
                      </span>
                      <span className="text-[11px] text-accent-soft shrink-0">
                        {thread.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{thread.company} · {thread.channel}</p>
                    <p className="mt-1 text-xs text-ink-secondary line-clamp-2 leading-snug">
                      {thread.preview}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Automations */}
            <div className="rounded-xl border border-line bg-card p-4 shadow-subtle">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <Workflow className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Active Automations</span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-emerald-300">
                  Running
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {ACTIVE_AUTOMATIONS.map((rule) => (
                  <div
                    key={rule.name}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line/80 bg-canvas px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">{rule.name}</p>
                      <p className="text-[11px] text-ink-muted">{rule.cadence}</p>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-ink-secondary shrink-0">
                      {rule.runs}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Pending Approvals Floating Bar */}
        <div className="glass-surface rounded-xl border border-accent/35 p-4 shadow-subtle">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-ink">Pending Approval</span>
                  <span className="text-[11px] text-ink-muted">· Proposal Follow-Up</span>
                </div>
                <p className="text-xs text-ink-secondary leading-snug">
                  Send revised Q3 scope & pricing summary to Elena Rostova before 17:00.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                <MessageSquare className="h-3 w-3" aria-hidden="true" />
                Edit draft
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-gradient px-2.5 py-1 text-[11px] font-semibold text-ink shadow-accent-sm">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Approve
              </span>
            </div>
          </div>
        </div>

        {/* Footer Caption */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
            Human-in-the-loop approvals keep every client action under your control.
          </span>
          <span className="font-mono">Sample preview</span>
        </div>
      </div>
    </motion.div>
  );
}
