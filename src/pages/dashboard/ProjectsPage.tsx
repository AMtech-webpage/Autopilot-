import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { GoogleSignInButton } from '@/src/components/integrations/GoogleSignInButton';
import {
  GoogleWorkspaceConfirmModal,
  type PendingGoogleMutation,
} from '@/src/components/integrations/GoogleWorkspaceConfirmModal';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, EmptyState, Input, Modal, Select } from '@/src/components/ui';
import { useGoogleWorkspace } from '@/src/contexts/GoogleWorkspaceContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import {
  GoogleWorkspaceAuthError,
  googleWorkspaceService,
  type GoogleCalendarEventItem,
  type GoogleTaskItem,
  type GoogleTaskListSummary,
} from '@/src/services/googleWorkspace.service';

export function ProjectsPage() {
  useDocumentTitle('Projects, Tasks & Calendar');
  const googleWs = useGoogleWorkspace();

  const [taskLists, setTaskLists] = useState<GoogleTaskListSummary[]>([]);
  const [selectedListId, setSelectedListId] = useState('@default');
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [events, setEvents] = useState<GoogleCalendarEventItem[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskNotes, setTaskNotes] = useState('');
  const [taskDue, setTaskDue] = useState('');

  const [newEventOpen, setNewEventOpen] = useState(false);
  const [eventSummary, setEventSummary] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');

  const [pendingMutation, setPendingMutation] = useState<PendingGoogleMutation | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const loadWorkspaceSchedule = useCallback(async () => {
    const token = await googleWs.getToken();
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [lists, taskItems, calendarEvents] = await Promise.all([
        googleWorkspaceService.listTaskLists(token),
        googleWorkspaceService.listTasks(token, selectedListId),
        googleWorkspaceService.listUpcomingCalendarEvents(token, 15),
      ]);
      setTaskLists(lists);
      setTasks(taskItems);
      setEvents(calendarEvents);
    } catch (err) {
      if (err instanceof GoogleWorkspaceAuthError) {
        googleWs.markTokenExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load Google Tasks & Calendar.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [googleWs, selectedListId]);

  useEffect(() => {
    if (googleWs.isConnected) {
      void loadWorkspaceSchedule();
    }
  }, [googleWs.isConnected, loadWorkspaceSchedule]);

  const executeMutation = async () => {
    if (!pendingMutation) return;
    setIsMutating(true);
    try {
      await pendingMutation.onConfirm();
      setPendingMutation(null);
    } catch (err) {
      if (err instanceof GoogleWorkspaceAuthError) {
        googleWs.markTokenExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Operation failed.');
      }
      setPendingMutation(null);
    } finally {
      setIsMutating(false);
    }
  };

  const handleCreateTask = async () => {
    if (!taskTitle.trim()) return;
    setPendingMutation({
      title: 'Create Google Task',
      description: `Add task "${taskTitle.trim()}" to your Google Tasks list?`,
      details: taskDue ? [`Due: ${taskDue}`] : undefined,
      confirmLabel: 'Create Task',
      onConfirm: async () => {
        const token = await googleWs.getToken();
        if (!token) {
          googleWs.markTokenExpired();
          return;
        }
        await googleWorkspaceService.createTask(
          token,
          selectedListId,
          taskTitle.trim(),
          taskNotes.trim() || undefined,
          taskDue || undefined
        );
        setNewTaskOpen(false);
        setTaskTitle('');
        setTaskNotes('');
        setTaskDue('');
        setFeedback('Task added to Google Tasks.');
        await loadWorkspaceSchedule();
      },
    });
  };

  const handleToggleTask = (task: GoogleTaskItem) => {
    const nextStatus = task.status === 'completed' ? 'needsAction' : 'completed';
    setPendingMutation({
      title: nextStatus === 'completed' ? 'Complete Google Task' : 'Reopen Google Task',
      description: `Mark "${task.title}" as ${nextStatus === 'completed' ? 'completed' : 'active'} in Google Tasks?`,
      confirmLabel: nextStatus === 'completed' ? 'Mark Completed' : 'Reopen Task',
      onConfirm: async () => {
        const token = await googleWs.getToken();
        if (!token) {
          googleWs.markTokenExpired();
          return;
        }
        await googleWorkspaceService.updateTaskStatus(token, selectedListId, task.id, nextStatus);
        setFeedback(`Updated "${task.title}" in Google Tasks.`);
        await loadWorkspaceSchedule();
      },
    });
  };

  const handleDeleteTask = (task: GoogleTaskItem) => {
    setPendingMutation({
      title: 'Delete Google Task',
      description: `Delete task "${task.title}" from Google Tasks?`,
      confirmLabel: 'Delete Task',
      variant: 'danger',
      onConfirm: async () => {
        const token = await googleWs.getToken();
        if (!token) {
          googleWs.markTokenExpired();
          return;
        }
        await googleWorkspaceService.deleteTask(token, selectedListId, task.id);
        setFeedback(`Deleted "${task.title}".`);
        await loadWorkspaceSchedule();
      },
    });
  };

  const handleCreateEvent = () => {
    if (!eventSummary.trim() || !eventStart || !eventEnd) {
      setError('Title, start time, and end time are required for a calendar event.');
      return;
    }
    const startIso = new Date(eventStart).toISOString();
    const endIso = new Date(eventEnd).toISOString();

    setPendingMutation({
      title: 'Create Google Calendar Event',
      description: `Schedule "${eventSummary.trim()}" on your primary Google Calendar?`,
      details: [`Start: ${new Date(startIso).toLocaleString()}`, `End: ${new Date(endIso).toLocaleString()}`],
      confirmLabel: 'Schedule Event',
      onConfirm: async () => {
        const token = await googleWs.getToken();
        if (!token) {
          googleWs.markTokenExpired();
          return;
        }
        await googleWorkspaceService.createCalendarEvent(token, eventSummary.trim(), startIso, endIso);
        setNewEventOpen(false);
        setEventSummary('');
        setEventStart('');
        setEventEnd('');
        setFeedback('Calendar event created on Google Calendar.');
        await loadWorkspaceSchedule();
      },
    });
  };

  const handleDeleteEvent = (ev: GoogleCalendarEventItem) => {
    setPendingMutation({
      title: 'Delete Calendar Event',
      description: `Remove "${ev.summary}" from your primary Google Calendar?`,
      confirmLabel: 'Delete Event',
      variant: 'danger',
      onConfirm: async () => {
        const token = await googleWs.getToken();
        if (!token) {
          googleWs.markTokenExpired();
          return;
        }
        await googleWorkspaceService.deleteCalendarEvent(token, ev.id);
        setFeedback(`Removed "${ev.summary}" from Google Calendar.`);
        await loadWorkspaceSchedule();
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects, Tasks & Calendar"
        description="Manage live Google Tasks deliverables and upcoming Google Calendar meetings with confirmation controls."
        action={
          googleWs.isConnected ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                isLoading={isLoading}
                onClick={() => void loadWorkspaceSchedule()}
              >
                Sync
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setNewTaskOpen(true)}
              >
                New Task
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Calendar className="h-3.5 w-3.5" />}
                onClick={() => setNewEventOpen(true)}
              >
                New Event
              </Button>
            </div>
          ) : undefined
        }
      />

      {!googleWs.isConnected ? (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-ink">
                Connect Google Tasks &amp; Google Calendar
              </h2>
              <p className="text-xs text-ink-secondary">
                Sign in with Google to sync your to-do lists, track deadlines, and manage calendar events directly from AUTOPILOT AI.
              </p>
            </div>
            <GoogleSignInButton
              isLoading={googleWs.isConnecting}
              onClick={() => void googleWs.connect()}
            />
          </div>
          {googleWs.error ? <p className="text-xs text-status-danger">{googleWs.error}</p> : null}
        </Card>
      ) : (
        <>
          {feedback ? (
            <div className="rounded-xl border border-line bg-card px-4 py-3 text-xs text-ink-secondary">
              {feedback}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-xl border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Google Tasks Column */}
            <Card padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-accent" />
                  <h2 className="text-sm font-semibold text-ink">Google Tasks</h2>
                </div>
                {taskLists.length > 0 ? (
                  <div className="w-48">
                    <Select
                      options={taskLists.map((l) => ({ value: l.id, label: l.title }))}
                      value={selectedListId}
                      onChange={(e) => setSelectedListId(e.target.value)}
                    />
                  </div>
                ) : null}
              </div>

              {tasks.length === 0 ? (
                <EmptyState
                  icon={<CheckSquare className="h-5 w-5" />}
                  title="No tasks in this list"
                  description="Create a task to track upcoming client deliverables."
                />
              ) : (
                <div className="divide-y divide-line">
                  {tasks.map((task) => {
                    const done = task.status === 'completed';
                    return (
                      <div key={task.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task)}
                          className="flex flex-1 items-start gap-2.5 text-left cursor-pointer"
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              done ? 'text-status-success' : 'text-ink-muted'
                            }`}
                          />
                          <div>
                            <p className={`font-medium ${done ? 'line-through text-ink-muted' : 'text-ink'}`}>
                              {task.title}
                            </p>
                            {task.due ? (
                              <p className="text-[11px] text-ink-muted">
                                Due {new Date(task.due).toLocaleDateString()}
                              </p>
                            ) : null}
                          </div>
                        </button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTask(task)}
                          aria-label={`Delete ${task.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-ink-muted" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Google Calendar Column */}
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-accent" />
                  <h2 className="text-sm font-semibold text-ink">Upcoming Google Calendar</h2>
                </div>
                <Badge variant="neutral">{events.length} upcoming</Badge>
              </div>

              {events.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="h-5 w-5" />}
                  title="No upcoming events"
                  description="Schedule a client call or milestone reminder on Google Calendar."
                />
              ) : (
                <div className="divide-y divide-line">
                  {events.map((ev) => (
                    <div key={ev.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="truncate font-medium text-ink">{ev.summary}</p>
                        <p className="font-mono text-[11px] tabular-nums text-ink-muted">
                          {ev.start ? new Date(ev.start).toLocaleString() : 'All day'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {ev.htmlLink ? (
                          <a
                            href={ev.htmlLink}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-line p-1.5 text-ink-secondary hover:text-ink"
                            aria-label={`Open ${ev.summary}`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteEvent(ev)}
                          aria-label={`Delete ${ev.summary}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-ink-muted" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        title="New Google Task"
        description="Add a task to your selected Google Tasks list."
      >
        <div className="space-y-4">
          <Input
            label="Task title"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Send Q3 proposal to client"
          />
          <Input
            label="Notes (optional)"
            value={taskNotes}
            onChange={(e) => setTaskNotes(e.target.value)}
          />
          <Input
            label="Due date (optional)"
            type="date"
            value={taskDue}
            onChange={(e) => setTaskDue(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setNewTaskOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateTask}>
              Continue
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={newEventOpen}
        onClose={() => setNewEventOpen(false)}
        title="New Google Calendar Event"
        description="Schedule an event on your primary Google Calendar."
      >
        <div className="space-y-4">
          <Input
            label="Event title"
            value={eventSummary}
            onChange={(e) => setEventSummary(e.target.value)}
            placeholder="Client Kickoff Call"
          />
          <Input
            label="Start date & time"
            type="datetime-local"
            value={eventStart}
            onChange={(e) => setEventStart(e.target.value)}
          />
          <Input
            label="End date & time"
            type="datetime-local"
            value={eventEnd}
            onChange={(e) => setEventEnd(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setNewEventOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateEvent}>
              Continue
            </Button>
          </div>
        </div>
      </Modal>

      <GoogleWorkspaceConfirmModal
        pending={pendingMutation}
        isRunning={isMutating}
        onCancel={() => setPendingMutation(null)}
        onExecute={executeMutation}
      />
    </div>
  );
}
