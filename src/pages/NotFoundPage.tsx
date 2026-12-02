import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, Heading, Text } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <Card padding="lg" className="max-w-md w-full text-center space-y-5">
        <p className="font-mono text-sm text-accent">404</p>
        <Heading as="h1" scale="title">
          Route not found
        </Heading>
        <Text size="sm" tone="secondary">
          The requested path does not exist in the AUTOPILOT AI workspace router.
        </Text>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to={ROUTES.HOME}>
            <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Home
            </Button>
          </Link>
          <Link to={ROUTES.DASHBOARD}>
            <Button variant="primary">Open Dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
