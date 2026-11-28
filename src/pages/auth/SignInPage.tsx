import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { IS_DEMO_MODE } from '@/config';
import { DEMO_EXPIRED_CODE } from '@/data/demoUsers';
import {
  getDemoAccounts,
  signInWithPassword,
  verifyTwoFactorCode,
  type DemoAccountInfo,
  type SignInChallenge,
} from '@/api/auth';
import { useAuth } from '@/contexts/AuthContext';
import { Seal } from '@/components/Seal';
import { SIGN_IN_PRIVILEGED_FOOTER } from '@/content/claims';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';

const SignInPage: React.FC = () => {
  const { isAuthenticated, setAuthenticatedUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/app/today';

  const [step, setStep] = useState<'credentials' | 'verify'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [credError, setCredError] = useState('');
  const [lockoutSec, setLockoutSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [challenge, setChallenge] = useState<SignInChallenge | null>(null);
  const [verifyMode, setVerifyMode] = useState<'totp' | 'recovery'>('totp');
  const [otpCode, setOtpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [verifyError, setVerifyError] = useState('');

  const emailRef = useRef<HTMLInputElement>(null);
  const recoveryRef = useRef<HTMLInputElement>(null);

  const demoAccounts = IS_DEMO_MODE ? getDemoAccounts() : [];

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSec(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSec]);

  if (isAuthenticated) {
    return <Navigate to={fromPath} replace />;
  }

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSec > 0) return;
    setCredError('');

    if (!email.trim() || !password) {
      setCredError('Enter your email address and password.');
      emailRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await signInWithPassword(email, password);
      setChallenge(res);
      setStep('verify');
      setVerifyMode('totp');
      setOtpCode('');
      setRecoveryCode('');
      setVerifyError('');
    } catch (err) {
      const error = err as Error & { lockoutRemaining?: number };
      if (error.lockoutRemaining) {
        setLockoutSec(error.lockoutRemaining);
      }
      setCredError(error.message || 'Email or password is incorrect.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setVerifyError('');

    const code = verifyMode === 'totp' ? otpCode : recoveryCode;
    if (verifyMode === 'totp' && code.trim().length !== 6) {
      setVerifyError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    if (verifyMode === 'recovery' && !code.trim()) {
      setVerifyError('Enter one of your saved recovery codes.');
      recoveryRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await verifyTwoFactorCode(challenge.challengeId, code, verifyMode);
      setAuthenticatedUser(result.user, result.needsOnboarding);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setVerifyError((err as Error).message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc: DemoAccountInfo) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setCredError('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-paper px-4 py-8 text-ink-900">
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/chambers"
            className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Public chambers site
          </Link>
          <span className="text-hairline-strong">·</span>
          <Link
            to="/"
            className="rounded-sm text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Lexis Pro
          </Link>
        </div>
        <span className="text-xs text-ink-muted">East Africa Time (EAT)</span>
      </div>

      <div className="mx-auto my-8 w-full max-w-[440px] space-y-5">
        <div className="flex flex-col items-start gap-3">
          <div className="flex items-center gap-2.5">
            <Seal size={26} />
            <span className="font-serif text-lg font-medium text-ink-900">Lexis Pro Kenya</span>
          </div>
          <p className="text-sm text-ink-700">Your clients&apos; files stay yours.</p>
        </div>

        <Card>
          <CardContent className="p-6">
            {step === 'credentials' ? (
              <form onSubmit={handleCredentialsSubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    Sign in to chambers
                  </h1>
                  <p className="text-sm text-ink-muted">
                    Enter your firm email and password to continue to two-factor verification.
                  </p>
                </div>

                {lockoutSec > 0 && (
                  <div className="flex items-start gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Too many failed sign-in attempts. Please wait{' '}
                      <strong className="font-mono tabular-nums">{lockoutSec}s</strong> before trying again.
                    </span>
                  </div>
                )}

                {credError && lockoutSec === 0 && (
                  <div className="flex items-start gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{credError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="signin-email">Email address</Label>
                  <Input
                    ref={emailRef}
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    disabled={lockoutSec > 0}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="signin-password">Password</Label>
                    <Link
                      to="/forgot-password"
                      className="rounded-sm text-xs font-medium text-ink-700 underline-offset-2 transition-colors duration-150 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    id="signin-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    disabled={lockoutSec > 0}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submitting || lockoutSec > 0}>
                  {submitting ? 'Checking credentials…' : 'Continue'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifySubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-brass-text" />
                    <span>Two-factor verification · {challenge?.email}</span>
                  </div>
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    {verifyMode === 'totp' ? 'Enter 6-digit code' : 'Enter recovery code'}
                  </h1>
                  <p className="text-sm text-ink-muted">
                    {verifyMode === 'totp'
                      ? 'Open your authenticator app and enter the current 6-digit code.'
                      : 'Enter one of your single-use recovery codes saved during setup.'}
                  </p>
                </div>

                {verifyError && (
                  <div className="flex items-start gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{verifyError}</span>
                  </div>
                )}

                {verifyMode === 'totp' ? (
                  <div className="space-y-2">
                    <Label htmlFor="otp-code">Authenticator code</Label>
                    <InputOTP
                      id="otp-code"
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
                    {IS_DEMO_MODE && (
                      <p className="text-xs text-ink-muted">
                        In this preview, any 6 digits work (use 000000 to test an invalid code or {DEMO_EXPIRED_CODE} for an expired code).
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="recovery-code">Recovery code</Label>
                    <Input
                      ref={recoveryRef}
                      id="recovery-code"
                      value={recoveryCode}
                      onChange={e => setRecoveryCode(e.target.value)}
                      className="font-mono uppercase"
                    />
                    <p className="text-xs text-ink-muted">Format: XXXX-XXXX (each code works once).</p>
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Verifying…' : 'Verify and sign in'}
                </Button>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyMode(m => (m === 'totp' ? 'recovery' : 'totp'));
                      setVerifyError('');
                    }}
                    className="inline-flex items-center gap-1 rounded-sm font-medium text-ink-700 transition-colors duration-150 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {verifyMode === 'totp' ? 'Use a recovery code' : 'Use 6-digit authenticator code'}
                  </button>
                  <Link
                    to="/lost-authenticator"
                    className="rounded-sm text-ink-muted transition-colors duration-150 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Lost authenticator?
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setVerifyError('');
                  }}
                  className="rounded-sm text-xs text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Back to email and password
                </button>
              </form>
            )}
          </CardContent>
        </Card>

        {IS_DEMO_MODE && demoAccounts.length > 0 && step === 'credentials' && (
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Demo workspace accounts
                </span>
                <span className="text-[11px] text-ink-muted">Click to fill</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {demoAccounts.map(acc => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemo(acc)}
                    className="flex flex-col gap-1 rounded-md border border-hairline bg-paper px-3 py-2 text-left text-xs transition-colors duration-150 hover:bg-row-hover active:bg-row-hover/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-ink-900">{acc.label}</div>
                      <div className="text-ink-muted">{acc.description}</div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-ink-700">{acc.email}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between text-xs text-ink-muted">
          <Link
            to="/accept-invite/demo-invite-valid"
            className="rounded-sm transition-colors duration-150 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Preview invitation link
          </Link>
          <Link
            to="/lost-authenticator"
            className="rounded-sm transition-colors duration-150 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Account recovery help
          </Link>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[440px] text-center text-xs text-ink-muted">
        {SIGN_IN_PRIVILEGED_FOOTER}
      </div>
    </div>
  );
};

export default SignInPage;
