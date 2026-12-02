import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Link2,
  ShieldCheck,
  Unplug,
} from 'lucide-react';
import { Badge, Button, Modal } from '@/src/components/ui';
import { integrationsService } from '@/src/services/integrations.service';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PlatformLogo } from './PlatformLogo';
import type {
  IntegrationAccountState,
  IntegrationCatalogItem,
} from '@/src/types/integrations';

interface Props {
  item: IntegrationCatalogItem | null;
  account: IntegrationAccountState | null;
  onClose: () => void;
  onStartOAuth: (item: IntegrationCatalogItem) => Promise<{ ok: boolean; message: string }>;
  onDisconnect: (slug: string) => Promise<{ ok: boolean; message: string }>;
  onToggleCapability: (slug: string, capabilityKey: string) => Promise<void>;
  onOpenAiProviderTab: () => void;
}

export function IntegrationConnectionModal({
  item,
  account,
  onClose,
  onStartOAuth,
  onDisconnect,
  onToggleCapability,
  onOpenAiProviderTab,
}: Props) {
  const [consentChecked, setConsentChecked] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  useEffect(() => {
    setConsentChecked(Boolean(account?.consentAcceptedAt));
    setResultMessage(null);
  }, [item?.slug, account?.consentAcceptedAt]);

  if (!item || !account) return null;

  const isConnected = account.status === 'connected';
  const isAiProvider = Boolean(item.providerSlugRef);
  const isGoogleWorkspaceLive = integrationsService.isGoogleWorkspaceClientSlug(item.slug);

  const handleConnect = async () => {
    if (!consentChecked) {
      setResultMessage('Accept the permissions consent statement before continuing.');
      return;
    }
    setIsWorking(true);
    const res = await onStartOAuth(item);
    setIsWorking(false);
    setResultMessage(res.message);
  };

  const handleDisconnect = async () => {
    setIsWorking(true);
    const res = await onDisconnect(item.slug);
    setIsWorking(false);
    setResultMessage(res.message);
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={item.name}
      description={item.shortDescription}
      size="lg"
    >
      <div className="space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-4">
          <div className="flex items-center gap-3">
            <PlatformLogo slug={item.slug} name={item.name} />
            <div>
              <p className="text-sm font-semibold text-ink">{item.name}</p>
              <p className="text-ink-muted">
                Auth mode: {item.connectionMode.toUpperCase()} ·{' '}
                {account.lastCheckedAt
                  ? `Last checked ${new Date(account.lastCheckedAt).toLocaleString()}`
                  : 'Never checked'}
              </p>
            </div>
          </div>
          <Badge
            variant={
              isConnected
                ? 'success'
                : account.status === 'requires_configuration' || account.status === 'expired'
                  ? 'warning'
                  : 'neutral'
            }
          >
            {account.status.replace(/_/g, ' ')}
          </Badge>
        </div>

        {/* Account Requirements */}
        <div className="space-y-1.5">
          <p className="font-semibold text-ink">Account requirements</p>
          <ul className="space-y-1 text-ink-secondary list-disc list-inside">
            {item.accountRequirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </div>

        {/* Permissions Explanation */}
        <div className="space-y-1.5">
          <p className="font-semibold text-ink">Requested permissions &amp; scopes</p>
          <ul className="space-y-1.5 rounded-xl border border-line bg-canvas p-3 text-ink-secondary">
            {item.requestedPermissions.map((perm) => (
              <li key={perm} className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <span>{perm}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Limitations & External Review */}
        <div className="flex items-start gap-2.5 rounded-xl border border-status-warning/35 bg-status-warning/10 p-3 text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              {item.requiresAppReview ? 'External Platform App Review & Limitations' : 'Platform API Notes'}
            </p>
            <p>{item.limitationsNote}</p>
          </div>
        </div>

        {/* Post-connect Capability Toggles */}
        <div className="space-y-2">
          <p className="font-semibold text-ink">Capability controls</p>
          <div className="space-y-2">
            {item.capabilities.map((cap) => {
              const scopeGranted =
                isConnected &&
                (account.grantedScopes.length === 0 ||
                  account.grantedScopes.includes(cap.requiredScope));
              const enabled = account.enabledCapabilities.includes(cap.key);
              return (
                <label
                  key={cap.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas p-3 cursor-pointer"
                >
                  <div>
                    <p className="font-medium text-ink">{cap.label}</p>
                    <p className="text-ink-muted">{cap.description}</p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!scopeGranted}
                    checked={enabled}
                    onChange={() => onToggleCapability(item.slug, cap.key)}
                    className="accent-accent"
                  />
                </label>
              );
            })}
          </div>
          {!isConnected ? (
            <p className="text-[11px] text-ink-muted">
              Individual capabilities activate only after official authorisation grants the required scope.
            </p>
          ) : null}
        </div>

        {!isConnected && !isAiProvider ? (
          <label className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas p-3 text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 accent-accent"
            />
            <span>
              I understand the permissions above and consent to authorise {item.name} via official OAuth 2.0 (no personal passwords are ever requested).
            </span>
          </label>
        ) : null}

        {account.lastError ? (
          <p className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-red-200">
            Last backend note: {account.lastError}
          </p>
        ) : null}

        {resultMessage ? (
          <p className="rounded-lg border border-line bg-canvas p-3 text-ink-secondary">
            {resultMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <a
            href={item.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink hover:underline"
          >
            <span>Official API Docs</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <div className="flex flex-wrap items-center gap-2">
            {isAiProvider ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenAiProviderTab();
                }}
              >
                Configure in AI Providers
              </Button>
            ) : isConnected ? (
              <>
                {isGoogleWorkspaceLive ? (
                  <GoogleSignInButton
                    label="Reconnect Google"
                    isLoading={isWorking}
                    onClick={handleConnect}
                  />
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isWorking}
                    onClick={handleConnect}
                    leftIcon={<Link2 className="h-3.5 w-3.5" />}
                  >
                    Reconnect
                  </Button>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  isLoading={isWorking}
                  onClick={handleDisconnect}
                  leftIcon={<Unplug className="h-3.5 w-3.5" />}
                >
                  Disconnect
                </Button>
              </>
            ) : isGoogleWorkspaceLive ? (
              <GoogleSignInButton
                label="Sign in with Google"
                isLoading={isWorking}
                disabled={!consentChecked}
                onClick={handleConnect}
              />
            ) : (
              <Button
                variant="primary"
                size="sm"
                isLoading={isWorking}
                disabled={!consentChecked}
                onClick={handleConnect}
                leftIcon={<Link2 className="h-3.5 w-3.5" />}
              >
                Authorise {item.name}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
