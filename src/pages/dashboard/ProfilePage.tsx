import { useState } from 'react';
import { AlertTriangle, KeyRound, Save, Sparkles, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Button, Card, Input, Select, Textarea } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { workspaceDataService } from '@/src/services/workspaceData.service';

export function ProfilePage() {
  useDocumentTitle('Profile & Account');
  const { user } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [roleTitle, setRoleTitle] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [language, setLanguage] = useState('en');
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteReason, setDeleteReason] = useState('');
  const [deleteFeedback, setDeleteFeedback] = useState<string | null>(null);

  const handleSaveProfile = async () => {
    if (!user?.id) {
      setProfileFeedback('Sign in to save personal account preferences.');
      return;
    }
    setSavingProfile(true);
    const res = await workspaceDataService.updateProfileAccount(user.id, {
      fullName,
      roleTitle,
      timezone,
      language,
    });
    setSavingProfile(false);
    setProfileFeedback(res.ok ? 'Profile preferences updated.' : res.error ?? 'Failed to update.');
  };

  const handleUpdatePassword = async () => {
    if (!user?.id) {
      setPasswordFeedback('Sign in before changing your account password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordFeedback('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    const res = await workspaceDataService.updatePassword(newPassword);
    setSavingPassword(false);
    if (res.ok) {
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback('Password updated via Supabase Auth.');
    } else {
      setPasswordFeedback(res.error ?? 'Unable to update password.');
    }
  };

  const handleDeletionRequest = async () => {
    if (!user?.id) {
      setDeleteFeedback('Sign in to request account deletion.');
      return;
    }
    const res = await workspaceDataService.submitAccountDeletionRequest(user.id, deleteReason);
    setDeleteFeedback(
      res.ok
        ? 'Deletion request logged for verification. No data has been deleted automatically.'
        : res.error ?? 'Failed to submit deletion request.'
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Account"
        description="Manage your personal identity, authentication password, timezone, language, and onboarding preferences."
        action={
          <Link to={ROUTES.ONBOARDING}>
            <Button variant="outline" size="sm" leftIcon={<Sparkles className="h-4 w-4 text-accent" />}>
              Edit Onboarding Setup
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Personal Info */}
        <Card padding="lg" className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-3 border-b border-line pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">Personal Information</h2>
              <p className="text-xs text-ink-secondary">{user?.email ?? 'Not signed in'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
            <Input
              label="Role / Title"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Product Consultant"
            />
            <Input
              label="Primary email"
              value={user?.email ?? ''}
              disabled
              helperText="Managed by Supabase Auth identity"
            />
            <Select
              label="Preferred language"
              options={[
                { value: 'en', label: 'English' },
                { value: 'fr', label: 'French' },
                { value: 'es', label: 'Spanish' },
                { value: 'de', label: 'German' },
              ]}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            />
          </div>

          <Select
            label="Time zone"
            options={[
              { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
              { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT)' },
              { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
              { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
              { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT)' },
            ]}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />

          {profileFeedback ? (
            <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
              {profileFeedback}
            </p>
          ) : null}

          <div className="flex justify-end border-t border-line pt-4">
            <Button
              variant="primary"
              isLoading={savingProfile}
              onClick={handleSaveProfile}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Profile
            </Button>
          </div>
        </Card>

        {/* Password & Deletion */}
        <div className="space-y-6 lg:col-span-5">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">Password Management</h2>
            </div>

            <Input
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
            <Input
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            {passwordFeedback ? (
              <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
                {passwordFeedback}
              </p>
            ) : null}

            <Button
              variant="secondary"
              className="w-full"
              isLoading={savingPassword}
              onClick={handleUpdatePassword}
            >
              Update Password
            </Button>
          </Card>

          <Card padding="lg" className="space-y-4 border-status-danger/35">
            <div className="flex items-center gap-2 text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Account Deletion Request</h2>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Request permanent deletion of your AUTOPILOT AI workspace and encrypted provider tokens. Active paid subscriptions should be cancelled first in Plans &amp; Billing.
            </p>
            <Textarea
              label="Reason (optional)"
              rows={2}
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
            {deleteFeedback ? (
              <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink-secondary">
                {deleteFeedback}
              </p>
            ) : null}
            <Button variant="danger" size="sm" onClick={handleDeletionRequest}>
              Submit Deletion Request
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
