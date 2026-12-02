import type { MarketplaceAgent, MarketplaceCategory } from '@/src/types/platform';

export const MARKETPLACE_CATEGORIES: readonly MarketplaceCategory[] = [
  'All',
  'Featured',
  'Productivity',
  'Sales',
  'Marketing',
  'Research',
  'Customer Support',
  'Finance',
  'Developer',
] as const;

export const MARKETPLACE_AGENTS: MarketplaceAgent[] = [
  {
    slug: 'executive-inbox-triage',
    name: 'Executive Inbox Triage AI',
    tagline: 'Prioritise client emails and queue approval-ready drafts.',
    description:
      'Analyses incoming threads from Gmail, separates urgent client requests from noise, and prepares concise replies tailored to your tone.',
    category: 'Productivity',
    featured: true,
    pricingCategory: 'Included in Free',
    availability: 'requires_integration',
    capabilities: [
      'Urgency & client classification',
      'Thread summarisation',
      'Approval-gated reply drafting',
    ],
    requiredIntegrations: ['gmail', 'gemini'],
    requiredPermissions: ['Read authorised Gmail threads', 'Create email drafts (never auto-sends)'],
  },
  {
    slug: 'client-follow-up-strategist',
    name: 'Pipeline Follow-Up AI',
    tagline: 'Keep warm proposals moving without manual reminders.',
    description:
      'Reviews stale proposals in Client CRM, drafts personalised check-in notes, and flags accounts with upcoming renewal or follow-up dates.',
    category: 'Sales',
    featured: true,
    pricingCategory: 'Starter+',
    availability: 'operational',
    capabilities: [
      'CRM stale-lead detection',
      'Proposal follow-up drafting',
      'Follow-up reminder scheduling',
    ],
    requiredIntegrations: ['gemini'],
    requiredPermissions: ['Read Client CRM records', 'Create follow-up notifications'],
  },
  {
    slug: 'social-content-repurposer',
    name: 'Content Repurposing Studio AI',
    tagline: 'Turn project wins and notes into channel-ready posts.',
    description:
      'Converts project milestones and rough notes into LinkedIn, X, and Instagram drafts aligned with your Social Publisher queue.',
    category: 'Marketing',
    featured: true,
    pricingCategory: 'Pro+',
    availability: 'requires_integration',
    capabilities: [
      'Multi-channel post adaptation',
      'Hook & CTA variants',
      'Approval queue scheduling',
    ],
    requiredIntegrations: ['linkedin', 'x_twitter'],
    requiredPermissions: ['Read project summaries', 'Queue posts for manual sign-off'],
  },
  {
    slug: 'market-brief-researcher',
    name: 'Competitor & Client Brief Researcher',
    tagline: 'Synthesise long client PDFs and discovery materials.',
    description:
      'Extracts scope constraints, target audience insights, and unanswered discovery questions from uploaded project briefs.',
    category: 'Research',
    featured: false,
    pricingCategory: 'Starter+',
    availability: 'operational',
    capabilities: [
      'Document requirement extraction',
      'Discovery question generation',
      'Risk & assumption highlighting',
    ],
    requiredIntegrations: ['google_drive', 'gemini'],
    requiredPermissions: ['Read selected project files', 'Save workspace summaries'],
  },
  {
    slug: 'support-escalation-coordinator',
    name: 'Client Support Triage AI',
    tagline: 'Categorise support enquiries and draft empathetic responses.',
    description:
      'Routes incoming support tickets by severity, matches known FAQ solutions, and prepares escalation notes for your team.',
    category: 'Customer Support',
    featured: false,
    pricingCategory: 'Pro+',
    availability: 'requires_integration',
    capabilities: [
      'Issue severity tagging',
      'Help-article matching',
      'Escalation summary drafting',
    ],
    requiredIntegrations: ['gmail', 'slack'],
    requiredPermissions: ['Read support inbox', 'Post internal Slack escalation alerts'],
  },
  {
    slug: 'invoice-reconciliation-assistant',
    name: 'Invoice & Retainer Watcher',
    tagline: 'Track paid retainers, overdue invoices, and billing alerts.',
    description:
      'Pairs Paystack or Stripe invoice status updates with your Client CRM so you never start a sprint on an unpaid milestone.',
    category: 'Finance',
    featured: true,
    pricingCategory: 'Pro+',
    availability: 'requires_integration',
    capabilities: [
      'Paid & overdue invoice alerts',
      'Polite payment reminder drafts',
      'Monthly retainer summary',
    ],
    requiredIntegrations: ['paystack', 'stripe'],
    requiredPermissions: ['Read billing & invoice webhooks', 'Create workspace billing alerts'],
  },
  {
    slug: 'release-notes-developer-ai',
    name: 'Sprint & Release Notes AI',
    tagline: 'Convert completed engineering tasks into clear client updates.',
    description:
      'Summarises completed tasks from Notion, Trello, or Asana into plain-English weekly progress reports ready to send to stakeholders.',
    category: 'Developer',
    featured: false,
    pricingCategory: 'Starter+',
    availability: 'requires_integration',
    capabilities: [
      'Technical-to-client translation',
      'Weekly sprint changelog drafting',
      'Blocker & dependency flagging',
    ],
    requiredIntegrations: ['notion', 'asana'],
    requiredPermissions: ['Read project task status', 'Prepare client update drafts'],
  },
];
