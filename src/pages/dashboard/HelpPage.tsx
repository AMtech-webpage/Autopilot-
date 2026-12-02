import { useState } from 'react';
import { BookOpen, ChevronDown, LifeBuoy, Send } from 'lucide-react';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Button, Card, Input, Select, Textarea } from '@/src/components/ui';
import { HELP_FAQS, HELP_GUIDES } from '@/src/constants/helpContent';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { workspaceDataService } from '@/src/services/workspaceData.service';

export function HelpPage() {
  useDocumentTitle('Help & Support');
  const { user } = useAuth();

  const [openFaqId, setOpenFaqId] = useState<string | null>(HELP_FAQS[0]?.id ?? null);
  const [ticketType, setTicketType] = useState<'support' | 'bug_report'>('support');
  const [category, setCategory] = useState('integrations');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmitTicket = async () => {
    if (!user?.id) {
      setFeedback('Sign in to submit a support or problem report ticket.');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setFeedback('Include both a subject and message describing how we can help.');
      return;
    }

    setIsSending(true);
    const res = await workspaceDataService.submitSupportTicket(user.id, {
      ticketType,
      subject,
      category,
      message,
    });
    setIsSending(false);

    if (!res.ok) {
      setFeedback(res.error ?? 'Could not submit ticket.');
      return;
    }
    setSubject('');
    setMessage('');
    setFeedback('Support ticket recorded in Supabase.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help & Support"
        description="Getting-started documentation, integration & automation guides, FAQs, and direct support reporting."
      />

      {/* Guides */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {HELP_GUIDES.map((guide) => (
          <Card key={guide.id} padding="lg" className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-accent">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>{guide.category}</span>
            </div>
            <h2 className="text-base font-semibold text-ink">{guide.title}</h2>
            <p className="text-xs leading-relaxed text-ink-secondary">{guide.summary}</p>
            <ol className="space-y-1.5 border-t border-line pt-3 text-xs text-ink-secondary list-decimal list-inside">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* FAQ */}
        <Card padding="lg" className="space-y-3 lg:col-span-7">
          <h2 className="text-base font-semibold text-ink">Frequently Asked Questions</h2>
          <div className="divide-y divide-line">
            {HELP_FAQS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-medium text-ink cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-ink-secondary transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                      {faq.answer}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Contact Support & Report Problem */}
        <Card padding="lg" className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <LifeBuoy className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">Contact Support / Report Problem</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Form type"
              options={[
                { value: 'support', label: 'Contact Support' },
                { value: 'bug_report', label: 'Report a Problem' },
              ]}
              value={ticketType}
              onChange={(e) => setTicketType(e.target.value as 'support' | 'bug_report')}
            />
            <Select
              label="Topic"
              options={[
                { value: 'integrations', label: 'Integrations & OAuth' },
                { value: 'ai_workforce', label: 'AI Providers & Gateway' },
                { value: 'automations', label: 'Automations & Workflows' },
                { value: 'billing', label: 'Billing & Credits' },
              ]}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          <Input
            label="Subject"
            placeholder="Brief summary of your question or issue"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          <Textarea
            label="Message"
            rows={4}
            placeholder="Share steps to reproduce, affected integration, or questions..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          {feedback ? (
            <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
              {feedback}
            </p>
          ) : null}

          <Button
            variant="primary"
            className="w-full"
            isLoading={isSending}
            onClick={handleSubmitTicket}
            leftIcon={<Send className="h-4 w-4" />}
          >
            Submit Ticket
          </Button>
        </Card>
      </div>
    </div>
  );
}
