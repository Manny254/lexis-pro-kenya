import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Lock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { signInWithPassword, verifyTwoFactorCode } from '@/api/auth';
import { useAuth } from '@/contexts/AuthContext';

export const SessionExpiredModal: React.FC = () => {
  const { sessionExpired, user, resumeSession, logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    setSubmitting(true);
    try {
      const challenge = await signInWithPassword(user.email, password);
      setChallengeId(challenge.challengeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email or password is incorrect.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await verifyTwoFactorCode(challengeId, otp, 'totp');
      setPassword('');
      setOtp('');
      setChallengeId(null);
      resumeSession(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That 6-digit code is incorrect.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeave = async () => {
    await logout();
    navigate('/sign-in');
  };

  return (
    <Dialog open={sessionExpired}>
      <DialogContent className="max-w-[420px]" onInteractOutside={e => e.preventDefault()}>
        <DialogHeader>
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-md border border-hairline bg-paper text-ink-900">
            <Lock className="h-4 w-4" />
          </div>
          <DialogTitle>Your session has expired</DialogTitle>
          <DialogDescription>
            Verify your identity to keep your place and continue where you left off.
          </DialogDescription>
        </DialogHeader>

        {!challengeId ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="session-email">Account</Label>
              <Input id="session-email" value={user?.email || ''} disabled />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="session-password">Password</Label>
              <Input
                id="session-password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoFocus
                required
              />
            </div>
            {error && (
              <p className="flex items-center gap-1.5 text-xs text-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            )}
            <DialogFooter className="pt-2">
              <Button type="button" variant="secondary" onClick={handleLeave}>
                Sign out
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Checking…' : 'Continue'}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>6-digit authenticator code</Label>
              <InputOTP maxLength={6} value={otp} onChange={setOtp} autoFocus>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map(i => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            {error && (
              <p className="flex items-center gap-1.5 text-xs text-error">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            )}
            <DialogFooter className="pt-2">
              <Button type="button" variant="secondary" onClick={() => setChallengeId(null)}>
                Back
              </Button>
              <Button type="submit" disabled={submitting || otp.length < 6}>
                {submitting ? 'Verifying…' : 'Resume session'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
