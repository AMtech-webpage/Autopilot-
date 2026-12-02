import { Button, Modal } from '@/src/components/ui';
import { BRAND } from '@/src/constants/brand';

export type LegalDocumentType = 'terms' | 'privacy' | null;

interface LegalSummaryModalProps {
  documentType: LegalDocumentType;
  onClose: () => void;
}

export function LegalSummaryModal({ documentType, onClose }: LegalSummaryModalProps) {
  const isTerms = documentType === 'terms';

  return (
    <Modal
      open={Boolean(documentType)}
      onClose={onClose}
      title={isTerms ? 'Terms of Service Summary' : 'Privacy Policy Summary'}
      description={`${BRAND.name} account governance and workspace data handling.`}
      size="md"
      footer={
        <Button size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {isTerms ? (
        <div className="space-y-3 text-sm text-ink-secondary leading-relaxed">
          <p>
            By creating a {BRAND.name} account, you agree to operate your workspace in compliance
            with applicable laws and ensure you have authorization for any client data or
            third-party accounts you connect.
          </p>
          <p>
            You retain ownership of your workspace content, client records, and approved outputs.
            Automated actions and assistant drafts remain configurable and subject to your approval
            policies.
          </p>
          <p>
            You are responsible for safeguarding access to your credentials and workspace member
            invitations.
          </p>
        </div>
      ) : (
        <div className="space-y-3 text-sm text-ink-secondary leading-relaxed">
          <p>
            {BRAND.name} collects only the account information needed to authenticate your session,
            provision your workspace, and support connected operational workflows.
          </p>
          <p>
            Authentication credentials are managed directly by Supabase Auth. Passwords are never
            stored in plaintext or saved in browser local storage.
          </p>
          <p>
            You can manage session access, connected integrations, and workspace preferences at any
            time from your dashboard settings once authenticated.
          </p>
        </div>
      )}
    </Modal>
  );
}
