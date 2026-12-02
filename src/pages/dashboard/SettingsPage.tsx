import { useState } from 'react';
import { Database, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { StageNoticeModal } from '@/src/components/shared/StageNoticeModal';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/src/components/ui';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDisclosure } from '@/src/hooks/useDisclosure';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (Eastern)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
];

export function SettingsPage() {
  useDocumentTitle('Settings');
  const { isBackendConfigured, configurationError, connectionCheck, verifyConnection } =
    useAuth();
  const modal = useDisclosure(false);

  const [workspaceLabel, setWorkspaceLabel] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);

  const handleVerifyConnection = async () => {
    setIsCheckingConnection(true);
    try {
      await verifyConnection();
    } finally {
      setIsCheckingConnection(false);
    }
  };

  const badgeVariant = connectionCheck
    ? connectionCheck.ok
      ? 'success'
      : 'danger'
    : isBackendConfigured
      ? 'success'
      : 'warning';

  const badgeLabel = connectionCheck
    ? connectionCheck.ok
      ? 'Connected'
      : connectionCheck.status.replace('_', ' ')
    : isBackendConfigured
      ? 'Configured'
      : 'Missing Config';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Workspace defaults, environment configuration, and Supabase integration readiness."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card padding="lg" className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Workspace Defaults</CardTitle>
              <CardDescription>
                Preference controls ready to bind to your organization record once backend persistence is enabled.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <Input
              label="Workspace display name"
              placeholder="Enter organization name"
              value={workspaceLabel}
              onChange={(e) => setWorkspaceLabel(e.target.value)}
              helperText="Not persisted yet—backend storage will be wired in the next stage."
            />

            <Select
              label="Default scheduling timezone"
              options={TIMEZONE_OPTIONS}
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            />
          </CardContent>

          <CardFooter>
            <span className="text-xs text-ink-muted">Local form state only</span>
            <Button variant="primary" size="sm" onClick={modal.open}>
              Save Preferences
            </Button>
          </CardFooter>
        </Card>

        <Card padding="lg">
          <CardHeader>
            <div>
              <CardTitle>Backend Readiness</CardTitle>
              <CardDescription>
                Environment and connection verification for Supabase.
              </CardDescription>
            </div>
            <Database className="h-5 w-5 text-accent" aria-hidden="true" />
          </CardHeader>

          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas p-3.5">
              <span className="text-ink-secondary">Supabase Client</span>
              <Badge variant={badgeVariant} icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                {badgeLabel}
              </Badge>
            </div>

            {configurationError ? (
              <p className="rounded-lg border border-status-warning/35 bg-status-warning/10 p-3 text-xs text-amber-200">
                {configurationError}
              </p>
            ) : null}

            {connectionCheck ? (
              <p
                className={`rounded-lg border p-3 text-xs ${
                  connectionCheck.ok
                    ? 'border-status-success/35 bg-status-success/10 text-emerald-200'
                    : 'border-status-danger/35 bg-status-danger/10 text-red-200'
                }`}
              >
                {connectionCheck.message}
              </p>
            ) : null}

            <div className="space-y-1.5 text-xs text-ink-secondary">
              <p className="font-medium text-ink">Supported client env keys:</p>
              <p className="font-mono text-ink-secondary">VITE_SUPABASE_URL</p>
              <p className="font-mono text-ink-secondary">
                VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY
              </p>
            </div>
          </CardContent>

          <CardFooter>
            <span className="text-xs text-ink-muted">Auth endpoint check</span>
            <Button
              variant="outline"
              size="sm"
              isLoading={isCheckingConnection}
              onClick={handleVerifyConnection}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Verify Connection
            </Button>
          </CardFooter>
        </Card>
      </div>

      <StageNoticeModal
        open={modal.isOpen}
        onClose={modal.close}
        title="Backend Persistence Not Connected"
        description="This stage does not simulate database writes."
        details="Workspace settings will persist to Supabase PostgreSQL once authentication and database schemas are connected in the next implementation stage."
      />
    </div>
  );
}
