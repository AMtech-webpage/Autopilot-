import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { StageNoticeModal } from '@/src/components/shared/StageNoticeModal';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useDisclosure } from '@/src/hooks/useDisclosure';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export interface PlannedCapability {
  title: string;
  description: string;
  readiness: string;
}

interface ModulePlaceholderProps {
  title: string;
  description: string;
  icon: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  actionLabel: string;
  modalDetails: string;
  plannedCapabilities: PlannedCapability[];
}

export function ModulePlaceholder({
  title,
  description,
  icon,
  emptyTitle,
  emptyDescription,
  actionLabel,
  modalDetails,
  plannedCapabilities,
}: ModulePlaceholderProps) {
  useDocumentTitle(title);
  const noticeModal = useDisclosure(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        action={
          <Button variant="primary" size="sm" onClick={noticeModal.open}>
            {actionLabel}
          </Button>
        }
      />

      <EmptyState
        icon={icon}
        title={emptyTitle}
        description={emptyDescription}
        secondaryNote="Connect your preferred accounts in Integrations or configure your preferences to populate live workspace items."
        action={
          <Link to={ROUTES.DASHBOARD}>
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Back to Overview
            </Button>
          </Link>
        }
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">Capabilities</h2>
          <Badge variant="info">Workspace Module</Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {plannedCapabilities.map((item) => (
            <Card key={item.title} padding="md">
              <CardHeader>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{item.description}</CardDescription>
                <p className="mt-4 text-xs font-medium text-accent">{item.readiness}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <StageNoticeModal
        open={noticeModal.isOpen}
        onClose={noticeModal.close}
        title={`${title} Setup`}
        description="Ready for connected workspace accounts."
        details={modalDetails}
      />
    </div>
  );
}
