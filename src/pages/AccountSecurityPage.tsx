import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Copy,
  Download,
  KeyRound,
  LogOut,
  Printer,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import {
  changeAccountPassword,
  regenerateUserRecoveryCodes,
  replaceAuthenticatorApp,
} from '@/api/admin';
import { usePracticeMutations, useScheduledAction, useSessions } from '@/api/hooks';
import { useAuth } from '@/contexts/AuthContext';
import { formatEATDateTime } from '@/lib/dates';
import { PageHeader } from '@/components/PageHeader';
import { QrCodeMark } from '@/components/QrCodeMark';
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
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const AccountSecurityPage: React.FC = () => {
  const { user, expireSession } = useAuth();
  const isAdmin = user?.role === 'admin';
  const sessionsQ = useSessions();
  const scheduledQ = useScheduledAction();
  const { signOutSession, scheduleAction, cancelAction } = usePracticeMutations();

  // Password form
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  // Replace authenticator
  const [showReplaceAuth, setShowReplaceAuth] = useState(false);
  const [authOtp, setAuthOtp] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSaving, setAuthSaving] = useState(false);
  const [totpSecret, setTotpSecret] = useState('JBSWY3DPEHPK3PXP');

  // Recovery codes
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  // Firm deletion 48h waiting period
  const [confirmDeleteFirm, setConfirmDeleteFirm] = useState(false);

  const sessions = sessionsQ.data ?? [];
  const scheduled = scheduledQ.data;
  const otpUri = `otpauth://totp/LexisProKenya:${encodeURIComponent(user?.email || '')}?secret=${totpSecret}&issuer=LexisProKenya`;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (!currentPw) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPw.length < 10) {
      setPwError('New password must be at least 10 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await changeAccountPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      toast.success('Password updated.');
    } catch (err) {
      setPwError((err as Error).message);
    } finally {
      setPwSaving(false);
    }
  };

  const handleReplaceAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authOtp.trim().length !== 6) {
      setAuthError('Enter the 6-digit code from your new authenticator app.');
      return;
    }
    setAuthSaving(true);
    try {
      const res = await replaceAuthenticatorApp(authOtp);
      setTotpSecret(res.secret);
      setAuthOtp('');
      setShowReplaceAuth(false);
      toast.success('Authenticator app replaced.');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthSaving(false);
    }
  };

  const handleRegenerateCodes = async () => {
    setConfirmRegen(false);
    const codes = await regenerateUserRecoveryCodes();
    setRecoveryCodes(codes);
    toast.success('New recovery codes generated. Previous codes no longer work.');
  };

  const downloadCodes = () => {
    if (!recoveryCodes) return;
    const blob = new Blob([recoveryCodes.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lexis-pro-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleScheduleFirmDeletion = async () => {
    setConfirmDeleteFirm(false);
    await scheduleAction.mutateAsync({
      type: 'delete_firm',
      targetLabel: 'Delete firm workspace and all client records',
    });
    toast.success('Firm deletion scheduled with a 48-hour waiting period.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account & security"
        subtitle="Manage your password, authenticator app, recovery codes, and active sessions."
        showSeal={false}
      />

      {/* Profile summary */}
      {user && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-medium text-ink-900">{user.name}</span>
                <RoleBadge role={user.role} />
              </div>
              <div className="text-xs text-ink-muted">
                {user.email}
                {user.lskNumber ? ` · ${user.lskNumber}` : ''}
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={expireSession}>
              Lock session now
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">Change password</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
              {pwError && (
                <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{pwError}</span>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="acct-curr-pw">Current password</Label>
                <Input
                  id="acct-curr-pw"
                  type="password"
                  value={currentPw}
                  onChange={e => setCurrentPw(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-new-pw">New password</Label>
                <Input
                  id="acct-new-pw"
                  type="password"
                  value={newPw}
                  onChange={e => setNewPw(e.target.value)}
                />
                <p className="text-xs text-ink-muted">
                  Use at least 10 characters not shared with any other service.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acct-confirm-pw">Confirm new password</Label>
                <Input
                  id="acct-confirm-pw"
                  type="password"
                  value={confirmPw}
                  onChange={e => setConfirmPw(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={pwSaving}>
                {pwSaving ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Authenticator App & Recovery Codes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">Two-factor authentication</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-start justify-between gap-3 rounded-md border border-hairline bg-paper p-3">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-ink-900">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  <span>Authenticator app active</span>
                </div>
                <p className="text-ink-muted">
                  A 6-digit code is required whenever you sign in or export firm data.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowReplaceAuth(v => !v)}
              >
                {showReplaceAuth ? 'Close' : 'Replace app'}
              </Button>
            </div>

            {showReplaceAuth && (
              <form onSubmit={handleReplaceAuth} className="space-y-3 rounded-card border border-hairline bg-paper p-4">
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  <QrCodeMark value={otpUri} size={112} />
                  <div className="space-y-2 text-xs text-ink-700">
                    <p className="font-medium text-ink-900">Scan with your new phone</p>
                    <p>Or enter the key manually:</p>
                    <div className="flex items-center gap-2">
                      <code className="rounded border border-hairline bg-surface px-2 py-1 font-mono text-[11px]">
                        {totpSecret}
                      </code>
                      <Button
                        type="button"
                        variant="ghost"
                        size="iconSm"
                        aria-label="Copy setup key"
                        onClick={async () => {
                          await navigator.clipboard.writeText(totpSecret);
                          toast.success('Key copied.');
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
                {authError && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {authError}
                  </p>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="replace-otp">Verify 6-digit code</Label>
                  <InputOTP id="replace-otp" maxLength={6} value={authOtp} onChange={setAuthOtp}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <Button type="submit" size="sm" disabled={authSaving}>
                  {authSaving ? 'Confirming…' : 'Confirm new authenticator'}
                </Button>
              </form>
            )}

            <div className="space-y-3 border-t border-hairline pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-ink-900">Recovery codes</div>
                  <p className="text-xs text-ink-muted">
                    Single-use backup codes if your phone is lost or replaced.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setConfirmRegen(true)}>
                  <KeyRound className="h-3.5 w-3.5" />
                  Regenerate codes
                </Button>
              </div>

              {recoveryCodes && (
                <div className="space-y-3 rounded-md border border-hairline bg-paper p-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    {recoveryCodes.map(c => (
                      <div
                        key={c}
                        className="rounded border border-hairline bg-surface px-2 py-1 text-center font-mono text-xs text-ink-900"
                      >
                        {c}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={downloadCodes}>
                      <Download className="h-3.5 w-3.5" />
                      Download (.txt)
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" />
                      Print
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium">Active sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {sessionsQ.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : sessionsQ.isError ? (
            <div className="flex items-center justify-between gap-4 py-2">
              <span className="flex items-center gap-2 text-sm text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Could not load active sessions.
              </span>
              <Button variant="secondary" size="sm" onClick={() => sessionsQ.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-2 text-sm text-ink-muted">No active sessions recorded.</p>
          ) : (
            <div className="divide-y divide-hairline">
              {sessions.map(s => (
                <div
                  key={s.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-sm font-medium text-ink-900">
                      <span>{s.device}</span>
                      {s.current && <Badge variant="success">This device</Badge>}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {s.location} · Last active {formatEATDateTime(s.lastActiveAt)}
                    </div>
                  </div>
                  {!s.current && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={signOutSession.isPending}
                      onClick={async () => {
                        await signOutSession.mutateAsync(s.id);
                        toast.success(`Signed out ${s.device}.`);
                      }}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin-only Firm Deletion / 48-hour Waiting Period */}
      {isAdmin && (
        <Card className="border-error/30">
          <CardHeader>
            <CardTitle className="text-base font-medium text-error">
              Firm deletion (48-hour waiting period)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-ink-700">
              Permanently deleting your firm workspace removes all client files, cases, documents, and audit records. A mandatory 48-hour waiting period protects against accidental or hasty deletion, and any admin can cancel during that window.
            </p>
            {scheduled ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error/30 bg-error/10 p-4 text-xs text-error">
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Scheduled to execute on {formatEATDateTime(scheduled.scheduledFor)} (requested by {scheduled.requestedBy}).
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await cancelAction.mutateAsync();
                    toast.success('Scheduled firm deletion cancelled.');
                  }}
                >
                  Cancel scheduled deletion
                </Button>
              </div>
            ) : (
              <Button variant="destructive" onClick={() => setConfirmDeleteFirm(true)}>
                Schedule firm deletion
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Confirm Regenerate Recovery Codes */}
      <AlertDialog open={confirmRegen} onOpenChange={setConfirmRegen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Regenerate recovery codes?</AlertDialogTitle>
            <AlertDialogDescription>
              All previous recovery codes will stop working immediately. Make sure you download or print the new set right away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRegenerateCodes}>
              Generate new codes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Schedule Firm Deletion */}
      <AlertDialog open={confirmDeleteFirm} onOpenChange={setConfirmDeleteFirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Schedule firm deletion?</AlertDialogTitle>
            <AlertDialogDescription>
              A 48-hour waiting period will begin and all firm admins will see a cancellation banner across the workspace. No data is deleted until the 48 hours elapse.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleScheduleFirmDeletion}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Start 48-hour waiting period
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AccountSecurityPage;
