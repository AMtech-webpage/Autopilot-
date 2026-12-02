import type {
  AiProviderDefinition,
  AiTaskType,
  IntegrationCatalogItem,
  IntegrationCategory,
} from '@/src/types/integrations';

export const INTEGRATION_CATEGORIES: readonly IntegrationCategory[] = [
  'Google Workspace',
  'Social Media',
  'Productivity & Project Management',
  'File Storage',
  'Payment & Business Services',
  'AI Providers',
] as const;

export const AI_TASK_LABELS: Record<AiTaskType, { label: string; description: string }> = {
  classification: {
    label: 'Triage & Classification',
    description: 'Fast message tagging, priority scoring, and intent extraction.',
  },
  email_drafting: {
    label: 'Client Email Drafting',
    description: 'Context-aware replies queued for your approval before sending.',
  },
  complex_research: {
    label: 'Complex Reasoning & Research',
    description: 'Deep synthesis across client briefs, proposals, and multi-step plans.',
  },
  audio_transcription: {
    label: 'Audio & Meeting Transcription',
    description: 'Speech-to-text conversion and structured meeting summaries.',
  },
  document_analysis: {
    label: 'Document Analysis',
    description: 'Contract, PDF, and specification parsing with citation summaries.',
  },
  workflow_generation: {
    label: 'Workflow Blueprinting',
    description: 'Converting plain-English automation descriptions into structured steps.',
  },
};

export const AI_PROVIDER_DEFINITIONS: AiProviderDefinition[] = [
  {
    slug: 'gemini',
    name: 'Google Gemini',
    shortDescription:
      'Multimodal reasoning, long-context document analysis, email drafting, and fast triage.',
    capabilities: ['Text & Reasoning', 'Document Analysis', 'Workflow Generation', 'Multimodal'],
    models: [
      {
        id: 'gemini-2.5-flash',
        label: 'Gemini 2.5 Flash',
        contextWindow: '1M tokens',
        strengths: 'Fast general intelligence, drafting, classification, and workflow planning.',
        pricingTier: 'Free tier available',
      },
      {
        id: 'gemini-2.5-pro',
        label: 'Gemini 2.5 Pro',
        contextWindow: '1M tokens',
        strengths: 'Complex reasoning, multi-document synthesis, and strategic planning.',
        pricingTier: 'Pay-as-you-go',
      },
    ],
    pricingSummary:
      'Google AI Studio offers a free rate-limited tier for Flash models; higher throughput uses pay-as-you-go billing on your Google Cloud project.',
    setupSteps: [
      'Open Google AI Studio and create or select a project.',
      'Generate a Gemini API key from the API Keys console.',
      'Paste the key below—it is encrypted server-side via the Central AI Gateway and never stored in browser storage.',
    ],
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    keyFormatHint: 'AIza...',
  },
  {
    slug: 'openai',
    name: 'OpenAI',
    shortDescription:
      'General-purpose reasoning, structured JSON tool outputs, and transcription support.',
    capabilities: ['Text & Reasoning', 'Structured Workflows', 'Audio Transcription'],
    models: [
      {
        id: 'gpt-4o-mini',
        label: 'GPT-4o mini',
        contextWindow: '128K tokens',
        strengths: 'Low-cost classification, email summarisation, and rapid assistant actions.',
        pricingTier: 'Pay-as-you-go',
      },
      {
        id: 'gpt-4o',
        label: 'GPT-4o',
        contextWindow: '128K tokens',
        strengths: 'High-accuracy client communication drafting and nuanced reasoning.',
        pricingTier: 'Pay-as-you-go',
      },
    ],
    pricingSummary:
      'Pay-as-you-go per-token billing managed on your OpenAI platform account. Free trial credits depend on OpenAI account eligibility.',
    setupSteps: [
      'Sign in to platform.openai.com and verify billing limits.',
      'Create a project-scoped API key with minimal required permissions.',
      'Submit the key below to store an AES-GCM encrypted copy on the backend.',
    ],
    docsUrl: 'https://platform.openai.com/docs/overview',
    keyFormatHint: 'sk-proj-... or sk-...',
  },
  {
    slug: 'groq',
    name: 'Groq',
    shortDescription:
      'Ultra-low-latency inference for open-weight LLMs and Whisper audio transcription.',
    capabilities: ['Ultra-fast Triage', 'Audio Transcription (Whisper)', 'Text Generation'],
    models: [
      {
        id: 'llama-3.3-70b-versatile',
        label: 'Llama 3.3 70B Versatile',
        contextWindow: '128K tokens',
        strengths: 'High-speed reasoning, triage, and draft generation.',
        pricingTier: 'Free tier available',
      },
      {
        id: 'whisper-large-v3-turbo',
        label: 'Whisper Large v3 Turbo',
        contextWindow: 'Audio',
        strengths: 'Rapid multilingual speech-to-text transcription.',
        pricingTier: 'Free tier available',
      },
    ],
    pricingSummary:
      'GroqCloud provides a rate-limited free developer tier alongside paid on-demand usage tiers.',
    setupSteps: [
      'Sign in to console.groq.com.',
      'Generate an API key under API Keys.',
      'Save the key securely below to enable Groq in the Central AI Gateway.',
    ],
    docsUrl: 'https://console.groq.com/docs/overview',
    keyFormatHint: 'gsk_...',
  },
  {
    slug: 'anthropic',
    name: 'Anthropic Claude',
    shortDescription:
      'Careful writing style, contract review, and structured analysis for client deliverables.',
    capabilities: ['Long-form Writing', 'Document Analysis', 'Nuanced Editing'],
    models: [
      {
        id: 'claude-3-5-haiku-latest',
        label: 'Claude 3.5 Haiku',
        contextWindow: '200K tokens',
        strengths: 'Fast, concise summaries and client replies.',
        pricingTier: 'Pay-as-you-go',
      },
      {
        id: 'claude-3-7-sonnet-latest',
        label: 'Claude 3.7 Sonnet',
        contextWindow: '200K tokens',
        strengths: 'Deep document analysis, proposals, and technical writing.',
        pricingTier: 'Pay-as-you-go',
      },
    ],
    pricingSummary:
      'Pay-as-you-go API billing via Anthropic Console. Exact rates depend on your Anthropic workspace plan.',
    setupSteps: [
      'Open console.anthropic.com and create a workspace API key.',
      'Set monthly spend caps inside Anthropic Console as an added safeguard.',
      'Save the key below for server-side encrypted gateway routing.',
    ],
    docsUrl: 'https://docs.anthropic.com/',
    keyFormatHint: 'sk-ant-...',
  },
  {
    slug: 'deepgram',
    name: 'Deepgram',
    shortDescription:
      'Production speech-to-text transcription with speaker diarisation for client calls and meetings.',
    capabilities: ['Audio Transcription', 'Speaker Diarisation', 'Real-time Streaming'],
    models: [
      {
        id: 'nova-3',
        label: 'Deepgram Nova-3',
        contextWindow: 'Audio',
        strengths: 'High-accuracy meeting and voice-note transcription.',
        pricingTier: 'Pricing varies by account',
      },
    ],
    pricingSummary:
      'Deepgram includes starter promotional credits on eligible new accounts followed by per-minute audio billing.',
    setupSteps: [
      'Sign in to console.deepgram.com and create a project.',
      'Create a scoped API key for speech-to-text.',
      'Store the key securely below via the Central AI Gateway.',
    ],
    docsUrl: 'https://developers.deepgram.com/docs',
    keyFormatHint: 'Deepgram Project API Key',
  },
];

// Single canonical catalog — zero duplicate platform entries.
// Platforms spanning multiple domains (e.g., Google Drive) list multiple category tags.
export const INTEGRATIONS_CATALOG: IntegrationCatalogItem[] = [
  // Google Workspace (+ File Storage tag on Google Drive)
  {
    slug: 'gmail',
    name: 'Gmail',
    shortDescription:
      'Read inbound client emails, prepare draft replies for approval, and link threads to clients.',
    categories: ['Google Workspace'],
    connectionMode: 'oauth2',
    accountRequirements: [
      'Google account or Google Workspace business email.',
      'Official Google OAuth consent granting only requested Gmail scopes.',
    ],
    requestedPermissions: [
      'gmail.readonly — Read client threads for Unified Inbox triage',
      'gmail.compose — Create draft replies without auto-sending',
    ],
    capabilities: [
      {
        key: 'read_inbox',
        label: 'Sync inbound client threads',
        description: 'Surface client emails in Unified Inbox with AI summaries.',
        requiredScope: 'gmail.readonly',
      },
      {
        key: 'create_drafts',
        label: 'Prepare approval-gated drafts',
        description: 'Save AI reply drafts in Gmail; never sends without explicit user approval.',
        requiredScope: 'gmail.compose',
      },
    ],
    limitationsNote:
      'Google restricts production gmail.readonly and gmail.compose scopes to apps verified through Google OAuth App Verification.',
    requiresAppReview: true,
    docsUrl: 'https://developers.google.com/gmail/api/guides',
  },
  {
    slug: 'google_drive',
    name: 'Google Drive',
    shortDescription:
      'Monitor client asset folders, organise briefs, and connect deliverables to projects.',
    categories: ['Google Workspace', 'File Storage'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account or Google Workspace Drive access.'],
    requestedPermissions: [
      'drive.file — Access files and folders explicitly opened or created with AUTOPILOT AI',
      'drive.metadata.readonly — Monitor selected folder metadata for new briefs',
    ],
    capabilities: [
      {
        key: 'monitor_folders',
        label: 'Watch client folders for new files',
        description: 'Notify Project Manager AI when client briefs are uploaded.',
        requiredScope: 'drive.metadata.readonly',
      },
      {
        key: 'save_deliverables',
        label: 'File generated summaries and exports',
        description: 'Create organised project documents inside chosen folders.',
        requiredScope: 'drive.file',
      },
    ],
    limitationsNote:
      'Using drive.file limits access strictly to user-selected folders; broad drive.readonly requires Google restricted-scope security assessment.',
    requiresAppReview: true,
    docsUrl: 'https://developers.google.com/drive/api/guides/about-sdk',
  },
  {
    slug: 'google_calendar',
    name: 'Google Calendar',
    shortDescription:
      'Sync client kickoff calls, track deliverable deadlines, and detect scheduling conflicts.',
    categories: ['Google Workspace'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with Google Calendar enabled.'],
    requestedPermissions: [
      'calendar.readonly — Inspect availability and upcoming client meetings',
      'calendar.events — Create calendar reminders after user approval',
    ],
    capabilities: [
      {
        key: 'sync_deadlines',
        label: 'Display upcoming meetings & deadlines',
        description: 'Keep Dashboard and Notifications synced with scheduled client calls.',
        requiredScope: 'calendar.readonly',
      },
      {
        key: 'schedule_events',
        label: 'Create follow-up calendar holds',
        description: 'Draft meeting invites for client follow-ups.',
        requiredScope: 'calendar.events',
      },
    ],
    limitationsNote: 'Sensitive calendar scopes require standard Google OAuth consent screen verification for external users.',
    requiresAppReview: false,
    docsUrl: 'https://developers.google.com/calendar/api/guides/overview',
  },
  {
    slug: 'google_sheets',
    name: 'Google Sheets',
    shortDescription:
      'Export client pipelines, project trackers, and invoice logs into structured spreadsheets.',
    categories: ['Google Workspace'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with Google Sheets access.'],
    requestedPermissions: [
      'spreadsheets — Read and append rows to user-authorised tracker sheets',
    ],
    capabilities: [
      {
        key: 'append_rows',
        label: 'Log leads & project milestones',
        description: 'Append approved CRM updates to designated tracker spreadsheets.',
        requiredScope: 'spreadsheets',
      },
    ],
    limitationsNote: 'Requires Google OAuth verification for external production workspaces.',
    requiresAppReview: true,
    docsUrl: 'https://developers.google.com/sheets/api/guides/concepts',
  },
  {
    slug: 'google_docs',
    name: 'Google Docs',
    shortDescription:
      'Draft proposals, meeting notes, and client briefs into formatted Google Docs.',
    categories: ['Google Workspace'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with Google Docs access.'],
    requestedPermissions: [
      'documents — Create and update documents explicitly authorised by you',
    ],
    capabilities: [
      {
        key: 'draft_docs',
        label: 'Create structured proposals & briefs',
        description: 'Save AI-drafted proposals to Google Docs for manual review.',
        requiredScope: 'documents',
      },
    ],
    limitationsNote: 'Requires Google OAuth verification for external production workspaces.',
    requiresAppReview: true,
    docsUrl: 'https://developers.google.com/docs/api/how-tos/overview',
  },
  {
    slug: 'google_tasks',
    name: 'Google Tasks',
    shortDescription:
      'Sync to-do lists, deliverables, and action items directly with your Google Tasks lists.',
    categories: ['Google Workspace', 'Productivity & Project Management'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with Google Tasks enabled.'],
    requestedPermissions: [
      'tasks.readonly — Read task lists and pending action items',
      'tasks — Create, update, and complete tasks after confirmation',
    ],
    capabilities: [
      {
        key: 'sync_tasks',
        label: 'View & manage Google Tasks lists',
        description: 'Inspect and update action items directly from Projects & Tasks.',
        requiredScope: 'tasks',
      },
    ],
    limitationsNote: 'Works with personal @gmail.com and Google Workspace accounts via Google Sign-In.',
    requiresAppReview: false,
    docsUrl: 'https://developers.google.com/tasks',
  },
  {
    slug: 'google_chat',
    name: 'Google Chat',
    shortDescription:
      'Inspect Google Workspace Chat spaces and send team updates with explicit confirmation.',
    categories: ['Google Workspace'],
    connectionMode: 'oauth2',
    accountRequirements: [
      'Business or Enterprise Google Workspace account (consumer @gmail.com accounts are not supported by Google Chat API).',
      'Google Chat app configured in Google Cloud Console.',
    ],
    requestedPermissions: [
      'chat.spaces.readonly — List authorised Google Chat spaces',
      'chat.messages — Read and post approved messages inside spaces',
    ],
    capabilities: [
      {
        key: 'read_spaces',
        label: 'Read Google Chat spaces & messages',
        description: 'Surface Workspace team messages inside Unified Inbox.',
        requiredScope: 'chat.spaces.readonly',
      },
    ],
    limitationsNote:
      'Requires a Business/Enterprise Workspace account and a configured Chat app on Google Cloud Console.',
    requiresAppReview: false,
    docsUrl: 'https://developers.google.com/workspace/chat',
  },
  {
    slug: 'google_contacts',
    name: 'Google Contacts',
    shortDescription:
      'Import verified client names, emails, phone numbers, and organisations into Client CRM.',
    categories: ['Google Workspace'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with Google Contacts.'],
    requestedPermissions: [
      'contacts.readonly — Read your saved Google Contacts directory',
      'contacts — Create or update authorised contacts',
    ],
    capabilities: [
      {
        key: 'import_contacts',
        label: 'Import contacts to Client CRM',
        description: 'Bring selected Google Contacts into your private Supabase CRM.',
        requiredScope: 'contacts.readonly',
      },
    ],
    limitationsNote: 'Sensitive contacts scopes require Google verification for broad public distribution.',
    requiresAppReview: true,
    docsUrl: 'https://developers.google.com/people',
  },
  {
    slug: 'google_picker',
    name: 'Google Picker',
    shortDescription:
      'Launch the official Google Drive file selector modal to pick exact briefs and assets safely.',
    categories: ['Google Workspace', 'File Storage'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with Google Drive access.'],
    requestedPermissions: [
      'drive.file — Access files explicitly picked inside the Google Picker widget',
      'drive.metadata.readonly — View metadata for selected files',
    ],
    capabilities: [
      {
        key: 'pick_files',
        label: 'Select Drive files via official Picker UI',
        description: 'Attach specific Google Drive documents directly inside Files.',
        requiredScope: 'drive.file',
      },
    ],
    limitationsNote: 'Operates via the official browser Google Picker widget using your Google session token.',
    requiresAppReview: false,
    docsUrl: 'https://developers.google.com/workspace/drive/picker/guides/overview',
  },

  // Social Media
  {
    slug: 'instagram',
    name: 'Instagram',
    shortDescription:
      'Publish approved posts, track comment insights, and manage Business/Creator inbox replies.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: [
      'Instagram Professional (Business or Creator) account — personal accounts are not supported by Meta APIs.',
      'Linked to a Facebook Page you manage.',
    ],
    requestedPermissions: [
      'instagram_basic — Read profile and media metadata',
      'instagram_content_publish — Schedule and publish approved posts',
      'instagram_manage_comments — Surface comments for drafted replies',
    ],
    capabilities: [
      {
        key: 'publish_posts',
        label: 'Publish approved posts & carousels',
        description: 'Queue and publish scheduled media via official Instagram Graph API.',
        requiredScope: 'instagram_content_publish',
      },
      {
        key: 'read_comments',
        label: 'Triage post comments',
        description: 'Surface client questions in Unified Inbox without auto-replying.',
        requiredScope: 'instagram_manage_comments',
      },
    ],
    limitationsNote:
      'Meta App Review approval is mandatory before live publishing or comment access is available to external users.',
    requiresAppReview: true,
    docsUrl: 'https://developers.facebook.com/docs/instagram-platform',
  },
  {
    slug: 'facebook',
    name: 'Facebook',
    shortDescription:
      'Manage Facebook Page posts, page messages, and engagement reporting via Meta Graph API.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: [
      'Facebook Page with Admin or Editor permissions (personal profiles are unsupported).',
    ],
    requestedPermissions: [
      'pages_show_list — List authorised business Pages',
      'pages_manage_posts — Publish approved Page updates',
      'pages_messaging — Receive and draft replies to Page messages',
    ],
    capabilities: [
      {
        key: 'page_publishing',
        label: 'Schedule Facebook Page posts',
        description: 'Publish approved social copy and campaign links.',
        requiredScope: 'pages_manage_posts',
      },
      {
        key: 'page_inbox',
        label: 'Sync Page Messenger threads',
        description: 'Route incoming Page enquiries to Unified Inbox.',
        requiredScope: 'pages_messaging',
      },
    ],
    limitationsNote: 'Requires Meta Business Verification and App Review for production Page permissions.',
    requiresAppReview: true,
    docsUrl: 'https://developers.facebook.com/docs/pages-api',
  },
  {
    slug: 'whatsapp_business',
    name: 'WhatsApp Business',
    shortDescription:
      'Receive client WhatsApp messages and send approved template or session replies via Cloud API.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: [
      'Verified Meta Business Portfolio and WhatsApp Business Cloud API phone number.',
      'Personal WhatsApp consumer accounts cannot be connected via official APIs.',
    ],
    requestedPermissions: [
      'whatsapp_business_management — Inspect verified business phone numbers & templates',
      'whatsapp_business_messaging — Receive webhook messages and send approved replies',
    ],
    capabilities: [
      {
        key: 'receive_messages',
        label: 'Route client messages to Unified Inbox',
        description: 'Capture inbound WhatsApp enquiries with verified phone matching.',
        requiredScope: 'whatsapp_business_messaging',
      },
      {
        key: 'send_approved_replies',
        label: 'Send approved client replies',
        description: 'Deliver responses only after you click Approve.',
        requiredScope: 'whatsapp_business_messaging',
      },
    ],
    limitationsNote:
      'Meta enforces a 24-hour customer service window and requires approved message templates outside that window.',
    requiresAppReview: true,
    docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
  },
  {
    slug: 'tiktok',
    name: 'TikTok',
    shortDescription:
      'Schedule approved short-form video uploads and monitor creator performance metrics.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: ['TikTok account authorised via official TikTok Login Kit & Content Posting API.'],
    requestedPermissions: [
      'user.info.basic — Identify connected creator profile',
      'video.publish — Upload approved video drafts via Content Posting API',
    ],
    capabilities: [
      {
        key: 'upload_drafts',
        label: 'Send video drafts to TikTok inbox',
        description: 'Prepare scheduled videos for final review inside TikTok.',
        requiredScope: 'video.publish',
      },
    ],
    limitationsNote: 'Direct public posting requires TikTok API audit and approval; unapproved apps default to private/draft uploads.',
    requiresAppReview: true,
    docsUrl: 'https://developers.tiktok.com/doc/content-posting-api-get-started',
  },
  {
    slug: 'linkedin',
    name: 'LinkedIn',
    shortDescription:
      'Publish thought-leadership posts and company page updates with approval controls.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: ['LinkedIn personal profile or Company Page Admin role.'],
    requestedPermissions: [
      'openid profile — Identify authorised LinkedIn member',
      'w_member_social — Publish approved posts on your behalf',
    ],
    capabilities: [
      {
        key: 'share_posts',
        label: 'Publish approved LinkedIn posts',
        description: 'Post case studies and announcements after explicit sign-off.',
        requiredScope: 'w_member_social',
      },
    ],
    limitationsNote: 'Company Page analytics and organisation posting require LinkedIn Marketing Developer Platform approval.',
    requiresAppReview: true,
    docsUrl: 'https://learn.microsoft.com/en-us/linkedin/marketing/',
  },
  {
    slug: 'x_twitter',
    name: 'X',
    shortDescription:
      'Draft and publish approved posts and threads using official X OAuth 2.0 PKCE scopes.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: ['X developer app credentials configured on your backend with paid or free API tier limits.'],
    requestedPermissions: [
      'tweet.read — Read account post performance',
      'tweet.write — Publish approved posts',
      'users.read — Verify connected X handle',
    ],
    capabilities: [
      {
        key: 'publish_tweets',
        label: 'Publish approved X posts & threads',
        description: 'Post drafted threads only after user approval.',
        requiredScope: 'tweet.write',
      },
    ],
    limitationsNote: 'X API free tier permits write-only endpoints with monthly post caps; reading timelines requires Basic or Pro X API tier.',
    requiresAppReview: false,
    docsUrl: 'https://developer.x.com/en/docs/x-api',
  },
  {
    slug: 'youtube',
    name: 'YouTube',
    shortDescription:
      'Draft video descriptions, upload metadata, and summarise channel comments.',
    categories: ['Social Media'],
    connectionMode: 'oauth2',
    accountRequirements: ['Google account with an active YouTube channel.'],
    requestedPermissions: [
      'youtube.readonly — Read channel videos and comment threads',
      'youtube.upload — Update approved video metadata or upload drafts',
    ],
    capabilities: [
      {
        key: 'video_metadata',
        label: 'Prepare titles, chapters & descriptions',
        description: 'Generate SEO-structured metadata for upcoming uploads.',
        requiredScope: 'youtube.readonly',
      },
    ],
    limitationsNote: 'YouTube Data API enforces daily quota units and requires Google verification for upload scopes.',
    requiresAppReview: true,
    docsUrl: 'https://developers.google.com/youtube/v3',
  },
  {
    slug: 'telegram',
    name: 'Telegram',
    shortDescription:
      'Connect an official Telegram Bot webhook for instant client alerts and command routing.',
    categories: ['Social Media'],
    connectionMode: 'webhook',
    accountRequirements: ['Telegram Bot created via @BotFather with server-side Bot Token configured.'],
    requestedPermissions: [
      'Bot Webhook — Receive authorised group/channel updates and send approval notifications',
    ],
    capabilities: [
      {
        key: 'bot_notifications',
        label: 'Send workspace alerts to Telegram',
        description: 'Deliver deadline reminders and approval prompts to your private bot.',
        requiredScope: 'bot.webhook',
      },
    ],
    limitationsNote: 'Operates via official Telegram Bot API only; never signs into personal user MTProto sessions.',
    requiresAppReview: false,
    docsUrl: 'https://core.telegram.org/bots/api',
  },

  // Productivity & Project Management
  {
    slug: 'notion',
    name: 'Notion',
    shortDescription:
      'Sync client wikis, project databases, and AI-generated meeting notes into Notion pages.',
    categories: ['Productivity & Project Management'],
    connectionMode: 'oauth2',
    accountRequirements: ['Notion workspace where you hold permission to authorise integrations.'],
    requestedPermissions: [
      'Read content — Access pages and databases you explicitly share with AUTOPILOT AI',
      'Insert & update content — Write approved summaries and tasks',
    ],
    capabilities: [
      {
        key: 'sync_databases',
        label: 'Create tasks in Notion databases',
        description: 'Push approved action items and client notes into chosen Notion pages.',
        requiredScope: 'notion.write',
      },
    ],
    limitationsNote: 'Notion enforces page-level user selection during OAuth; unshared workspace pages remain inaccessible.',
    requiresAppReview: false,
    docsUrl: 'https://developers.notion.com/docs/authorization',
  },
  {
    slug: 'trello',
    name: 'Trello',
    shortDescription:
      'Turn client requests into Trello cards and track board movement automatically.',
    categories: ['Productivity & Project Management'],
    connectionMode: 'oauth2',
    accountRequirements: ['Trello account with workspace board access.'],
    requestedPermissions: [
      'read — View authorised Trello boards and lists',
      'write — Create and update cards after workflow approval',
    ],
    capabilities: [
      {
        key: 'create_cards',
        label: 'Create deliverable cards from enquiries',
        description: 'Convert approved emails into structured Trello cards.',
        requiredScope: 'trello.write',
      },
    ],
    limitationsNote: 'Requires Trello API key and OAuth callback domain registered on Atlassian Developer Console.',
    requiresAppReview: false,
    docsUrl: 'https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/',
  },
  {
    slug: 'slack',
    name: 'Slack',
    shortDescription:
      'Send workflow updates, receive approval prompts, and summarise authorised channel threads.',
    categories: ['Productivity & Project Management'],
    connectionMode: 'oauth2',
    accountRequirements: ['Slack workspace with permission to install or request apps.'],
    requestedPermissions: [
      'chat:write — Post approved digests and alerts to selected channels',
      'channels:read — List channels available for workflow routing',
    ],
    capabilities: [
      {
        key: 'channel_alerts',
        label: 'Post task & approval alerts',
        description: 'Notify your team in Slack when deliverables or approvals need attention.',
        requiredScope: 'chat:write',
      },
    ],
    limitationsNote: 'Workspace admins may restrict third-party app installs depending on Slack workspace policy.',
    requiresAppReview: false,
    docsUrl: 'https://api.slack.com/authentication/oauth-v2',
  },
  {
    slug: 'discord',
    name: 'Discord',
    shortDescription:
      'Connect community or agency Discord servers for project notifications and bot summaries.',
    categories: ['Productivity & Project Management'],
    connectionMode: 'oauth2',
    accountRequirements: ['Discord server Manage Server permission to authorise the app.'],
    requestedPermissions: [
      'bot / webhook.incoming — Post workspace notifications to chosen server channels',
    ],
    capabilities: [
      {
        key: 'server_notifications',
        label: 'Deliver project & automation updates',
        description: 'Send structured notifications to designated Discord channels.',
        requiredScope: 'webhook.incoming',
      },
    ],
    limitationsNote: 'Message content intents require Discord verification for bots operating across 100+ servers.',
    requiresAppReview: false,
    docsUrl: 'https://discord.com/developers/docs/topics/oauth2',
  },
  {
    slug: 'asana',
    name: 'Asana',
    shortDescription:
      'Synchronise client milestones, due dates, and assigned tasks with Asana projects.',
    categories: ['Productivity & Project Management'],
    connectionMode: 'oauth2',
    accountRequirements: ['Asana account with project access.'],
    requestedPermissions: [
      'default — Read authorised workspaces and create approved tasks',
    ],
    capabilities: [
      {
        key: 'sync_tasks',
        label: 'Sync Asana tasks & deadlines',
        description: 'Mirror project milestones between Asana and AUTOPILOT AI.',
        requiredScope: 'asana.default',
      },
    ],
    limitationsNote: 'Scoped to the workspaces selected by the authorising Asana user.',
    requiresAppReview: false,
    docsUrl: 'https://developers.asana.com/docs/oauth',
  },

  // File Storage (Google Drive already tagged above so zero duplication!)
  {
    slug: 'dropbox',
    name: 'Dropbox',
    shortDescription:
      'Monitor Dropbox client folders and store organised project deliverables.',
    categories: ['File Storage'],
    connectionMode: 'oauth2',
    accountRequirements: ['Dropbox personal or Business account.'],
    requestedPermissions: [
      'files.metadata.read — Detect newly uploaded client assets',
      'files.content.write — Save approved reports and summaries',
    ],
    capabilities: [
      {
        key: 'watch_dropbox',
        label: 'Watch shared client folders',
        description: 'Flag new briefs and trigger document analysis workflows.',
        requiredScope: 'files.metadata.read',
      },
    ],
    limitationsNote: 'Scoped OAuth tokens require refresh token rotation on the backend.',
    requiresAppReview: false,
    docsUrl: 'https://www.dropbox.com/developers/documentation/http/documentation',
  },
  {
    slug: 'onedrive',
    name: 'OneDrive',
    shortDescription:
      'Access authorised Microsoft OneDrive folders for client contracts, briefs, and files.',
    categories: ['File Storage'],
    connectionMode: 'oauth2',
    accountRequirements: ['Microsoft personal or Microsoft 365 Work/School account.'],
    requestedPermissions: [
      'Files.Read — Read files in authorised OneDrive directories',
      'offline_access — Maintain background sync without repeated logins',
    ],
    capabilities: [
      {
        key: 'read_onedrive',
        label: 'Index & summarise OneDrive briefs',
        description: 'Inspect newly shared documents for project tasks and deadlines.',
        requiredScope: 'Files.Read',
      },
    ],
    limitationsNote: 'Enterprise Microsoft Entra ID tenants may require admin consent.',
    requiresAppReview: false,
    docsUrl: 'https://learn.microsoft.com/en-us/onedrive/developer/',
  },

  // Payment & Business Services
  {
    slug: 'paystack',
    name: 'Paystack',
    shortDescription:
      'Verify subscription payments, track client invoices, and trigger onboarding on payment.',
    categories: ['Payment & Business Services'],
    connectionMode: 'api_key',
    accountRequirements: [
      'Verified Paystack Merchant account.',
      'Server-side PAYSTACK_SECRET_KEY configured on Supabase Edge Functions (never in browser).',
    ],
    requestedPermissions: [
      'Transaction verification & webhook events — Confirm successful payments server-side',
    ],
    capabilities: [
      {
        key: 'verify_checkout',
        label: 'Verify paid subscription & invoice webhooks',
        description: 'Activate plans or client onboarding workflows only after cryptographic confirmation.',
        requiredScope: 'paystack.webhook',
      },
    ],
    limitationsNote: 'Live charges require Paystack business KYC approval; test keys only process sandbox transactions.',
    requiresAppReview: false,
    docsUrl: 'https://paystack.com/docs/api/',
  },
  {
    slug: 'stripe',
    name: 'Stripe',
    shortDescription:
      'Connect Stripe via OAuth Connect to monitor invoice payments and client billing events.',
    categories: ['Payment & Business Services'],
    connectionMode: 'oauth2',
    accountRequirements: ['Active Stripe account authorised via Stripe Connect OAuth.'],
    requestedPermissions: [
      'read_only — Monitor invoice statuses and payment webhooks safely',
    ],
    capabilities: [
      {
        key: 'invoice_alerts',
        label: 'Notify on paid or overdue invoices',
        description: 'Alert Client Management AI when client invoices clear or fail.',
        requiredScope: 'stripe.read_only',
      },
    ],
    limitationsNote: 'Requires STRIPE_CONNECT_CLIENT_ID and STRIPE_SECRET_KEY configured on backend Edge Functions.',
    requiresAppReview: false,
    docsUrl: 'https://docs.stripe.com/connect',
  },

  // AI Providers (single canonical entry per provider linked to AI Provider Management)
  {
    slug: 'gemini',
    name: 'Google Gemini (AI Provider)',
    shortDescription: 'Multimodal reasoning, email drafting, document analysis, and workflow synthesis.',
    categories: ['AI Providers'],
    connectionMode: 'api_key',
    accountRequirements: ['Google AI Studio or Vertex AI API key encrypted server-side.'],
    requestedPermissions: ['Central AI Gateway — Encrypted server-side model execution'],
    capabilities: [
      {
        key: 'gateway_routing',
        label: 'Route workspace AI tasks via Gemini',
        description: 'Supports Flash (free tier available) and Pro models.',
        requiredScope: 'ai_gateway.gemini',
      },
    ],
    limitationsNote: 'Free tier enforces requests-per-minute limits; configure spending alerts in AI Usage & Cost.',
    requiresAppReview: false,
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    providerSlugRef: 'gemini',
  },
  {
    slug: 'openai',
    name: 'OpenAI (AI Provider)',
    shortDescription: 'GPT-4o and GPT-4o mini reasoning, drafting, and structured extraction.',
    categories: ['AI Providers'],
    connectionMode: 'api_key',
    accountRequirements: ['OpenAI Platform API key encrypted server-side.'],
    requestedPermissions: ['Central AI Gateway — Encrypted server-side model execution'],
    capabilities: [
      {
        key: 'gateway_routing',
        label: 'Route workspace AI tasks via OpenAI',
        description: 'Pay-as-you-go usage routed strictly according to your spending caps.',
        requiredScope: 'ai_gateway.openai',
      },
    ],
    limitationsNote: 'Requires active OpenAI API billing; never used as an unapproved paid fallback.',
    requiresAppReview: false,
    docsUrl: 'https://platform.openai.com/docs/overview',
    providerSlugRef: 'openai',
  },
  {
    slug: 'groq',
    name: 'Groq (AI Provider)',
    shortDescription: 'High-speed Llama inference and Whisper speech-to-text transcription.',
    categories: ['AI Providers'],
    connectionMode: 'api_key',
    accountRequirements: ['GroqCloud API key encrypted server-side.'],
    requestedPermissions: ['Central AI Gateway — Encrypted server-side model execution'],
    capabilities: [
      {
        key: 'gateway_routing',
        label: 'Fast triage & Whisper transcription',
        description: 'Supports Llama 3.3 70B and Whisper Large v3 Turbo.',
        requiredScope: 'ai_gateway.groq',
      },
    ],
    limitationsNote: 'Developer free tier applies token-per-minute rate limits.',
    requiresAppReview: false,
    docsUrl: 'https://console.groq.com/docs/overview',
    providerSlugRef: 'groq',
  },
  {
    slug: 'anthropic',
    name: 'Anthropic Claude (AI Provider)',
    shortDescription: 'Long-context proposal writing, contract analysis, and refined client replies.',
    categories: ['AI Providers'],
    connectionMode: 'api_key',
    accountRequirements: ['Anthropic Console API key encrypted server-side.'],
    requestedPermissions: ['Central AI Gateway — Encrypted server-side model execution'],
    capabilities: [
      {
        key: 'gateway_routing',
        label: 'Route long-form writing & review to Claude',
        description: 'Supports Claude 3.5 Haiku and Claude 3.7 Sonnet.',
        requiredScope: 'ai_gateway.anthropic',
      },
    ],
    limitationsNote: 'Pay-as-you-go Anthropic billing required.',
    requiresAppReview: false,
    docsUrl: 'https://docs.anthropic.com/',
    providerSlugRef: 'anthropic',
  },
  {
    slug: 'deepgram',
    name: 'Deepgram (AI Provider)',
    shortDescription: 'Meeting and voice-note transcription with speaker diarisation.',
    categories: ['AI Providers'],
    connectionMode: 'api_key',
    accountRequirements: ['Deepgram API key encrypted server-side.'],
    requestedPermissions: ['Central AI Gateway — Speech-to-text endpoint'],
    capabilities: [
      {
        key: 'gateway_routing',
        label: 'Transcribe meetings with speaker labels',
        description: 'Powered by Deepgram Nova-3.',
        requiredScope: 'ai_gateway.deepgram',
      },
    ],
    limitationsNote: 'Dedicated audio transcription provider; text prompts route to LLM providers.',
    requiresAppReview: false,
    docsUrl: 'https://developers.deepgram.com/docs',
    providerSlugRef: 'deepgram',
  },
];
