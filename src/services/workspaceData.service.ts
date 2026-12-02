import { getSupabaseClient } from '@/src/lib/supabase';
import type {
  ClientCommunication,
  ClientRecord,
  FeatureRequestItem,
  FeatureRequestType,
  InstalledAgentRecord,
  MarketplaceAgent,
  NotificationPreferenceSettings,
  TeamRole,
  WorkflowDefinition,
  WorkspaceInvitationItem,
  WorkspaceMemberItem,
  WorkspaceNotification,
} from '@/src/types/platform';

function isMissingTable(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export const workspaceDataService = {
  // ---------------- CLIENT CRM ----------------
  async listClients(userId: string | null): Promise<{
    clients: ClientRecord[];
    migrationRequired: boolean;
  }> {
    const client = getSupabaseClient();
    if (!client || !userId) return { clients: [], migrationRequired: false };

    const { data, error } = await client
      .from('clients')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) return { clients: [], migrationRequired: isMissingTable(error.code) };

    const clients: ClientRecord[] = (data ?? []).map((row) => ({
      id: String(row.id),
      fullName: String(row.full_name),
      email: row.email ? String(row.email) : '',
      phone: row.phone ? String(row.phone) : '',
      company: row.company ? String(row.company) : '',
      roleTitle: row.role_title ? String(row.role_title) : '',
      status: row.status as ClientRecord['status'],
      preferredChannel: String(row.preferred_channel ?? 'email'),
      associatedProjects: Array.isArray(row.associated_projects)
        ? row.associated_projects.map(String)
        : [],
      followUpDate: row.follow_up_date ? String(row.follow_up_date) : null,
      followUpNote: row.follow_up_note ? String(row.follow_up_note) : '',
      notes: row.notes ? String(row.notes) : '',
      lastContactAt: row.last_contact_at ? String(row.last_contact_at) : null,
      createdAt: String(row.created_at),
    }));

    return { clients, migrationRequired: false };
  },

  async upsertClient(
    userId: string,
    payload: Omit<ClientRecord, 'id' | 'createdAt'> & { id?: string }
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const row = {
      ...(payload.id ? { id: payload.id } : {}),
      user_id: userId,
      full_name: payload.fullName.trim(),
      email: payload.email.trim() || null,
      phone: payload.phone.trim() || null,
      company: payload.company.trim() || null,
      role_title: payload.roleTitle.trim() || null,
      status: payload.status,
      preferred_channel: payload.preferredChannel,
      associated_projects: payload.associatedProjects,
      follow_up_date: payload.followUpDate || null,
      follow_up_note: payload.followUpNote.trim() || null,
      notes: payload.notes.trim() || null,
      last_contact_at: payload.lastContactAt,
    };

    const { error } = await client.from('clients').upsert(row);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async listClientCommunications(
    userId: string | null,
    clientId: string
  ): Promise<ClientCommunication[]> {
    const client = getSupabaseClient();
    if (!client || !userId) return [];

    const { data, error } = await client
      .from('client_communications')
      .select('*')
      .eq('user_id', userId)
      .eq('client_id', clientId)
      .order('occurred_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => ({
      id: String(row.id),
      clientId: String(row.client_id),
      channel: String(row.channel),
      direction: row.direction as 'inbound' | 'outbound',
      subject: row.subject ? String(row.subject) : null,
      summary: String(row.summary),
      externalThreadRef: row.external_thread_ref ? String(row.external_thread_ref) : null,
      verifiedMatch: Boolean(row.verified_match),
      occurredAt: String(row.occurred_at),
    }));
  },

  async addClientCommunication(
    userId: string,
    input: {
      clientId: string;
      channel: string;
      direction: 'inbound' | 'outbound';
      subject: string;
      summary: string;
      verifiedMatch: boolean;
    }
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('client_communications').insert({
      user_id: userId,
      client_id: input.clientId,
      channel: input.channel,
      direction: input.direction,
      subject: input.subject.trim() || null,
      summary: input.summary.trim(),
      verified_match: input.verifiedMatch,
      occurred_at: new Date().toISOString(),
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ---------------- MARKETPLACE ----------------
  async listInstalledAgents(userId: string | null): Promise<{
    installed: InstalledAgentRecord[];
    migrationRequired: boolean;
  }> {
    const client = getSupabaseClient();
    if (!client || !userId) return { installed: [], migrationRequired: false };

    const { data, error } = await client
      .from('installed_agents')
      .select('*')
      .eq('user_id', userId);

    if (error) return { installed: [], migrationRequired: isMissingTable(error.code) };

    return {
      installed: (data ?? []).map((row) => ({
        id: String(row.id),
        agentSlug: String(row.agent_slug),
        agentName: String(row.agent_name),
        category: String(row.category),
        isActive: Boolean(row.is_active),
        approvalMode: row.approval_mode as InstalledAgentRecord['approvalMode'],
        grantedPermissions: Array.isArray(row.granted_permissions)
          ? row.granted_permissions.map(String)
          : [],
        lastRunAt: row.last_run_at ? String(row.last_run_at) : null,
      })),
      migrationRequired: false,
    };
  },

  async installAgent(
    userId: string,
    agent: MarketplaceAgent,
    isActive: boolean
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('installed_agents').upsert(
      {
        user_id: userId,
        agent_slug: agent.slug,
        agent_name: agent.name,
        category: agent.category,
        is_active: isActive,
        approval_mode: 'require_approval',
        granted_permissions: agent.requiredPermissions,
      },
      { onConflict: 'user_id,agent_slug' }
    );

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async updateInstalledAgent(
    userId: string,
    agentSlug: string,
    updates: Partial<Pick<InstalledAgentRecord, 'isActive' | 'approvalMode'>>
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client
      .from('installed_agents')
      .update({
        ...(updates.isActive !== undefined ? { is_active: updates.isActive } : {}),
        ...(updates.approvalMode !== undefined ? { approval_mode: updates.approvalMode } : {}),
      })
      .eq('user_id', userId)
      .eq('agent_slug', agentSlug);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ---------------- WORKFLOW BUILDER ----------------
  async listWorkflows(userId: string | null): Promise<{
    workflows: WorkflowDefinition[];
    migrationRequired: boolean;
  }> {
    const client = getSupabaseClient();
    if (!client || !userId) return { workflows: [], migrationRequired: false };

    const { data, error } = await client
      .from('workflows')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { workflows: [], migrationRequired: isMissingTable(error.code) };

    return {
      workflows: (data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        naturalLanguagePrompt: String(row.natural_language_prompt),
        nodes: Array.isArray(row.nodes) ? (row.nodes as WorkflowDefinition['nodes']) : [],
        requiredIntegrations: Array.isArray(row.required_integrations)
          ? row.required_integrations.map(String)
          : [],
        missingPermissions: Array.isArray(row.missing_permissions)
          ? row.missing_permissions.map(String)
          : [],
        status: row.status as WorkflowDefinition['status'],
        approvedAt: row.approved_at ? String(row.approved_at) : null,
        createdAt: String(row.created_at),
      })),
      migrationRequired: false,
    };
  },

  async saveWorkflow(
    userId: string,
    workflow: Omit<WorkflowDefinition, 'id' | 'createdAt'> & { id?: string }
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('workflows').upsert({
      ...(workflow.id ? { id: workflow.id } : {}),
      user_id: userId,
      name: workflow.name,
      natural_language_prompt: workflow.naturalLanguagePrompt,
      nodes: workflow.nodes,
      required_integrations: workflow.requiredIntegrations,
      missing_permissions: workflow.missingPermissions,
      status: workflow.status,
      approved_at: workflow.approvedAt,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ---------------- AUTOPILOT LAB FEATURE REQUESTS ----------------
  async listFeatureRequests(userId: string | null): Promise<{
    requests: FeatureRequestItem[];
    migrationRequired: boolean;
  }> {
    const client = getSupabaseClient();
    if (!client || !userId) return { requests: [], migrationRequired: false };

    const [reqRes, voteRes] = await Promise.all([
      client.from('feature_requests').select('*').order('votes_count', { ascending: false }),
      client.from('feature_request_votes').select('feature_request_id').eq('user_id', userId),
    ]);

    if (reqRes.error) {
      return { requests: [], migrationRequired: isMissingTable(reqRes.error.code) };
    }

    const votedIds = new Set(
      (voteRes.data ?? []).map((v) => String(v.feature_request_id))
    );

    return {
      requests: (reqRes.data ?? []).map((row) => ({
        id: String(row.id),
        userId: String(row.user_id),
        requestType: row.request_type as FeatureRequestType,
        title: String(row.title),
        description: String(row.description),
        attachmentName: row.attachment_name ? String(row.attachment_name) : null,
        attachmentSizeBytes:
          row.attachment_size_bytes !== null ? Number(row.attachment_size_bytes) : null,
        status: row.status as FeatureRequestItem['status'],
        isPublic: Boolean(row.is_public),
        votesCount: Number(row.votes_count) || 0,
        hasVoted: votedIds.has(String(row.id)),
        createdAt: String(row.created_at),
      })),
      migrationRequired: false,
    };
  },

  async createFeatureRequest(
    userId: string,
    input: {
      requestType: FeatureRequestType;
      title: string;
      description: string;
      attachmentName?: string | null;
      attachmentSizeBytes?: number | null;
      isPublic: boolean;
    }
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('feature_requests').insert({
      user_id: userId,
      request_type: input.requestType,
      title: input.title.trim(),
      description: input.description.trim(),
      attachment_name: input.attachmentName ?? null,
      attachment_size_bytes: input.attachmentSizeBytes ?? null,
      status: 'received',
      is_public: input.isPublic,
      votes_count: 1,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async toggleFeatureVote(
    userId: string,
    item: FeatureRequestItem
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    if (item.hasVoted) {
      const { error } = await client
        .from('feature_request_votes')
        .delete()
        .eq('feature_request_id', item.id)
        .eq('user_id', userId);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await client.from('feature_request_votes').insert({
        feature_request_id: item.id,
        user_id: userId,
      });
      if (error) return { ok: false, error: error.message };
    }
    return { ok: true };
  },

  // ---------------- NOTIFICATIONS ----------------
  async listNotifications(userId: string | null): Promise<{
    notifications: WorkspaceNotification[];
    preferences: NotificationPreferenceSettings;
    migrationRequired: boolean;
  }> {
    const defaultPrefs: NotificationPreferenceSettings = {
      newMessage: true,
      automationFailure: true,
      pendingApproval: true,
      upcomingDeadline: true,
      integrationDisconnected: true,
      aiCreditWarning: true,
      billing: true,
      recommendation: true,
      emailDigestFrequency: 'daily',
    };

    const client = getSupabaseClient();
    if (!client || !userId) {
      return { notifications: [], preferences: defaultPrefs, migrationRequired: false };
    }

    const [notifRes, prefRes] = await Promise.all([
      client
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
      client.from('notification_preferences').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const migrationRequired =
      isMissingTable(notifRes.error?.code) || isMissingTable(prefRes.error?.code);

    const notifications: WorkspaceNotification[] = (notifRes.data ?? []).map((row) => ({
      id: String(row.id),
      category: row.category as WorkspaceNotification['category'],
      title: String(row.title),
      body: String(row.body),
      actionRoute: row.action_route ? String(row.action_route) : null,
      isRead: Boolean(row.is_read),
      createdAt: String(row.created_at),
    }));

    const preferences: NotificationPreferenceSettings = prefRes.data
      ? {
          newMessage: Boolean(prefRes.data.new_message),
          automationFailure: Boolean(prefRes.data.automation_failure),
          pendingApproval: Boolean(prefRes.data.pending_approval),
          upcomingDeadline: Boolean(prefRes.data.upcoming_deadline),
          integrationDisconnected: Boolean(prefRes.data.integration_disconnected),
          aiCreditWarning: Boolean(prefRes.data.ai_credit_warning),
          billing: Boolean(prefRes.data.billing),
          recommendation: Boolean(prefRes.data.recommendation),
          emailDigestFrequency: prefRes.data.email_digest_frequency,
        }
      : defaultPrefs;

    return { notifications, preferences, migrationRequired };
  },

  async markNotificationRead(userId: string, notificationId: string) {
    const client = getSupabaseClient();
    if (!client) return;
    await client
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId);
  },

  async markAllNotificationsRead(userId: string) {
    const client = getSupabaseClient();
    if (!client) return;
    await client.from('notifications').update({ is_read: true }).eq('user_id', userId);
  },

  async saveNotificationPreferences(
    userId: string,
    prefs: NotificationPreferenceSettings
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('notification_preferences').upsert({
      user_id: userId,
      new_message: prefs.newMessage,
      automation_failure: prefs.automationFailure,
      pending_approval: prefs.pendingApproval,
      upcoming_deadline: prefs.upcomingDeadline,
      integration_disconnected: prefs.integrationDisconnected,
      ai_credit_warning: prefs.aiCreditWarning,
      billing: prefs.billing,
      recommendation: prefs.recommendation,
      email_digest_frequency: prefs.emailDigestFrequency,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ---------------- TEAM & WORKSPACE ----------------
  async loadTeamWorkspace(userId: string | null): Promise<{
    members: WorkspaceMemberItem[];
    invitations: WorkspaceInvitationItem[];
    migrationRequired: boolean;
  }> {
    const client = getSupabaseClient();
    if (!client || !userId) {
      return { members: [], invitations: [], migrationRequired: false };
    }

    const [memRes, invRes] = await Promise.all([
      client.from('workspace_members').select('*').eq('owner_user_id', userId),
      client
        .from('workspace_invitations')
        .select('*')
        .eq('owner_user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    const migrationRequired =
      isMissingTable(memRes.error?.code) || isMissingTable(invRes.error?.code);

    return {
      members: (memRes.data ?? []).map((row) => ({
        id: String(row.id),
        workspaceName: String(row.workspace_name),
        memberEmail: String(row.member_email),
        memberName: String(row.member_name),
        role: row.role as TeamRole,
        permissions: row.permissions as WorkspaceMemberItem['permissions'],
        status: row.status as 'active' | 'suspended',
        createdAt: String(row.created_at),
      })),
      invitations: (invRes.data ?? []).map((row) => ({
        id: String(row.id),
        invitedEmail: String(row.invited_email),
        role: row.role as WorkspaceInvitationItem['role'],
        status: row.status as WorkspaceInvitationItem['status'],
        expiresAt: String(row.expires_at),
        createdAt: String(row.created_at),
      })),
      migrationRequired,
    };
  },

  async inviteWorkspaceMember(
    ownerUserId: string,
    email: string,
    role: WorkspaceInvitationItem['role']
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('workspace_invitations').insert({
      owner_user_id: ownerUserId,
      invited_email: email.trim().toLowerCase(),
      role,
      status: 'pending',
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async revokeInvitation(ownerUserId: string, invitationId: string) {
    const client = getSupabaseClient();
    if (!client) return;
    await client
      .from('workspace_invitations')
      .update({ status: 'revoked' })
      .eq('id', invitationId)
      .eq('owner_user_id', ownerUserId);
  },

  async updateMemberRole(
    ownerUserId: string,
    memberId: string,
    role: TeamRole
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client
      .from('workspace_members')
      .update({ role })
      .eq('id', memberId)
      .eq('owner_user_id', ownerUserId);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ---------------- PROFILE & SUPPORT ----------------
  async updateProfileAccount(
    userId: string,
    input: { fullName: string; roleTitle: string; timezone: string; language: string }
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error: authErr } = await client.auth.updateUser({
      data: { full_name: input.fullName.trim() },
    });
    if (authErr) return { ok: false, error: authErr.message };

    const { error: profErr } = await client
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        role_title: input.roleTitle.trim() || null,
        timezone: input.timezone,
        language: input.language,
      })
      .eq('id', userId);

    if (profErr && !isMissingTable(profErr.code)) {
      return { ok: false, error: profErr.message };
    }
    return { ok: true };
  },

  async updatePassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async submitAccountDeletionRequest(
    userId: string,
    reason: string
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };
    const { error } = await client.from('account_deletion_requests').insert({
      user_id: userId,
      reason: reason.trim() || null,
      status: 'pending_review',
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async submitSupportTicket(
    userId: string,
    input: {
      ticketType: 'support' | 'bug_report';
      subject: string;
      category: string;
      message: string;
    }
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured.' };

    const { error } = await client.from('support_tickets').insert({
      user_id: userId,
      ticket_type: input.ticketType,
      subject: input.subject.trim(),
      category: input.category,
      message: input.message.trim(),
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
};
