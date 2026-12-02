import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import { onboardingService } from '@/src/services/onboarding.service';
import type { OnboardingProfile } from '@/src/types/platform';

interface WorkspaceTask {
  id: string;
  title: string;
  client: string;
  assignee: string;
  due: string;
  completed: boolean;
}

interface ApprovalItem {
  id: string;
  assistant: string;
  title: string;
  detail: string;
  channel: string;
  status: 'pending' | 'approved' | 'held';
}

interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  time: string;
}

const INITIAL_TASKS: WorkspaceTask[] = [
  {
    id: 'task-1',
    title: 'Review Q3 retainer proposal draft for Atelier North',
    client: 'Atelier North',
    assignee: 'Document Assistant',
    due: 'Today · 16:00',
    completed: false,
  },
  {
    id: 'task-2',
    title: 'Confirm Thursday kickoff call with Vektor Labs',
    client: 'Vektor Labs',
    assignee: 'Email Assistant',
    due: 'Tomorrow · 10:00',
    completed: false,
  },
  {
    id: 'task-3',
    title: 'Organise onboarding brief assets in shared folder',
    client: 'Northstar Studio',
    assignee: 'Project Manager AI',
    due: 'Thu · 14:00',
    completed: true,
  },
  {
    id: 'task-4',
    title: 'Approve LinkedIn case-study post sequence',
    client: 'Internal Brand',
    assignee: 'Social Media AI',
    due: 'Fri · 09:30',
    completed: false,
  },
];

const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'app-1',
    assistant: 'Email Assistant',
    title: 'Send revised Q3 scope reply to Elena Rostova',
    detail: 'Includes updated milestone schedule and pricing summary.',
    channel: 'Gmail',
    status: 'pending',
  },
  {
    id: 'app-2',
    assistant: 'Social Media AI',
    title: 'Schedule Tuesday LinkedIn product walkthrough post',
    detail: 'Formatted with 3 key takeaways and call-to-action link.',
    channel: 'LinkedIn',
    status: 'pending',
  },
  {
    id: 'app-3',
    assistant: 'Client Management AI',
    title: 'Send onboarding checklist to Northstar Studio',
    detail: 'Requests brand assets and calendar availability.',
    channel: 'Email',
    status: 'pending',
  },
];

const WORKFORCE_STATUS = [
  {
    name: 'Email Assistant',
    state: 'Active',
    focus: 'Prepared 2 client reply drafts for review',
  },
  {
    name: 'Client Management AI',
    state: 'Active',
    focus: 'Tracking 4 active client onboarding threads',
  },
  {
    name: 'Project Manager AI',
    state: 'Active',
    focus: 'Monitoring 3 upcoming deliverable deadlines',
  },
  {
    name: 'Social Media AI',
    state: 'Drafting',
    focus: '1 scheduled post awaiting your sign-off',
  },
];

const INBOX_SUMMARY = [
  {
    sender: 'Elena Rostova',
    company: 'Atelier North',
    channel: 'Gmail',
    subject: 'Re: Q3 Retainer Scope & Timeline',
    time: '12m ago',
    state: 'Draft ready',
  },
  {
    sender: 'Marcus Chen',
    company: 'Vektor Labs',
    channel: 'WhatsApp Business',
    subject: 'Thursday sprint kickoff confirmation',
    time: '41m ago',
    state: 'Needs reply',
  },
  {
    sender: 'Priya Nair',
    company: 'Northstar Studio',
    channel: 'Gmail',
    subject: 'Updated brand guidelines uploaded',
    time: '2h ago',
    state: 'Organised',
  },
];

const ACTIVE_AUTOMATIONS = [
  {
    name: 'Client Enquiry Intake & Draft',
    trigger: 'On new inbound client email',
    cadence: 'Approval required',
    runs: '28 runs',
  },
  {
    name: 'Drive Brief File Filing',
    trigger: 'New file in Client Assets',
    cadence: 'Automatic',
    runs: '19 runs',
  },
  {
    name: 'Weekly Deadline Digest',
    trigger: 'Every Monday · 08:30',
    cadence: 'Summary only',
    runs: '6 runs',
  },
];

const UPCOMING_DEADLINES = [
  {
    deliverable: 'Q3 Retainer Proposal Sign-Off',
    client: 'Atelier North',
    dueDate: 'Dec 02',
    owner: 'You · Document Assistant',
  },
  {
    deliverable: 'Automation Sprint Kickoff Deck',
    client: 'Vektor Labs',
    dueDate: 'Dec 04',
    owner: 'Project Manager AI',
  },
  {
    deliverable: 'Brand Assets Folder Audit',
    client: 'Northstar Studio',
    dueDate: 'Dec 06',
    owner: 'Client Management AI',
  },
];

const DASHBOARD_INSIGHTS = [
  {
    id: 'insight-reply',
    category: 'Client Communication',
    title: 'Speed up afternoon client follow-ups',
    recommendation:
      'Enable draft preparation for Atelier North and Vektor Labs threads so replies are ready when you wrap calls.',
    to: ROUTES.INBOX,
  },
  {
    id: 'insight-deadline',
    category: 'Project Delivery',
    title: 'Link incoming Drive briefs to project tasks',
    recommendation:
      'Automatically flag Project Manager AI whenever new client files arrive so milestone checklists update promptly.',
    to: ROUTES.AUTOMATIONS,
  },
];

const INITIAL_ACTIVITY: ActivityEntry[] = [
  {
    id: 'act-1',
    actor: 'Email Assistant',
    action: 'Prepared reply draft for Elena Rostova (Atelier North)',
    time: '12m ago',
  },
  {
    id: 'act-2',
    actor: 'Project Manager AI',
    action: 'Updated Q3 Retainer Proposal milestone due Dec 02',
    time: '38m ago',
  },
  {
    id: 'act-3',
    actor: 'Client Management AI',
    action: 'Filed Northstar Studio brand guidelines in workspace Files',
    time: '2h ago',
  },
  {
    id: 'act-4',
    actor: 'Social Media AI',
    action: 'Queued Tuesday LinkedIn post for approval',
    time: '3h ago',
  },
];

type TaskFilter = 'all' | 'open' | 'completed';

export function DashboardOverviewPage() {
  useDocumentTitle('Overview');
  const { user } = useAuth();

  const [tasks, setTasks] = useState<WorkspaceTask[]>(INITIAL_TASKS);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [activities, setActivities] = useState<ActivityEntry[]>(INITIAL_ACTIVITY);
  const [onboardingProfile, setOnboardingProfile] = useState<OnboardingProfile | null>(null);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setOnboardingProfile(null);
      return;
    }
    onboardingService.loadProfile(user.id).then((res) => {
      if (active) setOnboardingProfile(res.profile);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const displayName = useMemo(() => {
    if (user?.fullName) return user.fullName;
    if (user?.email) return user.email.split('@')[0];
    return null;
  }, [user]);

  const pendingApprovals = approvals.filter((item) => item.status === 'pending');
  const openTasksCount = tasks.filter((task) => !task.completed).length;

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'open') return tasks.filter((task) => !task.completed);
    if (taskFilter === 'completed') return tasks.filter((task) => task.completed);
    return tasks;
  }, [tasks, taskFilter]);

  const toggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task))
    );
  };

  const handleApprovalDecision = (
    item: ApprovalItem,
    decision: 'approved' | 'held'
  ) => {
    setApprovals((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, status: decision } : entry
      )
    );
    setActivities((prev) => [
      {
        id: `act-${Date.now()}-${item.id}`,
        actor: 'You',
        action: `${decision === 'approved' ? 'Approved' : 'Held'} "${item.title}"`,
        time: 'Just now',
      },
      ...prev.slice(0, 5),
    ]);
  };

  return (
    <div className="space-y-6">
      {/* 1. Personalised Welcome Message */}
      <PageHeader
        title={displayName ? `Welcome back, ${displayName}` : 'Welcome to your workspace'}
        description="Review pending assistant approvals, track upcoming deadlines, and stay on top of client conversations."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to={ROUTES.INTEGRATIONS}>
              <Button variant="outline" size="sm">
                Connect Tools
              </Button>
            </Link>
            <Link to={ROUTES.WORKFORCE}>
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Manage AI Workforce
              </Button>
            </Link>
          </div>
        }
      />

      {/* Personalised Onboarding Recommendations */}
      {onboardingProfile && !onboardingProfile.skipped ? (
        <Card padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-ink">
                Tailored for your {onboardingProfile.roleCategory.replace('_', ' ')} workflow
              </p>
              <p className="text-ink-secondary">
                Suggested agents:{' '}
                <span className="text-ink">
                  {onboardingProfile.recommendedAgents.map((a) => a.replace(/-/g, ' ')).join(', ')}
                </span>{' '}
                · Recommended connections:{' '}
                <span className="text-ink">
                  {onboardingProfile.recommendedIntegrations.map((i) => i.replace(/_/g, ' ')).join(', ')}
                </span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link to={ROUTES.MARKETPLACE}>
              <Button variant="outline" size="sm">
                Browse Marketplace
              </Button>
            </Link>
            <Link to={ROUTES.ONBOARDING}>
              <Button variant="ghost" size="sm">
                Edit Setup
              </Button>
            </Link>
          </div>
        </Card>
      ) : null}

      {/* Key Operational Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card padding="md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-secondary">AI Workforce</p>
            <Bot className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">4 / 8</p>
          <p className="mt-1 text-xs text-ink-muted">Assistants ready in workspace</p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-secondary">Unified Inbox</p>
            <Inbox className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">3</p>
          <p className="mt-1 text-xs text-ink-muted">Client threads needing attention</p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-secondary">Pending Approvals</p>
            <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            {pendingApprovals.length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Drafts waiting for your sign-off</p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-secondary">Open Tasks</p>
            <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
            {openTasksCount}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Deliverables due this week</p>
        </Card>
      </div>

      {/* Primary Row: Pending Approvals + AI Workforce Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pending Approvals */}
        <Card padding="md" className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Pending Approvals</h2>
              <p className="text-xs text-ink-secondary">
                Review assistant drafts before anything is sent or published.
              </p>
            </div>
            <Badge variant={pendingApprovals.length > 0 ? 'info' : 'success'}>
              {pendingApprovals.length} pending
            </Badge>
          </div>

          <div className="divide-y divide-line">
            {approvals.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="font-medium text-accent-soft">{item.assistant}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.channel}</span>
                  </div>
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="text-xs text-ink-secondary">{item.detail}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.status === 'pending' ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleApprovalDecision(item, 'held')}
                        leftIcon={<X className="h-3.5 w-3.5" />}
                      >
                        Hold
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprovalDecision(item, 'approved')}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        Approve
                      </Button>
                    </>
                  ) : (
                    <Badge variant={item.status === 'approved' ? 'success' : 'neutral'}>
                      {item.status === 'approved' ? 'Approved' : 'Held'}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* AI Workforce Status */}
        <Card padding="md" className="lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">AI Workforce Status</h2>
              <p className="text-xs text-ink-secondary">Specialised roles assigned to you.</p>
            </div>
            <Link
              to={ROUTES.WORKFORCE}
              className="text-xs font-medium text-accent-soft hover:text-accent hover:underline whitespace-nowrap shrink-0"
            >
              Configure
            </Link>
          </div>

          <div className="divide-y divide-line">
            {WORKFORCE_STATUS.map((assistant) => (
              <div key={assistant.name} className="flex items-start justify-between gap-3 py-3.5">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium text-ink">{assistant.name}</p>
                  <p className="text-xs text-ink-secondary">{assistant.focus}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-emerald-300">
                  {assistant.state}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Middle Row: Tasks and Activities + Unified Inbox Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Tasks and Activities (Responsive Adaptive List — zero horizontal scroll) */}
        <Card padding="md" className="lg:col-span-7">
          <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Tasks &amp; Activities</h2>
              <p className="text-xs text-ink-secondary">
                Day-to-day priorities coordinated across your clients and assistants.
              </p>
            </div>

            <div className="flex items-center gap-1 self-start rounded-lg border border-line bg-canvas p-1 sm:self-auto">
              {(['all', 'open', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTaskFilter(tab)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0',
                    taskFilter === tab
                      ? 'bg-brand-gradient text-ink shadow-accent-sm'
                      : 'text-ink-secondary hover:text-ink'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-line">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-2 py-3.5 md:grid md:grid-cols-12 md:items-center md:gap-4"
              >
                <div className="flex min-w-0 items-start gap-3 md:col-span-7">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    aria-label={`Mark "${task.title}" as ${task.completed ? 'open' : 'completed'}`}
                    onClick={() => toggleTask(task.id)}
                    className={cn(
                      'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer',
                      task.completed
                        ? 'border-status-success bg-status-success/20 text-emerald-300'
                        : 'border-line-strong bg-canvas hover:border-accent'
                    )}
                  >
                    {task.completed ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-sm font-medium',
                        task.completed ? 'text-ink-muted line-through' : 'text-ink'
                      )}
                    >
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {task.client} · {task.assignee}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pl-7 text-xs md:col-span-5 md:justify-end md:gap-4 md:pl-0">
                  <span className="font-mono tabular-nums text-ink-secondary">{task.due}</span>
                  <span
                    className={cn(
                      'font-medium',
                      task.completed ? 'text-emerald-300' : 'text-accent-soft'
                    )}
                  >
                    {task.completed ? 'Done' : 'Active'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 border-t border-line pt-3">
            <Link
              to={ROUTES.PROJECTS}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-soft hover:text-accent hover:underline"
            >
              <span>Open Projects &amp; Tasks</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>

        {/* Unified Inbox Summary */}
        <Card padding="md" className="lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Unified Inbox Summary</h2>
              <p className="text-xs text-ink-secondary">Recent client conversations.</p>
            </div>
            <Link
              to={ROUTES.INBOX}
              className="text-xs font-medium text-accent-soft hover:text-accent hover:underline whitespace-nowrap shrink-0"
            >
              View Inbox
            </Link>
          </div>

          <div className="divide-y divide-line">
            {INBOX_SUMMARY.map((thread) => (
              <div key={thread.subject} className="space-y-1 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">
                    {thread.sender}
                  </span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-ink-muted">
                    {thread.time}
                  </span>
                </div>
                <p className="truncate text-xs text-ink-secondary">{thread.subject}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span>{thread.company}</span>
                  <span aria-hidden="true">·</span>
                  <span>{thread.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-accent-soft">{thread.state}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Third Row: Active Automations + Upcoming Deadlines */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Active Automations */}
        <Card padding="md" className="lg:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2">
              <Workflow className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">Active Automations</h2>
            </div>
            <Link
              to={ROUTES.AUTOMATIONS}
              className="text-xs font-medium text-accent-soft hover:text-accent hover:underline whitespace-nowrap shrink-0"
            >
              Manage
            </Link>
          </div>

          <div className="divide-y divide-line">
            {ACTIVE_AUTOMATIONS.map((rule) => (
              <div
                key={rule.name}
                className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{rule.name}</p>
                  <p className="text-xs text-ink-secondary">
                    {rule.trigger} · {rule.cadence}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums text-ink-muted">
                  {rule.runs}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Upcoming Deadlines */}
        <Card padding="md" className="lg:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">Upcoming Deadlines</h2>
            </div>
            <Link
              to={ROUTES.PROJECTS}
              className="text-xs font-medium text-accent-soft hover:text-accent hover:underline whitespace-nowrap shrink-0"
            >
              All Deadlines
            </Link>
          </div>

          <div className="divide-y divide-line">
            {UPCOMING_DEADLINES.map((deadline) => (
              <div
                key={deadline.deliverable}
                className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{deadline.deliverable}</p>
                  <p className="text-xs text-ink-secondary">
                    {deadline.client} · {deadline.owner}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-accent-soft">
                  Due {deadline.dueDate}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Row: AUTOPILOT INSIGHTS Recommendations + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* AUTOPILOT INSIGHTS */}
        <Card padding="md" className="lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">AUTOPILOT INSIGHTS</h2>
            </div>
            <Link
              to={ROUTES.INSIGHTS}
              className="text-xs font-medium text-accent-soft hover:text-accent hover:underline whitespace-nowrap shrink-0"
            >
              All Insights
            </Link>
          </div>

          <div className="divide-y divide-line">
            {DASHBOARD_INSIGHTS.map((insight) => (
              <div key={insight.id} className="space-y-2 py-4">
                <p className="text-xs font-medium text-accent">{insight.category}</p>
                <p className="text-sm font-semibold text-ink">{insight.title}</p>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {insight.recommendation}
                </p>
                <Link
                  to={insight.to}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-accent-soft hover:underline"
                >
                  <span>Review suggestion</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Activity */}
        <Card padding="md" className="lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">Recent Activity</h2>
            </div>
            <CheckCircle2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </div>

          <div className="divide-y divide-line">
            {activities.map((entry) => (
              <div key={entry.id} className="space-y-0.5 py-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink">{entry.actor}</span>
                  <span className="font-mono tabular-nums text-ink-muted">{entry.time}</span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">{entry.action}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
