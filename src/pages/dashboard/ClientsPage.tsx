import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Edit3,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { GoogleSignInButton } from '@/src/components/integrations/GoogleSignInButton';
import { PageHeader } from '@/src/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/src/components/ui';
import { useAuth } from '@/src/contexts/AuthContext';
import { useGoogleWorkspace } from '@/src/contexts/GoogleWorkspaceContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import {
  GoogleWorkspaceAuthError,
  googleWorkspaceService,
  type GoogleContactItem,
} from '@/src/services/googleWorkspace.service';
import { workspaceDataService } from '@/src/services/workspaceData.service';
import type { ClientCommunication, ClientRecord, ClientStatus } from '@/src/types/platform';

const STATUS_OPTIONS: { value: ClientStatus; label: string }[] = [
  { value: 'lead', label: 'Lead' },
  { value: 'active', label: 'Active' },
  { value: 'retainer', label: 'Retainer' },
  { value: 'paused', label: 'Paused' },
  { value: 'archived', label: 'Archived' },
];

const CHANNEL_OPTIONS = [
  { value: 'email', label: 'Email (Gmail)' },
  { value: 'whatsapp_business', label: 'WhatsApp Business' },
  { value: 'slack', label: 'Slack' },
  { value: 'linkedin', label: 'LinkedIn' },
];

function statusBadgeVariant(status: ClientStatus): 'success' | 'info' | 'warning' | 'neutral' {
  if (status === 'active' || status === 'retainer') return 'success';
  if (status === 'lead') return 'info';
  if (status === 'paused') return 'warning';
  return 'neutral';
}

export function ClientsPage() {
  useDocumentTitle('Client CRM');
  const { user } = useAuth();
  const googleWs = useGoogleWorkspace();

  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [communications, setCommunications] = useState<ClientCommunication[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [googleContacts, setGoogleContacts] = useState<GoogleContactItem[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [formState, setFormState] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    roleTitle: '',
    status: 'active' as ClientStatus,
    preferredChannel: 'email',
    associatedProjectsRaw: '',
    followUpDate: '',
    followUpNote: '',
    notes: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const [commOpen, setCommOpen] = useState(false);
  const [commForm, setCommForm] = useState({
    channel: 'email',
    direction: 'inbound' as 'inbound' | 'outbound',
    subject: '',
    summary: '',
    verifiedMatch: true,
  });

  const loadClients = useCallback(async () => {
    setIsLoading(true);
    const res = await workspaceDataService.listClients(user?.id ?? null);
    setClients(res.clients);
    setMigrationRequired(res.migrationRequired);
    setSelectedId((prev) => prev ?? res.clients[0]?.id ?? null);
    setIsLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedId) ?? null,
    [clients, selectedId]
  );

  useEffect(() => {
    if (!user?.id || !selectedId) {
      setCommunications([]);
      return;
    }
    workspaceDataService
      .listClientCommunications(user.id, selectedId)
      .then(setCommunications);
  }, [user?.id, selectedId]);

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [clients, searchQuery, statusFilter]);

  const openCreateModal = () => {
    setEditingClient(null);
    setFormState({
      fullName: '',
      email: '',
      phone: '',
      company: '',
      roleTitle: '',
      status: 'active',
      preferredChannel: 'email',
      associatedProjectsRaw: '',
      followUpDate: '',
      followUpNote: '',
      notes: '',
    });
    setEditorOpen(true);
  };

  const openEditModal = (record: ClientRecord) => {
    setEditingClient(record);
    setFormState({
      fullName: record.fullName,
      email: record.email,
      phone: record.phone,
      company: record.company,
      roleTitle: record.roleTitle,
      status: record.status,
      preferredChannel: record.preferredChannel,
      associatedProjectsRaw: record.associatedProjects.join(', '),
      followUpDate: record.followUpDate ?? '',
      followUpNote: record.followUpNote,
      notes: record.notes,
    });
    setEditorOpen(true);
  };

  const handleSaveClient = async () => {
    if (!user?.id) {
      setFeedback('Sign in to create and persist client CRM records in Supabase.');
      return;
    }
    if (!formState.fullName.trim()) {
      setFeedback('Client full name is required.');
      return;
    }

    setIsSaving(true);
    const projects = formState.associatedProjectsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await workspaceDataService.upsertClient(user.id, {
      id: editingClient?.id,
      fullName: formState.fullName,
      email: formState.email,
      phone: formState.phone,
      company: formState.company,
      roleTitle: formState.roleTitle,
      status: formState.status,
      preferredChannel: formState.preferredChannel,
      associatedProjects: projects,
      followUpDate: formState.followUpDate || null,
      followUpNote: formState.followUpNote,
      notes: formState.notes,
      lastContactAt: editingClient?.lastContactAt ?? null,
    });
    setIsSaving(false);

    if (!res.ok) {
      setFeedback(res.error ?? 'Failed to save client.');
      return;
    }
    setEditorOpen(false);
    setFeedback(editingClient ? 'Client profile updated.' : 'Client profile created.');
    await loadClients();
  };

  const handleAddCommunication = async () => {
    if (!user?.id || !selectedClient || !commForm.summary.trim()) return;
    const res = await workspaceDataService.addClientCommunication(user.id, {
      clientId: selectedClient.id,
      channel: commForm.channel,
      direction: commForm.direction,
      subject: commForm.subject,
      summary: commForm.summary,
      verifiedMatch: commForm.verifiedMatch,
    });
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not save communication entry.');
      return;
    }
    setCommOpen(false);
    setCommForm({
      channel: 'email',
      direction: 'inbound',
      subject: '',
      summary: '',
      verifiedMatch: true,
    });
    const list = await workspaceDataService.listClientCommunications(user.id, selectedClient.id);
    setCommunications(list);
  };

  const openGoogleContactsImport = async () => {
    setContactsModalOpen(true);
    const token = await googleWs.getToken();
    if (!token) return;
    setLoadingContacts(true);
    try {
      const items = await googleWorkspaceService.listGoogleContacts(token, 40);
      setGoogleContacts(items);
    } catch (err) {
      if (err instanceof GoogleWorkspaceAuthError) {
        googleWs.markTokenExpired();
      } else {
        setFeedback(err instanceof Error ? err.message : 'Unable to fetch Google Contacts.');
      }
    } finally {
      setLoadingContacts(false);
    }
  };

  const handleImportContact = async (contact: GoogleContactItem) => {
    if (!user?.id) {
      setFeedback('Sign in to import Google Contacts into your Supabase CRM.');
      return;
    }
    const res = await workspaceDataService.upsertClient(user.id, {
      fullName: contact.fullName,
      email: contact.email,
      phone: contact.phone,
      company: contact.company,
      roleTitle: '',
      status: 'active',
      preferredChannel: 'email',
      associatedProjects: [],
      followUpDate: null,
      followUpNote: '',
      notes: 'Imported from Google Contacts',
      lastContactAt: null,
    });
    if (!res.ok) {
      setFeedback(res.error ?? 'Failed to import contact.');
      return;
    }
    setFeedback(`Imported ${contact.fullName} into Client CRM.`);
    await loadClients();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client CRM"
        description="Manage client profiles, verified communication threads, project associations, and follow-up reminders."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Users className="h-4 w-4" />}
              onClick={() => void openGoogleContactsImport()}
            >
              Google Contacts
            </Button>
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              New Client
            </Button>
          </div>
        }
      />

      {migrationRequired ? (
        <div className="flex items-start gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Run the Supabase migration <code className="font-mono">20261201_platform_core_and_integrations.sql</code> to enable persistent CRM records.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-line bg-card px-4 py-3 text-xs text-ink-secondary">
          {feedback}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left List */}
        <Card padding="md" className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                placeholder="Search name, company, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <Select
              options={[{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ClientStatus)}
            />
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-xs text-ink-muted">Loading client directory...</p>
          ) : filteredClients.length === 0 ? (
            <EmptyState
              icon={<UserCheck className="h-5 w-5" />}
              title="No client records yet"
              description={
                user
                  ? 'Create your first client profile to track projects, follow-ups, and verified conversations.'
                  : 'Sign in to view and manage your private Supabase CRM.'
              }
              action={
                user ? (
                  <Button variant="primary" size="sm" onClick={openCreateModal}>
                    Create First Client
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="divide-y divide-line">
              {filteredClients.map((client) => {
                const isSelected = client.id === selectedClient?.id;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => setSelectedId(client.id)}
                    className={`flex w-full items-start justify-between gap-3 py-3.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-elevated/70 px-2 rounded-lg' : 'hover:bg-elevated/30 px-2 rounded-lg'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{client.fullName}</p>
                      <p className="truncate text-xs text-ink-secondary">
                        {client.company || 'Independent'} · {client.email || 'No email'}
                      </p>
                      {client.followUpDate ? (
                        <p className="mt-1 font-mono text-xs tabular-nums text-accent-soft">
                          Follow-up: {client.followUpDate}
                        </p>
                      ) : null}
                    </div>
                    <Badge variant={statusBadgeVariant(client.status)} className="shrink-0 capitalize">
                      {client.status}
                    </Badge>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right Profile Detail */}
        <Card padding="lg" className="lg:col-span-7">
          {!selectedClient ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" />}
              title="Select a client profile"
              description="Choose a client from the directory or add a new record to inspect communication history and follow-up reminders."
            />
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-semibold text-ink">{selectedClient.fullName}</h2>
                    <Badge variant={statusBadgeVariant(selectedClient.status)} className="capitalize">
                      {selectedClient.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {selectedClient.roleTitle ? `${selectedClient.roleTitle} · ` : ''}
                    {selectedClient.company || 'Independent Client'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  onClick={() => openEditModal(selectedClient)}
                >
                  Edit Profile
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-lg border border-line bg-canvas p-3">
                  <div className="flex items-center gap-1.5 text-ink-muted">
                    <Mail className="h-3.5 w-3.5 text-accent" />
                    <span>Email</span>
                  </div>
                  <p className="mt-1 truncate font-medium text-ink">{selectedClient.email || '—'}</p>
                </div>
                <div className="rounded-lg border border-line bg-canvas p-3">
                  <div className="flex items-center gap-1.5 text-ink-muted">
                    <Phone className="h-3.5 w-3.5 text-accent" />
                    <span>Phone</span>
                  </div>
                  <p className="mt-1 truncate font-mono tabular-nums text-ink">
                    {selectedClient.phone || '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-line bg-canvas p-3">
                  <div className="flex items-center gap-1.5 text-ink-muted">
                    <CalendarClock className="h-3.5 w-3.5 text-accent" />
                    <span>Next Follow-Up</span>
                  </div>
                  <p className="mt-1 font-mono tabular-nums text-ink">
                    {selectedClient.followUpDate || 'Not scheduled'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-canvas p-4 space-y-2">
                  <p className="text-xs font-semibold text-ink">Associated Projects</p>
                  {selectedClient.associatedProjects.length > 0 ? (
                    <ul className="space-y-1 text-xs text-ink-secondary">
                      {selectedClient.associatedProjects.map((proj) => (
                        <li key={proj}>• {proj}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-ink-muted">No projects linked yet.</p>
                  )}
                </div>

                <div className="rounded-xl border border-line bg-canvas p-4 space-y-2">
                  <p className="text-xs font-semibold text-ink">CRM Notes &amp; Reminder</p>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {selectedClient.notes || selectedClient.followUpNote || 'No private notes saved.'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">Communication History</h3>
                    <p className="text-xs text-ink-muted">
                      Only conversations verified by email/handle match or manually linked appear here.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                    onClick={() => setCommOpen(true)}
                  >
                    Link Conversation
                  </Button>
                </div>

                {communications.length === 0 ? (
                  <p className="rounded-lg border border-line bg-canvas p-4 text-xs text-ink-muted">
                    No linked conversations recorded for this client yet.
                  </p>
                ) : (
                  <div className="divide-y divide-line rounded-xl border border-line bg-canvas px-4">
                    {communications.map((entry) => (
                      <div key={entry.id} className="space-y-1 py-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-ink">
                            {entry.subject || entry.channel} · {entry.direction}
                          </span>
                          <span className="font-mono tabular-nums text-ink-muted">
                            {new Date(entry.occurredAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-ink-secondary">{entry.summary}</p>
                        <p className="text-xs text-ink-muted">
                          {entry.verifiedMatch
                            ? 'Verified identifier match'
                            : 'Manually associated by workspace user'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingClient ? 'Edit Client Profile' : 'Add Client Profile'}
        description="Store verified contact details, follow-up schedule, and project associations."
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={formState.fullName}
              onChange={(e) => setFormState((p) => ({ ...p, fullName: e.target.value }))}
              placeholder="Elena Rostova"
            />
            <Input
              label="Company"
              value={formState.company}
              onChange={(e) => setFormState((p) => ({ ...p, company: e.target.value }))}
              placeholder="Atelier North"
            />
            <Input
              label="Email address"
              type="email"
              value={formState.email}
              onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
              placeholder="elena@ateliernorth.co"
            />
            <Input
              label="Phone"
              value={formState.phone}
              onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+1 415 555 0199"
            />
            <Select
              label="Client status"
              options={STATUS_OPTIONS}
              value={formState.status}
              onChange={(e) =>
                setFormState((p) => ({ ...p, status: e.target.value as ClientStatus }))
              }
            />
            <Select
              label="Preferred channel"
              options={CHANNEL_OPTIONS}
              value={formState.preferredChannel}
              onChange={(e) =>
                setFormState((p) => ({ ...p, preferredChannel: e.target.value }))
              }
            />
            <Input
              label="Follow-up date"
              type="date"
              value={formState.followUpDate}
              onChange={(e) => setFormState((p) => ({ ...p, followUpDate: e.target.value }))}
            />
            <Input
              label="Associated projects (comma-separated)"
              value={formState.associatedProjectsRaw}
              onChange={(e) =>
                setFormState((p) => ({ ...p, associatedProjectsRaw: e.target.value }))
              }
              placeholder="Q3 Retainer, Website Migration"
            />
          </div>
          <Textarea
            label="Notes & context"
            rows={3}
            value={formState.notes}
            onChange={(e) => setFormState((p) => ({ ...p, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" isLoading={isSaving} onClick={handleSaveClient}>
              {editingClient ? 'Save Changes' : 'Create Client'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Link Communication Modal */}
      <Modal
        open={commOpen}
        onClose={() => setCommOpen(false)}
        title="Link Authorised Conversation"
        description="Explicitly associate a verified email or messaging summary with this client record."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Channel"
              options={CHANNEL_OPTIONS}
              value={commForm.channel}
              onChange={(e) => setCommForm((p) => ({ ...p, channel: e.target.value }))}
            />
            <Select
              label="Direction"
              options={[
                { value: 'inbound', label: 'Inbound from client' },
                { value: 'outbound', label: 'Outbound to client' },
              ]}
              value={commForm.direction}
              onChange={(e) =>
                setCommForm((p) => ({
                  ...p,
                  direction: e.target.value as 'inbound' | 'outbound',
                }))
              }
            />
          </div>
          <Input
            label="Subject or thread title"
            value={commForm.subject}
            onChange={(e) => setCommForm((p) => ({ ...p, subject: e.target.value }))}
            placeholder="Re: Q3 Scope Review"
          />
          <Textarea
            label="Conversation summary"
            rows={3}
            value={commForm.summary}
            onChange={(e) => setCommForm((p) => ({ ...p, summary: e.target.value }))}
          />
          <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={commForm.verifiedMatch}
              onChange={(e) => setCommForm((p) => ({ ...p, verifiedMatch: e.target.checked }))}
              className="accent-accent"
            />
            <span>Confirmed verified email or external handle match</span>
          </label>
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setCommOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAddCommunication}>
              Save Conversation Entry
            </Button>
          </div>
        </div>
      </Modal>

      {/* Google Contacts Import Modal */}
      <Modal
        open={contactsModalOpen}
        onClose={() => setContactsModalOpen(false)}
        title="Import from Google Contacts"
        description="Select verified Google Contacts to save into your private Client CRM."
        size="lg"
      >
        {!googleWs.isConnected ? (
          <div className="space-y-4 text-xs">
            <p className="text-ink-secondary">
              Sign in with Google to view your Google Contacts and import selected clients into AUTOPILOT AI.
            </p>
            <GoogleSignInButton
              isLoading={googleWs.isConnecting}
              onClick={async () => {
                const res = await googleWs.connect();
                if (res.ok) {
                  await openGoogleContactsImport();
                }
              }}
            />
          </div>
        ) : loadingContacts ? (
          <p className="py-6 text-center text-xs text-ink-muted">Loading Google Contacts...</p>
        ) : googleContacts.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">
            No contacts found on this Google account.
          </p>
        ) : (
          <div className="max-h-80 divide-y divide-line overflow-y-auto">
            {googleContacts.map((contact) => (
              <div
                key={contact.resourceName}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{contact.fullName}</p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {[contact.company, contact.email, contact.phone].filter(Boolean).join(' · ') || 'No details'}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void handleImportContact(contact)}>
                  Import
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
