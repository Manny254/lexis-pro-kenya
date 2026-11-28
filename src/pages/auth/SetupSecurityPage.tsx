import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Copy, Download, Printer } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { completeSecuritySetup } from '@/api/auth';
import { useAuth } from '@/contexts/AuthContext';
import { BackButton } from '@/components/BackButton';
import { QrCodeMark } from '@/components/QrCodeMark';
import { Seal } from '@/components/Seal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import type { User } from '@/types';

interface SetupLocationState {
  email?: string;
  password?: string;
  totpSecret?: string;
  firmName?: string;
}

const SetupSecurityPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuthenticatedUser } = useAuth();
  const state = (location.state as SetupLocationState | null) || {};

  const [email, setEmail] = useState(state.email || 'samuel.k@example.test');
  const [password, setPassword] = useState(state.password || '');
  const [showManualKey, setShowManualKey] = useState(false);
  const [qrUnavailable, setQrUnavailable] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [step, setStep] = useState<'pair' | 'recovery'>('pair');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [savedChecked, setSavedChecked] = useState(false);

  const totpSecret = state.totpSecret || 'JBSWY3DPEHPK3PXPNEW';
  const otpUri = `otpauth://totp/LexisProKenya:${encodeURIComponent(email)}?secret=${totpSecret}&issuer=LexisProKenya`;

  const strengthHint =
    password.length === 0
      ? 'At least 10 characters.'
      : password.length < 10
        ? 'Needs at least 10 characters.'
        : 'Password strength is sufficient.';

  const copyManualKey = async () => {
    try {
      await navigator.clipboard.writeText(totpSecret);
      toast.success('Authenticator setup key copied.');
    } catch {
      toast('Copy the key manually from the field above.');
    }
  };

  const handlePairSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!state.password && password.length < 10) {
      setError('Password must be at least 10 characters.');
      return;
    }
    if (otpCode.trim().length !== 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setSubmitting(true);
    try {
      const effectivePassword = password || state.password || '';
      if (effectivePassword.length < 10) {
        setError('Password must be at least 10 characters.');
        setSubmitting(false);
        return;
      }
      const res = await completeSecuritySetup({
        email,
        password: effectivePassword,
        otpCode,
      });
      setPendingUser(res.user);
      setRecoveryCodes(res.recoveryCodes);
      setStep('recovery');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadCodes = () => {
    const content = [
      'Lexis Pro Kenya — Two-Factor Recovery Codes',
      `Account: ${email}`,
      '',
      'Each code can be used once if you lose access to your authenticator app.',
      '',
      ...recoveryCodes,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lexis-pro-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('Recovery codes downloaded.');
  };

  const handleFinish = () => {
    if (!pendingUser || !savedChecked) return;
    setAuthenticatedUser(pendingUser, false);
    navigate('/app/today', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-paper px-4 py-10 text-ink-900">
      <div className="mx-auto w-full max-w-[520px] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Seal size={24} />
            <span className="font-serif text-lg font-medium text-ink-900">Lexis Pro Kenya</span>
          </div>
          <BackButton fallback="/sign-in" label="Back to sign in" />
        </div>

        <Card>
          <CardContent className="p-6">
            {step === 'pair' ? (
              <form onSubmit={handlePairSubmit} noValidate className="space-y-5">
                <div className="space-y-1">
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    Set up two-factor security
                  </h1>
                  <p className="text-sm text-ink-muted">
                    Every chambers account uses an authenticator app before opening client files.
                  </p>
                </div>

                {!state.email && (
                  <div className="space-y-1.5">
                    <Label htmlFor="setup-email">Firm email</Label>
                    <Input
                      id="setup-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />
                  </div>
                )}

                {!state.password && (
                  <div className="space-y-1.5">
                    <Label htmlFor="setup-password">Password</Label>
                    <Input
                      id="setup-password"
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                    <p className="text-xs text-ink-muted">{strengthHint}</p>
                  </div>
                )}

                <div className="space-y-3 rounded-card border border-hairline bg-paper p-4">
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    {!qrUnavailable ? (
                      <QrCodeMark value={otpUri} size={132} />
                    ) : (
                      <div className="flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-md border border-hairline bg-surface p-3 text-center text-xs text-ink-muted">
                        QR image unavailable. Use the manual setup key.
                      </div>
                    )}
                    <div className="space-y-2 text-xs text-ink-700">
                      <p className="font-medium text-ink-900">1. Scan with your authenticator app</p>
                      <p>
                        Use Google Authenticator, 1Password, Authy, or Microsoft Authenticator on your phone.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setShowManualKey(s => !s)}
                          className="rounded-sm font-medium text-ink-900 underline underline-offset-2 transition-colors duration-150 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          {showManualKey ? 'Hide manual key' : 'Enter key manually'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQrUnavailable(v => !v);
                            setShowManualKey(true);
                          }}
                          className="rounded-sm text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          {qrUnavailable ? 'Show QR code' : "QR won't scan?"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {(showManualKey || qrUnavailable) && (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-hairline bg-surface px-3 py-2">
                      <code className="font-mono text-xs text-ink-900">{totpSecret}</code>
                      <Button type="button" variant="secondary" size="sm" onClick={copyManualKey}>
                        <Copy className="h-3.5 w-3.5" />
                        Copy key
                      </Button>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="setup-otp">2. Enter the 6-digit code shown in your app</Label>
                  <InputOTP
                    id="setup-otp"
                    maxLength={6}
                    value={otpCode}
                    onChange={val => setOtpCode(val)}
                  >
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

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Verifying…' : 'Verify and generate recovery codes'}
                </Button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    Save your recovery codes
                  </h1>
                  <p className="text-sm text-ink-muted">
                    Store these 10 single-use codes offline. They are the fastest way back into your account if you lose your phone.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-card border border-hairline bg-paper p-4">
                  {recoveryCodes.map(code => (
                    <div
                      key={code}
                      className="rounded border border-hairline bg-surface px-3 py-1.5 text-center font-mono text-xs text-ink-900"
                    >
                      {code}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={handleDownloadCodes}>
                    <Download className="h-3.5 w-3.5" />
                    Download (.txt)
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </Button>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-hairline bg-paper p-3 text-xs text-ink-700 transition-colors duration-150 hover:bg-row-hover focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                  <Checkbox
                    checked={savedChecked}
                    onCheckedChange={v => setSavedChecked(v === true)}
                    className="mt-0.5"
                  />
                  <span>I have saved these recovery codes in a secure place.</span>
                </label>

                <Button
                  type="button"
                  className="w-full"
                  disabled={!savedChecked}
                  onClick={handleFinish}
                >
                  <Check className="h-4 w-4" />
                  Enter chambers workspace
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SetupSecurityPage;
