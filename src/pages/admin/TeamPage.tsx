import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  UserX,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useInvitations, usePracticeMutations, useTeamMembers } from '@/api/hooks';
import { formatEATDateTime, formatKenyanDate } from '@/lib/dates';
import type { TeamMember, UserRole } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { RoleBadge } from '@/components/StatusBadge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Full workspace access including Team, Audit log, Export, and firm deletion controls.',
  attorney: 'Advocate access: manage clients, matters, calendar, documents, tasks, and communications.',
  staff: 'Staff access: read client and case files, manage tasks, and log communications.',
};

const TeamPage: React.FC = () => {
  const teamQ = useTeamMembers();
  const invitationsQ = useInvitations();
  const {
    inviteMember,
    resendInvitation,
    revokeInvitation,
    changeRole,
    deactivateMember,
    reactivateMember,
  } = usePracticeMutations();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('attorney');
  const [inviteError, setInviteError] = useState('');
  const emailRef = useRef<HTMLInputElement>(null);

  const [pendingRoleChange, setPendingRoleChange] = useState<{
    member: TeamMember;
    nextRole: UserRole;
  } | null>(null);
  const [pendingDeactivate, setPendingDeactivate] = useState<TeamMember | null>(null);

  const members = useMemo(() => teamQ.data ?? [], [teamQ.data]);
  const invitations = invitationsQ.data ?? [];
  const activeAdminCount = useMemo(
    () => members.filter(m => m.role === 'admin' && m.status === 'Active').length,
    [members],
  );

  const isLastAdmin = (m: TeamMember) =>
    m.role === 'admin' && m.status === 'Active' && activeAdminCount <= 1;

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError('');
    if (!inviteEmail.trim() || !/\S+@\S+\.\S+/.test(inviteEmail.trim())) {
      setInviteError('Enter a valid email address.');
      emailRef.current?.focus();
      return;
    }
    try {
      await inviteMember.mutateAsync({ email: inviteEmail.trim(), role: inviteRole });
      toast.success(`Invitation sent to ${inviteEmail.trim()}.`);
      setInviteEmail('');
      setInviteRole('attorney');
      setInviteOpen(false);
    } catch (err) {
      setInviteError((err as Error).message);
    }
  };

  const confirmRoleChange = async () => {
    if (!pendingRoleChange) return;
    try {
      await changeRole.mutateAsync({
        memberId: pendingRoleChange.member.id,
        role: pendingRoleChange.nextRole,
      });
      toast.success(`Updated role for ${pendingRoleChange.member.name}.`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPendingRoleChange(null);
    }
  };

  const confirmDeactivate = async () => {
    if (!pendingDeactivate) return;
    try {
      await deactivateMember.mutateAsync(pendingDeactivate.id);
      toast.success(`${pendingDeactivate.name} deactivated. Active access revoked.`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPendingDeactivate(null);
    }
  };

  const handleReactivate = async (m: TeamMember) => {
    await reactivateMember.mutateAsync(m.id);
    toast.success(`${m.name} reactivated.`);
  };

  return (
    <div className="max-w-[960px] space-y-6">
      <PageHeader
        title="Team"
        subtitle="Manage advocates, staff roles, and pending firm invitations."
        action={
          <Button onClick={() => setInviteOpen(true)}>
            <Plus className="h-4 w-4" />
            Invite member
          </Button>
        }
      />

      {teamQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : teamQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load team directory.
            </span>
            <Button variant="secondary" size="sm" onClick={() => teamQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-surface">
                  <TableHead>Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Access control</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map(m => {
                  const lastAdmin = isLastAdmin(m);
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="font-medium text-ink-900">{m.name}</div>
                        <div className="text-xs text-ink-muted">{m.email}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <RoleBadge role={m.role} />
                          <Select
                            value={m.role}
                            disabled={lastAdmin || m.status === 'Inactive'}
                            onValueChange={val => {
                              const nextRole = val as UserRole;
                              if (nextRole !== m.role) {
                                setPendingRoleChange({ member: m, nextRole });
                              }
                            }}
                          >
                            <SelectTrigger
                              aria-label={`Change role for ${m.name}`}
                              className="w-[124px] text-xs"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="attorney">Advocate</SelectItem>
                              <SelectItem value="staff">Staff</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={m.status === 'Active' ? 'success' : 'neutral'}>
                          {m.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-ink-muted tabular-nums">
                        {formatKenyanDate(m.joinedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          {m.status === 'Active' ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={lastAdmin}
                              onClick={() => setPendingDeactivate(m)}
                            >
                              <UserX className="h-3.5 w-3.5" />
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void handleReactivate(m)}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reactivate
                            </Button>
                          )}
                          {lastAdmin && (
                            <span className="text-[11px] text-ink-muted">
                              Every firm needs at least one admin.
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y divide-hairline sm:hidden">
            {members.map(m => {
              const lastAdmin = isLastAdmin(m);
              return (
                <div key={m.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-ink-900">{m.name}</div>
                      <div className="text-xs text-ink-muted">{m.email}</div>
                    </div>
                    <RoleBadge role={m.role} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <Badge variant={m.status === 'Active' ? 'success' : 'neutral'}>{m.status}</Badge>
                    <span>Joined {formatKenyanDate(m.joinedAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Select
                      value={m.role}
                      disabled={lastAdmin || m.status === 'Inactive'}
                      onValueChange={val => {
                        const nextRole = val as UserRole;
                        if (nextRole !== m.role) {
                          setPendingRoleChange({ member: m, nextRole });
                        }
                      }}
                    >
                      <SelectTrigger
                        aria-label={`Mobile role for ${m.name}`}
                        className="w-[132px] text-xs"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="attorney">Advocate</SelectItem>
                        <SelectItem value="staff">Staff</SelectItem>
                      </SelectContent>
                    </Select>
                    {m.status === 'Active' ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={lastAdmin}
                        onClick={() => setPendingDeactivate(m)}
                      >
                        <UserX className="h-3.5 w-3.5" />
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleReactivate(m)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reactivate
                      </Button>
                    )}
                  </div>
                  {lastAdmin && (
                    <p className="text-xs text-ink-muted">Every firm needs at least one admin.</p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Pending Invitations */}
      <Card>
        <CardHeader className="px-6 pt-6 pb-4">
          <CardTitle className="text-base font-medium">
            Pending invitations ({invitations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {invitationsQ.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : invitationsQ.isError ? (
            <div className="flex items-center justify-between gap-4 py-2">
              <span className="flex items-center gap-2 text-sm text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Could not load pending invitations.
              </span>
              <Button variant="secondary" size="sm" onClick={() => invitationsQ.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : invitations.length === 0 ? (
            <p className="text-sm text-ink-muted">No pending invitations.</p>
          ) : (
            <div className="divide-y divide-hairline">
              {invitations.map(inv => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ink-900">{inv.email}</span>
                      <RoleBadge role={inv.role} />
                    </div>
                    <div className="text-xs text-ink-muted">
                      Sent {formatEATDateTime(inv.sentAt)} · Expires {formatKenyanDate(inv.expiresAt)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={resendInvitation.isPending}
                      onClick={async () => {
                        await resendInvitation.mutateAsync(inv.id);
                        toast.success(`Invitation resent to ${inv.email}.`);
                      }}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Resend
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={revokeInvitation.isPending}
                      onClick={async () => {
                        await revokeInvitation.mutateAsync(inv.id);
                        toast.success(`Invitation for ${inv.email} revoked.`);
                      }}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={v => { if (!v) setInviteOpen(false); }}>
        <DialogContent className="max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
            <DialogDescription>
              Send a single-use invitation link. They will set a password and pair an authenticator app before accessing files.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInviteSubmit} noValidate className="space-y-4">
            {inviteError && (
              <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{inviteError}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Email address</Label>
              <Input
                ref={emailRef}
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Role</Label>
              <div className="space-y-2">
                {(['admin', 'attorney', 'staff'] as const).map(r => (
                  <label
                    key={r}
                    className="flex cursor-pointer items-start gap-3 rounded-md border border-hairline bg-paper p-3 transition-colors duration-150 hover:bg-row-hover focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
                  >
                    <input
                      type="radio"
                      name="invite-role"
                      value={r}
                      checked={inviteRole === r}
                      onChange={() => setInviteRole(r)}
                      className="mt-1"
                    />
                    <div className="space-y-0.5 text-xs">
                      <div className="flex items-center gap-2 font-medium text-ink-900">
                        <span>{r === 'admin' ? 'Admin' : r === 'attorney' ? 'Advocate' : 'Staff'}</span>
                        {inviteRole === r && <Check className="h-3.5 w-3.5 text-primary" />}
                      </div>
                      <p className="text-ink-muted">{ROLE_DESCRIPTIONS[r]}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviteMember.isPending}>
                {inviteMember.isPending ? 'Sending…' : 'Send invitation'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Role Change */}
      <AlertDialog open={!!pendingRoleChange} onOpenChange={v => { if (!v) setPendingRoleChange(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change role for {pendingRoleChange?.member.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRoleChange &&
                `This immediately updates permissions to ${pendingRoleChange.nextRole === 'admin' ? 'Admin' : pendingRoleChange.nextRole === 'attorney' ? 'Advocate' : 'Staff'}. ${ROLE_DESCRIPTIONS[pendingRoleChange.nextRole]}`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRoleChange}>Confirm role change</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Deactivate */}
      <AlertDialog open={!!pendingDeactivate} onOpenChange={v => { if (!v) setPendingDeactivate(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {pendingDeactivate?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will lose access immediately and any active sessions will be blocked. Historical records and audit entries remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeactivate}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Deactivate member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TeamPage;
