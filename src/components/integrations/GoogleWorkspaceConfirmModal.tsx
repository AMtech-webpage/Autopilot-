import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '@/src/components/ui';

export interface PendingGoogleMutation {
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => Promise<void>;
}

interface Props {
  pending: PendingGoogleMutation | null;
  isRunning: boolean;
  onCancel: () => void;
  onExecute: () => Promise<void>;
}

export function GoogleWorkspaceConfirmModal({
  pending,
  isRunning,
  onCancel,
  onExecute,
}: Props) {
  if (!pending) return null;

  return (
    <Modal
      open={Boolean(pending)}
      onClose={onCancel}
      title={pending.title}
      description="Confirm this Google Workspace change before executing."
      size="md"
    >
      <div className="space-y-4 text-xs">
        <div className="flex items-start gap-2.5 rounded-xl border border-status-warning/35 bg-status-warning/10 p-3 text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="font-medium text-ink">{pending.description}</p>
            {pending.details && pending.details.length > 0 ? (
              <ul className="list-disc list-inside space-y-0.5 text-ink-secondary">
                {pending.details.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line pt-4">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isRunning}>
            Cancel
          </Button>
          <Button
            variant={pending.variant ?? 'primary'}
            size="sm"
            isLoading={isRunning}
            onClick={onExecute}
          >
            {pending.confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
