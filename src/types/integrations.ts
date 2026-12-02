export type IntegrationCategory =
  | 'Google Workspace'
  | 'Social Media'
  | 'Productivity & Project Management'
  | 'File Storage'
  | 'Payment & Business Services'
  | 'AI Providers';

export type IntegrationStatus =
  | 'connected'
  | 'not_connected'
  | 'requires_configuration'
  | 'awaiting_approval'
  | 'permission_missing'
  | 'expired'
  | 'disconnected'
  | 'temporarily_unavailable';

export interface IntegrationCapability {
  key: string;
  label: string;
  description: string;
  requiredScope: string;
}

export interface IntegrationCatalogItem {
  slug: string;
  name: string;
  shortDescription: string;
  categories: IntegrationCategory[];
  connectionMode: 'oauth2' | 'api_key' | 'webhook';
  accountRequirements: string[];
  requestedPermissions: string[];
  capabilities: IntegrationCapability[];
  limitationsNote: string;
  requiresAppReview: boolean;
  docsUrl: string;
  providerSlugRef?: AiProviderSlug;
}

export interface IntegrationAccountState {
  platformSlug: string;
  accountLabel: string | null;
  status: IntegrationStatus;
  grantedScopes: string[];
  enabledCapabilities: string[];
  lastCheckedAt: string | null;
  lastError: string | null;
  consentAcceptedAt: string | null;
}

export type AiProviderSlug = 'gemini' | 'openai' | 'groq' | 'anthropic' | 'deepgram';

export type AiTaskType =
  | 'classification'
  | 'email_drafting'
  | 'complex_research'
  | 'audio_transcription'
  | 'document_analysis'
  | 'workflow_generation';

export interface AiModelOption {
  id: string;
  label: string;
  contextWindow: string;
  strengths: string;
  pricingTier: 'Free tier available' | 'Pay-as-you-go' | 'Pricing varies by account';
}

export interface AiProviderDefinition {
  slug: AiProviderSlug;
  name: string;
  shortDescription: string;
  capabilities: string[];
  models: AiModelOption[];
  pricingSummary: string;
  setupSteps: string[];
  docsUrl: string;
  keyFormatHint: string;
}

export interface AiProviderConfigState {
  providerSlug: AiProviderSlug;
  selectedModel: string;
  status:
    | 'connected'
    | 'not_configured'
    | 'requires_configuration'
    | 'invalid_key'
    | 'temporarily_unavailable';
  hasApiKey: boolean;
  keyFingerprint: string | null;
  isEnabled: boolean;
  allowAsFallback: boolean;
  taskRouting: Partial<Record<AiTaskType, boolean>>;
  lastVerifiedAt: string | null;
  lastError: string | null;
}

export interface AiUsageRecordItem {
  id: string;
  providerSlug: AiProviderSlug;
  modelId: string;
  taskType: AiTaskType;
  agentSlug: string | null;
  inputTokens: number;
  outputTokens: number;
  creditsConsumed: number;
  estimatedCostUsd: number;
  recordedAt: string;
}

export interface AiRequestLogItem {
  id: string;
  providerSlug: AiProviderSlug;
  modelId: string;
  taskType: AiTaskType;
  status: 'success' | 'rate_limited' | 'failed' | 'blocked_by_limit';
  latencyMs: number | null;
  usedFallback: boolean;
  errorMessage: string | null;
  createdAt: string;
}

export interface WorkspaceSpendingLimit {
  monthlyBudgetUsd: number;
  alertThresholdPercent: number;
  perAgentDailyCreditLimit: number;
  allowedProviders: AiProviderSlug[];
  allowPaidFallback: boolean;
  autoPauseOnLimit: boolean;
}
