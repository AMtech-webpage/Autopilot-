import { useCallback, useEffect, useState } from 'react';
import { Crown, Lock, MailPlus, ShieldCheck, Trash2, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { Badge, Button, Card, EmptyState, Input, Select } from '@/src/components/ui';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { billingService } from '@/src/services/billing.service';
import { workspaceDataService } from '@/src/services/workspaceData.service';
import type { PlanSlug } from '@/src/types/billing';
import type {
  TeamRole,
  WorkspaceInvitationItem,
  WorkspaceMemberItem,
} from '@/src/types/platform';

const PLAN_SEAT_LIMITS: Record<PlanSlug, number> = {
  free: 1,
  starter: 1,
  pro: 3,
  business: 25,
};

export function TeamPage() {
  useDocumentTitle('Team & Workspace');
  const { user } = useAuth();

  const [planSlug, setPlanSlug] = useState<PlanSlug>('free');
  const [members, setMembers] = useState<WorkspaceMemberItem[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitationItem[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceInvitationItem['role']>('member');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    const [billRes, teamRes] = await Promise.all([
      billingService.loadBillingSnapshot(user?.id ?? null),
      workspaceDataService.loadTeamWorkspace(user?.id ?? null),
    ]);
    setPlanSlug(billRes.subscription.planSlug);
    setMembers(teamRes.members);
    setInvitations(teamRes.invitations);
  }, [user?.id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const maxSeats = PLAN_SEAT_LIMITS[planSlug];
  const teamEligible = maxSeats > 1;
  const activeSeatCount = 1 + members.length + invitations.filter((i) => i.status === 'pending').length;

  const handleInvite = async () => {
    if (!user?.id) {
      setFeedback('Sign in to invite workspace collaborators.');
      return;
    }
    if (!teamEligible) {
      setFeedback('Team collaboration requires Pro (up to 3 seats) or Business plans.');
      return;
    }
    if (activeSeatCount >= maxSeats) {
      setFeedback(`Seat limit reached (${maxSeats} seats on ${planSlug.toUpperCase()}). Upgrade plan for additional seats.`);
      return;
    }
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      setFeedback('Enter a valid collaborator email address.');
      return;
    }

    setIsInviting(true);
    const res = await workspaceDataService.inviteWorkspaceMember(user.id, inviteEmail, inviteRole);
    setIsInviting(false);
    if (!res.ok) {
      setFeedback(res.error ?? 'Failed to send invitation.');
      return;
    }
    setInviteEmail('');
    setFeedback('Workspace invitation recorded.');
    await loadWorkspace();
  };

  const handleRoleChange = async (memberId: string, role: TeamRole) => {
    if (!user?.id) return;
    await workspaceDataService.updateMemberRole(user.id, memberId, role);
    await loadWorkspace();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team & Workspace"
        description="Manage collaborators, role-based access control (RBAC), workspace invitations, and shared AI assets."
        action={
          <Link to={ROUTES.BILLING}>
            <Button variant="outline" size="sm" leftIcon={<Crown className="h-4 w-4 text-accent" />}>
              Plan: {planSlug.toUpperCase()} ({maxSeats} {maxSeats === 1 ? 'seat' : 'seats'})
            </Button>
          </Link>
        }
      />

      {!teamEligible ? (
        <Card padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-ink">
                Multi-member Team Management unlocks on Pro &amp; Business plans
              </h2>
              <p className="text-xs text-ink-secondary">
                Your current {planSlug.toUpperCase()} tier includes 1 workspace seat. Upgrade to Pro (up to 3 members) or Business to invite collaborators with granular RBAC.
              </p>
            </div>
          </div>
          <Link to={ROUTES.BILLING}>
            <Button variant="primary" size="sm">
              View Plans
            </Button>
          </Link>
        </Card>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-line bg-card px-4 py-3 text-xs text-ink-secondary">
          {feedback}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Invite & Seat Summary */}
        <Card padding="lg" className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-base font-semibold text-ink">Invite Collaborator</h2>
            <span className="font-mono text-xs tabular-nums text-ink-secondary">
              {activeSeatCount} / {maxSeats} seats used
            </span>
          </div>

          <Input
            label="Collaborator email"
            type="email"
            placeholder="teammate@company.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            disabled={!teamEligible}
          />

          <Select
            label="Assigned role"
            options={[
              { value: 'admin', label: 'Admin — Full workspace & integration management' },
              { value: 'editor', label: 'Editor — Create workflows, clients & drafts' },
              { value: 'member', label: 'Member — Run approved assistants & tasks' },
              { value: 'viewer', label: 'Viewer — Read-only access' },
            ]}
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as WorkspaceInvitationItem['role'])}
            disabled={!teamEligible}
          />

          <Button
            variant="primary"
            className="w-full"
            disabled={!teamEligible}
            isLoading={isInviting}
            onClick={handleInvite}
            leftIcon={<MailPlus className="h-4 w-4" />}
          >
            Create Invitation
          </Button>

          <div className="border-t border-line pt-4 space-y-2 text-xs text-ink-secondary">
            <div className="flex items-center gap-2 font-medium text-ink">
              <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Role-Based Access Control (RBAC)</span>
            </div>
            <p>
              API keys and OAuth credentials stay encrypted under the owner&apos;s workspace vault; members only execute approved agents and shared projects.
            </p>
          </div>
        </Card>

        {/* Members & Pending Invites */}
        <Card padding="lg" className="space-y-5 lg:col-span-7">
          <div className="border-b border-line pb-3">
            <h2 className="text-base font-semibold text-ink">Workspace Members &amp; Invitations</h2>
          </div>

          {/* Owner Row */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {user?.fullName ?? user?.email ?? 'Workspace Owner'}
              </p>
              <p className="truncate text-xs text-ink-muted">{user?.email ?? 'Not signed in'}</p>
            </div>
            <Badge variant="success">Owner</Badge>
          </div>

          {members.length === 0 && invitations.length === 0 ? (
            <EmptyState
              icon={<UsersRound className="h-5 w-5" />}
              title="No additional collaborators yet"
              description="Invited team members and pending invitations appear here once added."
            />
          ) : (
            <div className="space-y-4">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{member.memberName}</p>
                    <p className="text-xs text-ink-muted">{member.memberEmail}</p>
                  </div>
                  <div className="w-36">
                    <Select
                      options={[
                        { value: 'admin', label: 'Admin' },
                        { value: 'editor', label: 'Editor' },
                        { value: 'member', label: 'Member' },
                        { value: 'viewer', label: 'Viewer' },
                      ]}
                      value={member.role}
                      onChange={(e) => handleRoleChange(member.id, e.target.value as TeamRole)}
                    />
                  </div>
                </div>
              ))}

              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-ink">{inv.invitedEmail}</p>
                    <p className="text-ink-muted capitalize">
                      Role: {inv.role} · Status: {inv.status}
                    </p>
                  </div>
                  {inv.status === 'pending' && user?.id ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={async () => {
                        await workspaceDataService.revokeInvitation(user.id, inv.id);
                        await loadWorkspace();
                      }}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
