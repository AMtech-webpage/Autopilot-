import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Inbox,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { GoogleSignInButton } from '@/src/components/integrations/GoogleSignInButton';
import {
  GoogleWorkspaceConfirmModal,
  type PendingGoogleMutation,
} from '@/src/components/integrations/GoogleWorkspaceConfirmModal';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, EmptyState, Input, Modal, Textarea } from '@/src/components/ui';
import { useGoogleWorkspace } from '@/src/contexts/GoogleWorkspaceContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import {
  GoogleChatConfigError,
  GoogleWorkspaceAuthError,
  googleWorkspaceService,
  type GmailMessageSummary,
  type GoogleChatMessageItem,
  type GoogleChatSpaceItem,
} from '@/src/services/googleWorkspace.service';

export function InboxPage() {
  useDocumentTitle('Unified Inbox');
  const googleWs = useGoogleWorkspace();

  const [channelTab, setChannelTab] = useState<'gmail' | 'chat'>('gmail');
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageSummary | null>(null);
  const [spaces, setSpaces] = useState<GoogleChatSpaceItem[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<GoogleChatSpaceItem | null>(null);
  const [chatMessages, setChatMessages] = useState<GoogleChatMessageItem[]>([]);
  const [chatConfigUrl, setChatConfigUrl] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [chatDraft, setChatDraft] = useState('');

  const [pendingMutation, setPendingMutation] = useState<PendingGoogleMutation | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const loadInboxData = useCallback(async () => {
    const token = await googleWs.getToken();
    if (!token) return;

    setIsLoading(true);
    setError(null);
    setChatConfigUrl(null);
    try {
      if (channelTab === 'gmail') {
        const list = await googleWorkspaceService.listGmailMessages(token, 15);
        setMessages(list);
        setSelectedMessage((prev) => prev ?? list[0] ?? null);
      } else {
        const spaceList = await googleWorkspaceService.listChatSpaces(token);
        setSpaces(spaceList);
        const target = selectedSpace ?? spaceList[0] ?? null;
        setSelectedSpace(target);
        if (target) {
          const msgs = await googleWorkspaceService.listChatMessages(token, target.name);
          setChatMessages(msgs);
        } else {
          setChatMessages([]);
        }
      }
    } catch (err) {
      if (err instanceof GoogleWorkspaceAuthError) {
        googleWs.markTokenExpired();
      } else if (err instanceof GoogleChatConfigError) {
        setError(err.message);
        setChatConfigUrl(err.consoleUrl);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load inbox data.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [channelTab, googleWs, selectedSpace]);

  useEffect(() => {
    if (googleWs.isConnected) {
      void loadInboxData();
    }
  }, [googleWs.isConnected, loadInboxData]);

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
        setError(err instanceof Error ? err.message : 'Google Workspace action failed.');
      }
      setPendingMutation(null);
    } finally {
      setIsMutating(false);
    }
  };

  const openReplyComposer = (msg?: GmailMessageSummary) => {
    if (msg) {
      setComposeTo(msg.from);
      setComposeSubject(msg.subject.startsWith('Re:') ? msg.subject : `Re: ${msg.subject}`);
      setComposeBody('');
    } else {
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
    }
    setComposeOpen(true);
  };

  const handleSaveDraft = async () => {
    const token = await googleWs.getToken();
    if (!token) {
      googleWs.markTokenExpired();
      return;
    }
    if (!composeTo.trim() || !composeSubject.trim()) {
      setError('Recipient and subject are required.');
      return;
    }

    setPendingMutation({
      title: 'Save Gmail Draft',
      description: `Create a draft message in Gmail to ${composeTo}?`,
      details: [`Subject: ${composeSubject}`],
      confirmLabel: 'Create Draft',
      onConfirm: async () => {
        await googleWorkspaceService.createGmailDraft(token, composeTo, composeSubject, composeBody);
        setComposeOpen(false);
        setFeedback('Gmail draft saved to your account.');
      },
    });
  };

  const handleSendEmail = async () => {
    const token = await googleWs.getToken();
    if (!token) {
      googleWs.markTokenExpired();
      return;
    }
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
      setError('Recipient, subject, and message body are required before sending.');
      return;
    }

    setPendingMutation({
      title: 'Send Gmail Message',
      description: `Send this email immediately from your Gmail account to ${composeTo}?`,
      details: [`Subject: ${composeSubject}`],
      confirmLabel: 'Confirm & Send Email',
      onConfirm: async () => {
        await googleWorkspaceService.sendGmailMessage(token, composeTo, composeSubject, composeBody);
        setComposeOpen(false);
        setFeedback(`Email sent to ${composeTo}.`);
        await loadInboxData();
      },
    });
  };

  const handleSendChat = async () => {
    const token = await googleWs.getToken();
    if (!token || !selectedSpace || !chatDraft.trim()) return;

    setPendingMutation({
      title: 'Send Google Chat Message',
      description: `Post message to ${selectedSpace.displayName || selectedSpace.name}?`,
      details: [chatDraft.trim()],
      confirmLabel: 'Send Message',
      onConfirm: async () => {
        await googleWorkspaceService.sendChatMessage(token, selectedSpace.name, chatDraft.trim());
        setChatDraft('');
        setFeedback('Message posted to Google Chat space.');
        await loadInboxData();
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unified Inbox"
        description="Read client Gmail threads and Workspace Google Chat spaces, prepare drafts, and send replies with explicit confirmation."
        action={
          googleWs.isConnected ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                isLoading={isLoading}
                onClick={() => void loadInboxData()}
              >
                Refresh
              </Button>
              {channelTab === 'gmail' ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                  onClick={() => openReplyComposer()}
                >
                  Compose Email
                </Button>
              ) : null}
            </div>
          ) : undefined
        }
      />

      {!googleWs.isConnected ? (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-ink">
                Connect Google Workspace to load your Unified Inbox
              </h2>
              <p className="text-xs text-ink-secondary">
                Sign in with Google to view live Gmail messages and Google Chat spaces. Reply drafts and outgoing messages always require your confirmation.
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
          <div className="flex flex-wrap gap-2 border-b border-line pb-3">
            <button
              type="button"
              onClick={() => setChannelTab('gmail')}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                channelTab === 'gmail'
                  ? 'border-accent bg-brand-gradient text-ink shadow-accent-sm'
                  : 'border-line bg-card text-ink-secondary hover:text-ink'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Gmail ({messages.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setChannelTab('chat')}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                channelTab === 'chat'
                  ? 'border-accent bg-brand-gradient text-ink shadow-accent-sm'
                  : 'border-line bg-card text-ink-secondary hover:text-ink'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Google Chat</span>
            </button>
          </div>

          {feedback ? (
            <div className="rounded-xl border border-line bg-card px-4 py-3 text-xs text-ink-secondary">
              {feedback}
            </div>
          ) : null}

          {error ? (
            <div className="flex flex-col gap-2 rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs text-amber-200">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              {chatConfigUrl ? (
                <a
                  href={chatConfigUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-ink underline"
                >
                  <span>Open Google Chat API Configuration in Cloud Console</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ) : null}

          {channelTab === 'gmail' ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card padding="md" className="lg:col-span-5">
                {isLoading ? (
                  <p className="py-8 text-center text-xs text-ink-muted">Loading Gmail threads...</p>
                ) : messages.length === 0 ? (
                  <EmptyState
                    icon={<Inbox className="h-5 w-5" />}
                    title="No Gmail messages found"
                    description="Your recent inbox messages will appear here."
                  />
                ) : (
                  <div className="divide-y divide-line">
                    {messages.map((msg) => {
                      const active = selectedMessage?.id === msg.id;
                      return (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => setSelectedMessage(msg)}
                          className={`w-full py-3 px-2 text-left rounded-lg transition-colors cursor-pointer ${
                            active ? 'bg-elevated/70' : 'hover:bg-elevated/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-ink">{msg.from}</p>
                            {msg.isUnread ? <Badge variant="info">Unread</Badge> : null}
                          </div>
                          <p className="mt-0.5 truncate text-xs font-medium text-ink-secondary">
                            {msg.subject}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted">{msg.snippet}</p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="lg:col-span-7">
                {!selectedMessage ? (
                  <EmptyState
                    icon={<Mail className="h-5 w-5" />}
                    title="Select a message"
                    description="Choose an email from the list to read its snippet or prepare a reply."
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                      <div className="space-y-1">
                        <h2 className="text-base font-semibold text-ink">{selectedMessage.subject}</h2>
                        <p className="text-xs text-ink-secondary">From: {selectedMessage.from}</p>
                        {selectedMessage.date ? (
                          <p className="text-[11px] text-ink-muted">{selectedMessage.date}</p>
                        ) : null}
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Send className="h-3.5 w-3.5" />}
                        onClick={() => openReplyComposer(selectedMessage)}
                      >
                        Reply / Draft
                      </Button>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-secondary whitespace-pre-wrap">
                      {selectedMessage.snippet}
                    </p>
                  </div>
                )}
              </Card>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Card padding="md" className="lg:col-span-4 space-y-2">
                <p className="text-xs font-semibold text-ink">Chat Spaces</p>
                {spaces.length === 0 ? (
                  <p className="py-4 text-xs text-ink-muted">
                    No Google Chat spaces returned. Note: Google Chat API requires a Business/Enterprise Google Workspace account.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {spaces.map((sp) => (
                      <button
                        key={sp.name}
                        type="button"
                        onClick={() => setSelectedSpace(sp)}
                        className={`w-full rounded-lg px-3 py-2 text-left text-xs cursor-pointer ${
                          selectedSpace?.name === sp.name
                            ? 'bg-elevated text-ink font-medium'
                            : 'text-ink-secondary hover:bg-elevated/40'
                        }`}
                      >
                        {sp.displayName || sp.name}
                      </button>
                    ))}
                  </div>
                )}
              </Card>

              <Card padding="lg" className="lg:col-span-8 space-y-4">
                <p className="text-sm font-semibold text-ink">
                  {selectedSpace ? selectedSpace.displayName || selectedSpace.name : 'Messages'}
                </p>
                <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-xl border border-line bg-canvas p-4">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-ink-muted">No messages loaded in this space.</p>
                  ) : (
                    chatMessages.map((m) => (
                      <div key={m.name} className="space-y-0.5 text-xs">
                        <p className="font-semibold text-ink">{m.senderName}</p>
                        <p className="text-ink-secondary">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>
                {selectedSpace ? (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Write a message to post (requires confirmation)..."
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                    />
                    <Button variant="primary" size="sm" onClick={() => void handleSendChat()}>
                      Send
                    </Button>
                  </div>
                ) : null}
              </Card>
            </div>
          )}
        </>
      )}

      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Compose Gmail Message"
        description="Save as a Gmail draft or send after explicit confirmation."
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="To"
            value={composeTo}
            onChange={(e) => setComposeTo(e.target.value)}
            placeholder="client@company.com"
          />
          <Input
            label="Subject"
            value={composeSubject}
            onChange={(e) => setComposeSubject(e.target.value)}
            placeholder="Project update"
          />
          <Textarea
            label="Message"
            rows={5}
            value={composeBody}
            onChange={(e) => setComposeBody(e.target.value)}
            placeholder="Write your reply..."
          />
          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Button variant="outline" size="sm" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void handleSaveDraft()}>
              Save Gmail Draft
            </Button>
            <Button variant="primary" size="sm" onClick={() => void handleSendEmail()}>
              Send Email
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
