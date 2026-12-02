import { Info } from 'lucide-react';
import { Button, Modal } from '@/src/components/ui';

interface StageNoticeModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  details: string;
}

export function StageNoticeModal({
  open,
  onClose,
  title,
  description,
  details,
}: StageNoticeModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <Button variant="primary" onClick={onClose}>
          Understood
        </Button>
      }
    >
      <div className="flex items-start gap-3 rounded-lg border border-line bg-canvas p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-ink-secondary">{details}</p>
      </div>
    </Modal>
  );
}
