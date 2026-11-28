import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { requestPasswordReset } from '@/api/auth';
import { BackButton } from '@/components/BackButton';
import { Seal } from '@/components/Seal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email.trim())) {
      setError('Enter a valid firm email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await requestPasswordReset(email);
      setSubmittedMsg(res.message);
    } finally {
      setLoading(false);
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
          <BackButton fallback="/sign-in" label="Back" />
        </div>

        <Card>
          <CardContent className="p-6">
            {submittedMsg ? (
              <div className="space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-success">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                  Check your inbox
                </h1>
                <p className="text-sm text-ink-700">{submittedMsg}</p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button asChild>
                    <Link to="/sign-in">Back to sign in</Link>
                  </Button>
                  <Link
                    to="/reset-password/valid-token"
                    className="rounded-sm text-xs text-ink-muted transition-colors duration-150 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Preview reset link
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                    Reset password
                  </h1>
                  <p className="text-sm text-ink-muted">
                    Enter your firm email address. We will send a time-limited link if the account is active.
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="forgot-email">Email address</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending instructions…' : 'Send reset instructions'}
                </Button>

                <Link
                  to="/sign-in"
                  className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to sign in
                </Link>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
