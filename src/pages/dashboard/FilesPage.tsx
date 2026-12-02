import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FolderSearch,
  HardDrive,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { GoogleSignInButton } from '@/src/components/integrations/GoogleSignInButton';
import {
  GoogleWorkspaceConfirmModal,
  type PendingGoogleMutation,
} from '@/src/components/integrations/GoogleWorkspaceConfirmModal';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Button, Card, EmptyState, Input } from '@/src/components/ui';
import { useGoogleWorkspace } from '@/src/contexts/GoogleWorkspaceContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import {
  GoogleWorkspaceAuthError,
  googleWorkspaceService,
  type DriveFileSummary,
} from '@/src/services/googleWorkspace.service';

export function FilesPage() {
  useDocumentTitle('Files & Google Drive');
  const googleWs = useGoogleWorkspace();

  const [files, setFiles] = useState<DriveFileSummary[]>([]);
  const [pickedFiles, setPickedFiles] = useState<DriveFileSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [pendingMutation, setPendingMutation] = useState<PendingGoogleMutation | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const loadFiles = useCallback(async () => {
    const token = await googleWs.getToken();
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const list = await googleWorkspaceService.listDriveFiles(token, searchQuery);
      setFiles(list);
    } catch (err) {
      if (err instanceof GoogleWorkspaceAuthError) {
        googleWs.markTokenExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [googleWs, searchQuery]);

  useEffect(() => {
    if (googleWs.isConnected) {
      void loadFiles();
    }
  }, [googleWs.isConnected, loadFiles]);

  const handleOpenPicker = async () => {
    const token = await googleWs.getToken();
    if (!token) {
      googleWs.markTokenExpired();
      return;
    }
    setError(null);
    try {
      const selected = await googleWorkspaceService.openDrivePicker(token);
      if (selected.length > 0) {
        setPickedFiles((prev) => {
          const existingIds = new Set(prev.map((f) => f.id));
          return [...selected.filter((f) => !existingIds.has(f.id)), ...prev];
        });
        setFeedback(`Attached ${selected.length} file(s) from Google Picker.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Picker failed to open.');
    }
  };

  const requestDeleteFile = (file: DriveFileSummary) => {
    setPendingMutation({
      title: 'Delete Google Drive File',
      description: `Permanently delete "${file.name}" from Google Drive? This action cannot be undone.`,
      details: [`File ID: ${file.id}`],
      confirmLabel: 'Delete File',
      variant: 'danger',
      onConfirm: async () => {
        const token = await googleWs.getToken();
        if (!token) {
          googleWs.markTokenExpired();
          return;
        }
        await googleWorkspaceService.deleteDriveFile(token, file.id);
        setPickedFiles((prev) => prev.filter((f) => f.id !== file.id));
        setFeedback(`Deleted "${file.name}" from Google Drive.`);
        await loadFiles();
      },
    });
  };

  const executeMutation = async () => {
    if (!pendingMutation) return;
    setIsMutating(true);
    try {
      await pendingMutation.onConfirm();
      setPendingMutation(null);
    } catch (err) {
      if (err instanceof GoogleWorkspaceAuthError) {
        googleWs.markTokenExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Drive action failed.');
      }
      setPendingMutation(null);
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Files & Google Drive"
        description="Browse Google Drive files, select specific client briefs with Google Picker, and manage workspace assets."
        action={
          googleWs.isConnected ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                isLoading={isLoading}
                onClick={() => void loadFiles()}
              >
                Refresh
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FolderSearch className="h-3.5 w-3.5" />}
                onClick={() => void handleOpenPicker()}
              >
                Pick via Google Picker
              </Button>
            </div>
          ) : undefined
        }
      />

      {!googleWs.isConnected ? (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-ink">
                Connect Google Drive &amp; Google Picker
              </h2>
              <p className="text-xs text-ink-secondary">
                Sign in with Google to browse your Drive folders, attach specific files via Google Picker, and manage client deliverables.
              </p>
            </div>
            <GoogleSignInButton
              isLoading={googleWs.isConnecting}
              onClick={() => void googleWs.connect()}
            />
          </div>
          {googleWs.error ? <p className="text-xs text-status-danger">{googleWs.error}</p> : null}
        </Card>
      ) : (
        <>
          {feedback ? (
            <div className="rounded-xl border border-line bg-card px-4 py-3 text-xs text-ink-secondary">
              {feedback}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-xl border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          ) : null}

          {pickedFiles.length > 0 ? (
            <Card padding="md" className="space-y-3">
              <p className="text-xs font-semibold text-ink">Selected via Google Picker</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pickedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-line bg-canvas p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{file.name}</p>
                      <p className="truncate text-[11px] text-ink-muted">{file.mimeType}</p>
                    </div>
                    {file.webViewLink ? (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent hover:underline shrink-0"
                        aria-label={`Open ${file.name}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[220px]">
                <Input
                  placeholder="Search Drive files by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                />
              </div>
              <Button variant="secondary" size="sm" onClick={() => void loadFiles()}>
                Search Drive
              </Button>
            </div>

            {isLoading ? (
              <p className="py-8 text-center text-xs text-ink-muted">Loading Google Drive files...</p>
            ) : files.length === 0 ? (
              <EmptyState
                icon={<HardDrive className="h-5 w-5" />}
                title="No matching Drive files"
                description="Use Google Picker or clear your search filter to inspect files."
              />
            ) : (
              <div className="divide-y divide-line">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{file.name}</p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {file.mimeType} · Updated {new Date(file.modifiedTime).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {file.webViewLink ? (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-ink-secondary hover:text-ink"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                      <Button
                        variant="danger"
                        size="sm"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => requestDeleteFile(file)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      <GoogleWorkspaceConfirmModal
        pending={pendingMutation}
        isRunning={isMutating}
        onCancel={() => setPendingMutation(null)}
        onExecute={executeMutation}
      />
    </div>
  );
}
