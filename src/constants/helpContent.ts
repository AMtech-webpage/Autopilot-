export interface HelpGuideItem {
  id: string;
  category: 'Getting Started' | 'Integrations' | 'Automations' | 'AI Workforce';
  title: string;
  summary: string;
  steps: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const HELP_GUIDES: HelpGuideItem[] = [
  {
    id: 'guide-onboarding',
    category: 'Getting Started',
    title: 'Personalise your AUTOPILOT AI workspace',
    summary:
      'Configure your role, active tools, and repetitive workflows so dashboard recommendations reflect how you work.',
    steps: [
      'Open Onboarding from your profile or visit /onboarding anytime to update preferences.',
      'Select your role, services, and primary productivity bottlenecks.',
      'Review suggested AI assistants and integrations on your Dashboard Overview.',
    ],
  },
  {
    id: 'guide-integrations',
    category: 'Integrations',
    title: 'Connect Gmail, Google Drive, or Social channels safely',
    summary:
      'All connections use official OAuth 2.0 consent or encrypted server-side API keys—never personal passwords.',
    steps: [
      'Open Integrations Centre and pick the platform you want to link.',
      'Review the account requirements, requested scopes, and platform limitations.',
      'Accept explicit consent and complete OAuth authorisation; toggle individual capabilities afterwards.',
    ],
  },
  {
    id: 'guide-workflows',
    category: 'Automations',
    title: 'Build approval-gated workflows from plain English',
    summary:
      'Use Workflow Builder to convert natural-language instructions into structured trigger and action nodes.',
    steps: [
      'Describe your desired automation inside Workflow Builder (for example: "When a new client emails, create a CRM card and prepare a reply").',
      'Inspect the generated trigger, AI step, and missing integration permissions.',
      'Explicitly approve the workflow before enabling execution.',
    ],
  },
  {
    id: 'guide-ai-gateway',
    category: 'AI Workforce',
    title: 'Configure AI Providers and set spending limits',
    summary:
      'Route tasks across Gemini, OpenAI, Groq, Claude, or Deepgram while keeping monthly AI expenditure capped.',
    steps: [
      'Open Integrations -> AI Providers and choose a provider such as Google Gemini or Groq.',
      'Save your API key—it is encrypted via AES-256-GCM on the Supabase Edge Function.',
      'Configure monthly USD limits, alert thresholds, and auto-pause rules under AI Usage & Cost.',
    ],
  },
];

export const HELP_FAQS: FaqItem[] = [
  {
    id: 'faq-passwords',
    question: 'Does AUTOPILOT AI ever ask for my Instagram, TikTok, or Gmail password?',
    answer:
      'No. AUTOPILOT AI only uses official OAuth 2.0 authorisation screens or official merchant/developer API keys encrypted on our backend. Never enter personal social passwords into any third-party form.',
  },
  {
    id: 'faq-fallback',
    question: 'Will AUTOPILOT AI silently switch me to a paid AI model if my free quota runs out?',
    answer:
      'No. The Central AI Gateway respects your allowed providers and "Allow paid fallback" preference. If a limit or quota is reached without an approved fallback, execution pauses and notifies you.',
  },
  {
    id: 'faq-app-review',
    question: 'Why do some social or Google integrations show "Requires Configuration" or "App Review Required"?',
    answer:
      'Platforms like Meta (Instagram, Facebook, WhatsApp Business), TikTok, LinkedIn, and Google restricted scopes require registered developer app credentials and external platform review before live OAuth connections can complete.',
  },
  {
    id: 'faq-crm-merge',
    question: 'How does Client CRM link messages across email and messaging apps?',
    answer:
      'AUTOPILOT AI only links conversations when a verified email address or external account identifier matches, or when you manually link a conversation—it never merges profiles by guessing similar names.',
  },
];
