export type OnboardingRole =
  | 'freelancer'
  | 'developer'
  | 'content_creator'
  | 'remote_worker'
  | 'agency'
  | 'business_owner';

export interface OnboardingProfile {
  userId?: string;
  primaryUse: string[];
  primaryUseCustom: string;
  roleCategory: OnboardingRole;
  servicesProvided: string[];
  servicesCustom: string;
  currentApps: string[];
  currentAppsCustom: string;
  repetitiveTasks: string[];
  repetitiveTasksCustom: string;
  desiredResponsibilities: string[];
  desiredResponsibilitiesCustom: string;
  clientProjectVolume: string;
  productivityChallenges: string[];
  productivityChallengesCustom: string;
  recommendedAgents: string[];
  recommendedIntegrations: string[];
  skipped: boolean;
  completedAt: string | null;
}

export type ClientStatus = 'lead' | 'active' | 'retainer' | 'paused' | 'archived';

export interface ClientCommunication {
  id: string;
  clientId: string;
  channel: string;
  direction: 'inbound' | 'outbound';
  subject: string | null;
  summary: string;
  externalThreadRef: string | null;
  verifiedMatch: boolean;
  occurredAt: string;
}

export interface ClientRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  roleTitle: string;
  status: ClientStatus;
  preferredChannel: string;
  associatedProjects: string[];
  followUpDate: string | null;
  followUpNote: string;
  notes: string;
  lastContactAt: string | null;
  createdAt: string;
}

export type MarketplaceCategory =
  | 'All'
  | 'Featured'
  | 'Productivity'
  | 'Sales'
  | 'Marketing'
  | 'Research'
  | 'Customer Support'
  | 'Finance'
  | 'Developer';

export type AgentAvailability = 'operational' | 'requires_integration' | 'beta';

export interface MarketplaceAgent {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: Exclude<MarketplaceCategory, 'All' | 'Featured'>;
  featured: boolean;
  pricingCategory: 'Included in Free' | 'Starter+' | 'Pro+' | 'Business';
  availability: AgentAvailability;
  capabilities: string[];
  requiredIntegrations: string[];
  requiredPermissions: string[];
}

export interface InstalledAgentRecord {
  id: string;
  agentSlug: string;
  agentName: string;
  category: string;
  isActive: boolean;
  approvalMode: 'require_approval' | 'draft_only' | 'autonomous_low_risk';
  grantedPermissions: string[];
  lastRunAt: string | null;
}

export type WorkflowNodeKind = 'trigger' | 'condition' | 'ai_step' | 'action' | 'approval';

export interface WorkflowNodeItem {
  id: string;
  kind: WorkflowNodeKind;
  title: string;
  integrationSlug: string | null;
  detail: string;
  requiredPermission?: string;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  naturalLanguagePrompt: string;
  nodes: WorkflowNodeItem[];
  requiredIntegrations: string[];
  missingPermissions: string[];
  status: 'draft_pending_approval' | 'approved_active' | 'paused';
  approvedAt: string | null;
  createdAt: string;
}

export type FeatureRequestType =
  | 'ai_capability'
  | 'integration'
  | 'automation'
  | 'problem_report';

export type FeatureRequestStatus =
  | 'received'
  | 'under_review'
  | 'planned'
  | 'in_development'
  | 'testing'
  | 'released'
  | 'declined';

export interface FeatureRequestItem {
  id: string;
  userId: string;
  requestType: FeatureRequestType;
  title: string;
  description: string;
  attachmentName: string | null;
  attachmentSizeBytes: number | null;
  status: FeatureRequestStatus;
  isPublic: boolean;
  votesCount: number;
  hasVoted: boolean;
  createdAt: string;
}

export type NotificationCategory =
  | 'new_message'
  | 'automation_failure'
  | 'pending_approval'
  | 'upcoming_deadline'
  | 'integration_disconnected'
  | 'ai_credit_warning'
  | 'billing'
  | 'recommendation';

export interface WorkspaceNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  actionRoute: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferenceSettings {
  newMessage: boolean;
  automationFailure: boolean;
  pendingApproval: boolean;
  upcomingDeadline: boolean;
  integrationDisconnected: boolean;
  aiCreditWarning: boolean;
  billing: boolean;
  recommendation: boolean;
  emailDigestFrequency: 'realtime' | 'daily' | 'weekly' | 'off';
}

export type TeamRole = 'owner' | 'admin' | 'editor' | 'viewer' | 'member';

export interface WorkspaceMemberItem {
  id: string;
  workspaceName: string;
  memberEmail: string;
  memberName: string;
  role: TeamRole;
  permissions: {
    manage_clients: boolean;
    run_workflows: boolean;
    manage_integrations: boolean;
    manage_billing: boolean;
  };
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface WorkspaceInvitationItem {
  id: string;
  invitedEmail: string;
  role: Exclude<TeamRole, 'owner'>;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
  createdAt: string;
}
