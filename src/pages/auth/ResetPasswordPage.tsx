import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { resetPasswordWithToken, validateResetToken } from '@/api/auth';
import { BackButton } from '@/components/BackButton';
import { Seal } from '@/components/Seal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const ResetPasswordPage: React.FC = () => {
  const { token = 'valid-token' } = useParams();
  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(true);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    validateResetToken(token).then(res => {
      if (!active) return;
      setTokenValid(res.valid);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [token]);

  const strengthHint =
    password.length === 0
      ? 'Use at least 10 characters with a mix of words, numbers, or symbols.'
      : password.length < 10
        ? 'Too short — add more characters so it is at least 10 characters long.'
        : 'Length looks good. Avoid reusing a password from another service.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 10) {
      setError('Password must be at least 10 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await resetPasswordWithToken(token, password);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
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
            {checking ? (
              <div className="space-y-3">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !tokenValid ? (
              <div className="space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-error">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                  This reset link has expired
                </h1>
                <p className="text-sm text-ink-muted">
                  Password reset links expire quickly to protect client files. Request a new link to continue.
                </p>
                <Button asChild>
                  <Link to="/forgot-password">Request a new reset link</Link>
                </Button>
              </div>
            ) : done ? (
              <div className="space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-success">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                  Password updated
                </h1>
                <p className="text-sm text-ink-muted">
                  Your password has been changed. Sign in with your new password and authenticator code.
                </p>
                <Button asChild>
                  <Link to="/sign-in">Sign in</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    Choose a new password
                  </h1>
                  <p className="text-sm text-ink-muted">
                    Two-factor verification remains active on your account.
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="reset-pass">New password</Label>
                  <Input
                    id="reset-pass"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <p className="text-xs text-ink-muted">{strengthHint}</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reset-confirm">Confirm new password</Label>
                  <Input
                    id="reset-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? 'Updating password…' : 'Update password'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
