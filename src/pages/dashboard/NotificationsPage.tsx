import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, EmptyState, Select } from '@/src/components/ui';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { workspaceDataService } from '@/src/services/workspaceData.service';
import type {
  NotificationCategory,
  NotificationPreferenceSettings,
  WorkspaceNotification,
} from '@/src/types/platform';

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  new_message: 'New Messages',
  automation_failure: 'Automation Failures',
  pending_approval: 'Pending Approvals',
  upcoming_deadline: 'Upcoming Deadlines',
  integration_disconnected: 'Integration Disconnections',
  ai_credit_warning: 'AI Credit Warnings',
  billing: 'Billing Notifications',
  recommendation: 'Recommendation Alerts',
};

const PREF_KEYS: { key: keyof Omit<NotificationPreferenceSettings, 'emailDigestFrequency'>; label: string }[] = [
  { key: 'newMessage', label: 'New client messages' },
  { key: 'automationFailure', label: 'Automation failures & paused runs' },
  { key: 'pendingApproval', label: 'Pending assistant approvals' },
  { key: 'upcomingDeadline', label: 'Upcoming project deadlines' },
  { key: 'integrationDisconnected', label: 'Integration token expirations or disconnects' },
  { key: 'aiCreditWarning', label: 'AI credit & budget threshold warnings' },
  { key: 'billing', label: 'Billing & subscription updates' },
  { key: 'recommendation', label: 'AUTOPILOT INSIGHTS recommendations' },
];

export function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { user } = useAuth();

  const [notifications, setNotifications] = useState<WorkspaceNotification[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreferenceSettings>({
    newMessage: true,
    automationFailure: true,
    pendingApproval: true,
    upcomingDeadline: true,
    integrationDisconnected: true,
    aiCreditWarning: true,
    billing: true,
    recommendation: true,
    emailDigestFrequency: 'daily',
  });
  const [filter, setFilter] = useState<'all' | 'unread' | NotificationCategory>('all');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await workspaceDataService.listNotifications(user?.id ?? null);
    setNotifications(res.notifications);
    setPrefs(res.preferences);
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (filter === 'unread') return !item.isRead;
      if (filter !== 'all' && item.category !== filter) return false;
      return true;
    });
  }, [notifications, filter]);

  const handleMarkRead = async (id: string) => {
    if (!user?.id) return;
    await workspaceDataService.markNotificationRead(user.id, id);
    await loadData();
  };

  const handleMarkAllRead = async () => {
    if (!user?.id) return;
    await workspaceDataService.markAllNotificationsRead(user.id);
    await loadData();
  };

  const handleSavePrefs = async () => {
    if (!user?.id) {
      setFeedback('Sign in to persist notification preferences.');
      return;
    }
    setSavingPrefs(true);
    const res = await workspaceDataService.saveNotificationPreferences(user.id, prefs);
    setSavingPrefs(false);
    setFeedback(res.ok ? 'Notification preferences saved.' : res.error ?? 'Failed to save.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications Centre"
        description="Monitor pending approvals, deadlines, integration disconnections, AI credit warnings, and billing events."
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CheckCheck className="h-4 w-4" />}
            onClick={handleMarkAllRead}
          >
            Mark All Read
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Notifications Feed */}
        <Card padding="lg" className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <h2 className="text-base font-semibold text-ink">Workspace Alerts</h2>
            <div className="w-52">
              <Select
                options={[
                  { value: 'all', label: 'All notifications' },
                  { value: 'unread', label: 'Unread only' },
                  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
                ]}
                value={filter}
                onChange={(e) =>
                  setFilter(e.target.value as 'all' | 'unread' | NotificationCategory)
                }
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No workspace notifications"
              description="Operational alerts—such as pending approvals, integration disconnects, or AI spending warnings—will appear here when triggered."
            />
          ) : (
            <div className="divide-y divide-line">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.isRead ? 'neutral' : 'info'}>
                        {CATEGORY_LABELS[item.category]}
                      </Badge>
                      <span className="font-mono text-xs tabular-nums text-ink-muted">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-ink-secondary">{item.body}</p>
                    {item.actionRoute ? (
                      <Link
                        to={item.actionRoute}
                        className="inline-block text-xs font-medium text-accent-soft hover:underline"
                      >
                        Open module
                      </Link>
                    ) : null}
                  </div>
                  {!item.isRead ? (
                    <Button variant="ghost" size="sm" onClick={() => handleMarkRead(item.id)}>
                      Mark Read
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Preferences */}
        <Card padding="lg" className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Sliders className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">Notification Preferences</h2>
          </div>

          <div className="space-y-3">
            {PREF_KEYS.map((pref) => (
              <label
                key={pref.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary cursor-pointer"
              >
                <span>{pref.label}</span>
                <input
                  type="checkbox"
                  checked={prefs[pref.key]}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, [pref.key]: e.target.checked }))
                  }
                  className="accent-accent"
                />
              </label>
            ))}
          </div>

          <Select
            label="Email digest cadence"
            options={[
              { value: 'realtime', label: 'Real-time alerts' },
              { value: 'daily', label: 'Daily morning summary' },
              { value: 'weekly', label: 'Weekly digest' },
              { value: 'off', label: 'In-app only (off)' },
            ]}
            value={prefs.emailDigestFrequency}
            onChange={(e) =>
              setPrefs((p) => ({
                ...p,
                emailDigestFrequency: e.target.value as NotificationPreferenceSettings['emailDigestFrequency'],
              }))
            }
          />

          {feedback ? (
            <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
              {feedback}
            </p>
          ) : null}

          <Button variant="primary" className="w-full" isLoading={savingPrefs} onClick={handleSavePrefs}>
            Save Alert Preferences
          </Button>
        </Card>
      </div>
    </div>
  );
}
