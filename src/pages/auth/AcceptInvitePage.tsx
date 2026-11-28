import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { acceptInvitation, getInvitationDetails } from '@/api/auth';
import type { UserRole } from '@/types';
import { BackButton } from '@/components/BackButton';
import { Seal } from '@/components/Seal';
import { RoleBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const AcceptInvitePage: React.FC = () => {
  const { token = 'demo-invite-valid' } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [invite, setInvite] = useState<{ firmName: string; email: string; role: UserRole; token: string } | null>(null);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setInvalid(false);
    getInvitationDetails(token)
      .then(data => {
        if (!active) return;
        setInvite(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setInvite(null);
        setInvalid(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const strengthHint =
    password.length === 0
      ? 'At least 10 characters. A memorable passphrase works well.'
      : password.length < 10
        ? 'Needs at least 10 characters.'
        : 'Strong length. Next you will pair your authenticator app.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    setError('');
    if (password.length < 10) {
      setError('Password must be at least 10 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await acceptInvitation(invite.token, password);
      navigate('/setup-security', {
        state: {
          email: res.email,
          password,
          totpSecret: res.totpSecret,
          firmName: invite.firmName,
        },
      });
    } catch (err) {
      setError((err as Error).message || 'Could not accept invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-paper px-4 py-12 text-ink-900">
      <div className="mx-auto w-full max-w-[440px] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Seal size={24} />
            <span className="font-serif text-lg font-medium text-ink-900">Lexis Pro Kenya</span>
          </div>
          <BackButton fallback="/sign-in" label="Back to sign in" />
        </div>

        <Card>
          <CardContent className="p-6">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-7 w-52" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : invalid || !invite ? (
              <div className="space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-error">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                  This invitation is no longer valid
                </h1>
                <p className="text-sm text-ink-muted">
                  The invitation link may have expired, been revoked, or already been used. Ask your firm administrator to send a fresh invitation.
                </p>
                <Button asChild variant="secondary">
                  <Link to="/sign-in">Go to sign in</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    Accept invitation
                  </h1>
                  <p className="text-sm text-ink-muted">
                    You have been invited to join the workspace for{' '}
                    <strong className="font-medium text-ink-900">{invite.firmName}</strong>.
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-md border border-hairline bg-paper px-3 py-2.5 text-xs">
                  <div>
                    <div className="font-medium text-ink-900">{invite.email}</div>
                    <div className="text-ink-muted">Assigned role</div>
                  </div>
                  <RoleBadge role={invite.role} />
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="invite-pass">Create password</Label>
                  <Input
                    id="invite-pass"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <p className="text-xs text-ink-muted">{strengthHint}</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="invite-confirm">Confirm password</Label>
                  <Input
                    id="invite-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Setting up…' : 'Continue to security setup'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AcceptInvitePage;
