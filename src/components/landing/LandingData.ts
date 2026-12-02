import {
  Bot,
  Briefcase,
  Building2,
  Calendar,
  Code2,
  FileSearch,
  FileText,
  FolderKanban,
  HardDrive,
  Inbox,
  Landmark,
  Laptop,
  Lightbulb,
  Mail,
  Megaphone,
  MessageSquare,
  PlaySquare,
  Send,
  Share2,
  Sparkles,
  UserCheck,
  Users,
  Video,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export const PLATFORM_FEATURES: FeatureItem[] = [
  {
    id: 'ai-workforce',
    title: 'AI Workforce',
    description:
      'Specialised AI assistants for everyday work, tailored to handle emails, tasks, client updates, and admin.',
    icon: Bot,
  },
  {
    id: 'unified-inbox',
    title: 'Unified Inbox',
    description:
      'Manage supported communications from one place so important client replies never get buried across apps.',
    icon: Inbox,
  },
  {
    id: 'smart-automations',
    title: 'Smart Automations',
    description:
      'Automate recurring digital tasks and routine handoffs while keeping approval controls in your hands.',
    icon: Workflow,
  },
  {
    id: 'client-management',
    title: 'Client Management',
    description:
      'Organise enquiries, relationships, notes, and follow-ups in one clear view for every client.',
    icon: Users,
  },
  {
    id: 'project-management',
    title: 'Project Management',
    description:
      'Track projects, deadlines, and deliverables so nothing slips between client conversations and delivery.',
    icon: FolderKanban,
  },
  {
    id: 'social-media',
    title: 'Social Media Management',
    description:
      'Manage supported social accounts and publishing schedules without switching between multiple dashboards.',
    icon: Share2,
  },
  {
    id: 'file-monitoring',
    title: 'File Monitoring',
    description:
      'Monitor selected folders for new files, briefs, or receipts and trigger organised follow-up actions.',
    icon: HardDrive,
  },
  {
    id: 'autopilot-insights',
    title: 'AUTOPILOT INSIGHTS',
    description:
      'Receive AI recommendations for improvement based on the patterns and workload in your workspace.',
    icon: Lightbulb,
  },
  {
    id: 'finance-management',
    title: 'Finance Management',
    description:
      'Organise invoices, expenses, and payment records so your financial admin stays clear and up to date.',
    icon: Landmark,
  },
];

export interface AssistantRole {
  id: string;
  name: string;
  specialty: string;
  capabilities: string[];
  approvalDefault: string;
  icon: LucideIcon;
}

export const AI_WORKFORCE_ROLES: AssistantRole[] = [
  {
    id: 'email-assistant',
    name: 'Email Assistant',
    specialty: 'Sorts incoming messages, highlights priorities, and prepares clear reply drafts.',
    capabilities: ['Inbox sorting & summaries', 'Follow-up reminders', 'Ready-to-review reply drafts'],
    approvalDefault: 'Draft-first · Waits for your confirmation before sending',
    icon: Mail,
  },
  {
    id: 'client-management-ai',
    name: 'Client Management AI',
    specialty: 'Keeps client enquiries, onboarding steps, and check-ins organised.',
    capabilities: ['Client activity summaries', 'Follow-up scheduling', 'Onboarding checklists'],
    approvalDefault: 'Requests review before sending client messages',
    icon: UserCheck,
  },
  {
    id: 'project-manager-ai',
    name: 'Project Manager AI',
    specialty: 'Tracks deliverables, flags upcoming deadlines, and spots stalled work early.',
    capabilities: ['Deadline tracking', 'Overdue task alerts', 'Weekly progress summaries'],
    approvalDefault: 'Keeps internal boards updated · Flags deadline changes',
    icon: FolderKanban,
  },
  {
    id: 'marketing-ai',
    name: 'Marketing AI',
    specialty: 'Helps plan campaigns, organise launch checklists, and keep messaging consistent.',
    capabilities: ['Campaign outlines', 'Audience messaging ideas', 'Launch task lists'],
    approvalDefault: 'Requires your approval before publishing campaigns',
    icon: Megaphone,
  },
  {
    id: 'social-media-ai',
    name: 'Social Media AI',
    specialty: 'Prepares channel-ready posts, organises your calendar, and summarises engagement.',
    capabilities: ['Content calendar planning', 'Channel post formatting', 'Performance summaries'],
    approvalDefault: 'Always waits for your sign-off before posting',
    icon: Share2,
  },
  {
    id: 'finance-assistant',
    name: 'Finance Assistant',
    specialty: 'Keeps invoices, receipts, and recurring expenses neatly categorised.',
    capabilities: ['Invoice tracking', 'Expense organisation', 'Monthly financial summaries'],
    approvalDefault: 'Organises and drafts only · Never moves funds',
    icon: Landmark,
  },
  {
    id: 'research-assistant',
    name: 'Research Assistant',
    specialty: 'Gathers background information, compares options, and prepares concise briefs.',
    capabilities: ['Topic summaries', 'Option comparisons', 'Structured research notes'],
    approvalDefault: 'Saves structured notes directly to your workspace',
    icon: FileSearch,
  },
  {
    id: 'document-assistant',
    name: 'Document Assistant',
    specialty: 'Helps prepare proposals, guides, and clean summaries from your files.',
    capabilities: ['Proposal drafting', 'Document summaries', 'Folder organisation'],
    approvalDefault: 'Saves new drafts for your review',
    icon: FileText,
  },
];

export interface AudienceProfile {
  id: string;
  title: string;
  value: string;
  outcomes: string[];
  icon: LucideIcon;
}

export const AUDIENCE_PROFILES: AudienceProfile[] = [
  {
    id: 'freelancers',
    title: 'Freelancers',
    value:
      'Spend less time chasing emails, proposals, and invoices so you can focus on paid client work.',
    outcomes: ['Faster client follow-ups', 'Clear project and payment tracking'],
    icon: Briefcase,
  },
  {
    id: 'developers',
    title: 'Developers',
    value:
      'Offload client updates, documentation drafts, and routine admin tasks without breaking your focus.',
    outcomes: ['Automated progress updates', 'Organised client requests and notes'],
    icon: Code2,
  },
  {
    id: 'content-creators',
    title: 'Content Creators',
    value:
      'Keep brand enquiries, publishing schedules, and media folders organised in one calm studio space.',
    outcomes: ['Consistent posting schedules', 'Clear sponsorship tracking'],
    icon: Video,
  },
  {
    id: 'remote-workers',
    title: 'Remote Workers',
    value:
      'Stay on top of daily messages, shared files, and priorities across time zones without constant tab switching.',
    outcomes: ['Clear daily priorities', 'Fewer missed messages and deadlines'],
    icon: Laptop,
  },
  {
    id: 'digital-agencies',
    title: 'Digital Agencies',
    value:
      'Standardise client onboarding, recurring updates, and team delivery across multiple client accounts.',
    outcomes: ['Consistent client workflows', 'Shared visibility across projects'],
    icon: Sparkles,
  },
  {
    id: 'businesses',
    title: 'Businesses',
    value:
      'Bring client communications, operations, projects, and financial records together with clear approval controls.',
    outcomes: ['Approval-first automation', 'One workspace for core operations'],
    icon: Building2,
  },
];

export interface InsightExample {
  id: string;
  category: string;
  title: string;
  observation: string;
  recommendedAction: string;
}

export const AUTOPILOT_INSIGHTS: InsightExample[] = [
  {
    id: 'response-times',
    category: 'Client Communication',
    title: 'Respond to client enquiries faster',
    observation:
      'Notice when high-priority client messages are waiting longer than usual during busy afternoons.',
    recommendedAction:
      'Turn on Email Assistant reply drafts for key clients so responses are ready for a quick review.',
  },
  {
    id: 'overdue-tasks',
    category: 'Project Delivery',
    title: 'Spot overdue tasks before deadlines slip',
    observation:
      'Highlight project deliverables that are blocked waiting on updated client files or feedback.',
    recommendedAction:
      'Automatically alert Project Manager AI when new files arrive so next steps stay on track.',
  },
  {
    id: 'repetitive-work',
    category: 'Time Savings',
    title: 'Find repetitive tasks worth automating',
    observation:
      'Identify recurring updates, reminders, and folder setups you repeat manually every week.',
    recommendedAction:
      'Convert repeated weekly updates into a scheduled workflow that waits for your final sign-off.',
  },
  {
    id: 'content-performance',
    category: 'Content Planning',
    title: 'Improve content consistency and reach',
    observation:
      'See which topics and publishing times perform best across your connected social channels.',
    recommendedAction:
      'Ask Social Media AI to adapt your top project wins into scheduled posts for the week ahead.',
  },
];

export interface HowItWorksStep {
  step: string;
  title: string;
  description: string;
}

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    step: '01',
    title: 'Create your account',
    description:
      'Sign up in minutes and set up your personal or team workspace.',
  },
  {
    step: '02',
    title: 'Tell AUTOPILOT AI about your work',
    description:
      'Share your role, priorities, and day-to-day workflows so your workspace fits how you operate.',
  },
  {
    step: '03',
    title: 'Connect your preferred tools',
    description:
      'Link the supported email, calendar, storage, and social accounts you already rely on.',
  },
  {
    step: '04',
    title: 'Configure your AI workforce',
    description:
      'Choose the specialised assistants you want and decide where your approval is required.',
  },
  {
    step: '05',
    title: 'Automate your everyday operations',
    description:
      'Let routine coordination run smoothly in the background while you focus on meaningful work.',
  },
];

export interface IntegrationItem {
  name: string;
  category: string;
  icon: LucideIcon;
}

export const PLATFORM_INTEGRATIONS: IntegrationItem[] = [
  { name: 'Gmail', category: 'Email & Communications', icon: Mail },
  { name: 'Google Drive', category: 'Cloud Files & Folders', icon: HardDrive },
  { name: 'Google Calendar', category: 'Calendars & Scheduling', icon: Calendar },
  { name: 'WhatsApp Business', category: 'Client Messaging', icon: MessageSquare },
  { name: 'Instagram', category: 'Social Publishing', icon: Share2 },
  { name: 'Facebook', category: 'Social & Pages', icon: Users },
  { name: 'LinkedIn', category: 'Professional Network', icon: Briefcase },
  { name: 'TikTok', category: 'Short-Form Video', icon: Video },
  { name: 'YouTube', category: 'Video Channels', icon: PlaySquare },
  { name: 'Telegram', category: 'Instant Notifications', icon: Send },
];

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  monthlyPrice: string;
  annualPrice: string;
  description: string;
  features: string[];
  ctaLabel: string;
  highlighted?: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free',
    audience: 'For getting started',
    monthlyPrice: '$0',
    annualPrice: '$0',
    description: 'Explore the workspace, organise projects, and try starter AI assistants.',
    features: [
      '1 user seat',
      'Up to 2 AI assistants',
      'Starter monthly automation allowance',
      'Core inbox and project organisation',
    ],
    ctaLabel: 'Get Started Free',
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For freelancers & solo creators',
    monthlyPrice: '$29',
    annualPrice: '$24',
    description: 'Automate daily client follow-ups, inbox sorting, and file monitoring.',
    features: [
      '1 user seat',
      'Up to 5 specialised AI assistants',
      'Expanded monthly automations',
      'Email, Calendar & Cloud File connections',
    ],
    ctaLabel: 'Start with Starter',
  },
  {
    id: 'business',
    name: 'Business',
    audience: 'For agencies & growing teams',
    monthlyPrice: '$79',
    annualPrice: '$64',
    description: 'Coordinate team workflows, unlock all assistants, and review approval queues.',
    features: [
      'Up to 10 team seats',
      'All 8 specialised AI assistants',
      'High-volume team automations',
      'Approval workflows & AUTOPILOT INSIGHTS',
    ],
    ctaLabel: 'Choose Business',
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    audience: 'For larger organisations',
    monthlyPrice: 'Custom',
    annualPrice: 'Custom',
    description: 'Tailored team permissions, custom integrations, and dedicated onboarding support.',
    features: [
      'Flexible team seats and workspaces',
      'Custom assistant rules & controls',
      'Tailored tool integrations',
      'Dedicated onboarding support',
    ],
    ctaLabel: 'Contact for Enterprise',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-it-does',
    question: 'What does AUTOPILOT AI do?',
    answer:
      'AUTOPILOT AI brings your client communications, projects, files, invoices, social channels, and specialised AI assistants into one central workspace so you can spend less time switching between tools.',
  },
  {
    id: 'who-can-use',
    question: 'Who can use AUTOPILOT AI?',
    answer:
      'AUTOPILOT AI is built for freelancers, developers, content creators, remote workers, digital agencies, and businesses that want a simpler way to manage everyday digital operations.',
  },
  {
    id: 'how-agents-work',
    question: 'How do the AI assistants work?',
    answer:
      'Instead of relying on one generic chat window, you choose specialised assistants—such as Email Assistant, Project Manager AI, or Finance Assistant—and set clear rules for what they draft, organise, or escalate to you.',
  },
  {
    id: 'how-integrations-work',
    question: 'How do integrations work?',
    answer:
      'You connect your supported tools using official account sign-in and permission prompts. What each integration can read or automate depends on the official capabilities offered by that platform and the access you grant.',
  },
  {
    id: 'data-privacy',
    question: 'How is my data privacy protected?',
    answer:
      'Your workspace data stays private to your account and authorised team members. AUTOPILOT AI only accesses the tools and folders you explicitly connect, and you can revoke access whenever you choose.',
  },
  {
    id: 'pricing-subscriptions',
    question: 'How do pricing and subscriptions work?',
    answer:
      'You can begin on the Free plan to explore the workspace and upgrade to Starter, Business, or Enterprise as your team or automation needs grow. Prices displayed are configurable placeholders.',
  },
  {
    id: 'automation-permissions',
    question: 'Can I require approval before automations send or publish anything?',
    answer:
      'Yes. You stay in control of your workforce. Sensitive actions—such as sending client replies, publishing social posts, or updating payment records—can be set to wait for your approval before going out.',
  },
];
