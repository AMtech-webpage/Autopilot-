import {
  Bot,
  Calendar,
  CheckSquare,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  FolderSearch,
  HardDrive,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  Users,
  Video,
  Workflow,
} from 'lucide-react';

const MONOGRAMS: Record<string, string> = {
  instagram: 'IG',
  facebook: 'FB',
  tiktok: 'TT',
  linkedin: 'in',
  x_twitter: 'X',
  notion: 'N',
  trello: 'TR',
  slack: 'SL',
  discord: 'DC',
  asana: 'AS',
  dropbox: 'DB',
  onedrive: 'OD',
  paystack: 'PS',
  stripe: 'ST',
  gemini: 'GM',
  openai: 'OA',
  groq: 'GQ',
  anthropic: 'CL',
  deepgram: 'DG',
};

export function PlatformLogo({ slug, name }: { slug: string; name: string }) {
  const monogram = MONOGRAMS[slug];

  const renderIcon = () => {
    if (slug === 'gmail') return <Mail className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_drive') return <HardDrive className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_calendar') return <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_tasks') return <CheckSquare className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_chat') return <MessageSquare className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_contacts') return <Users className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_picker') return <FolderSearch className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_sheets') return <FileSpreadsheet className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'google_docs') return <FileText className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'whatsapp_business') return <MessageCircle className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'youtube') return <Video className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'telegram') return <Send className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'dropbox' || slug === 'onedrive') return <FolderOpen className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'paystack' || slug === 'stripe') return <CreditCard className="h-4 w-4 text-accent" aria-hidden="true" />;
    if (slug === 'gemini' || slug === 'openai' || slug === 'groq' || slug === 'anthropic' || slug === 'deepgram') {
      return <Bot className="h-4 w-4 text-accent" aria-hidden="true" />;
    }
    if (slug === 'notion' || slug === 'trello' || slug === 'asana') {
      return <Workflow className="h-4 w-4 text-accent" aria-hidden="true" />;
    }
    if (monogram) {
      return <span className="font-mono text-xs font-bold tracking-tight text-ink">{monogram}</span>;
    }
    return <Share2 className="h-4 w-4 text-accent" aria-hidden="true" />;
  };

  return (
    <div
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-canvas"
      aria-label={`${name} icon`}
    >
      {monogram && !['gmail', 'google_drive', 'google_calendar', 'google_sheets', 'google_docs', 'whatsapp_business', 'youtube', 'telegram', 'paystack', 'stripe', 'gemini', 'openai', 'groq', 'anthropic', 'deepgram'].includes(slug) ? (
        <span className="font-mono text-xs font-bold tracking-tight text-accent-soft">
          {monogram}
        </span>
      ) : (
        renderIcon()
      )}
    </div>
  );
}
