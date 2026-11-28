import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { requestLostAuthenticatorReview } from '@/api/admin';
import { BackButton } from '@/components/BackButton';
import { Seal } from '@/components/Seal';
import { RECOVERY_PRIVILEGED_NOTICE } from '@/content/claims';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const LostAuthenticatorPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ reference: string; notifiedAdmins: number } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email.trim())) {
      setError('Enter your firm email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestLostAuthenticatorReview(email.trim());
      setResult(res);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-paper px-4 py-12 text-ink-900">
      <div className="mx-auto w-full max-w-[480px] space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Seal size={24} />
            <span className="font-serif text-lg font-medium text-ink-900">Lexis Pro Kenya</span>
          </div>
          <BackButton fallback="/sign-in" label="Back" />
        </div>

        <Card>
          <CardContent className="space-y-5 p-6">
            <div className="space-y-1">
              <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
                Lost your authenticator?
              </h1>
              <p className="text-sm text-ink-muted">
                Start with a saved recovery code. Only request an admin reset if all recovery codes are unavailable.
              </p>
            </div>

            <div className="rounded-card border border-hairline bg-paper p-4 text-sm">
              <div className="flex items-center gap-2 font-medium text-ink-900">
                <KeyRound className="h-4 w-4 text-brass-text" />
                <span>Option 1: Use a recovery code (immediate)</span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                On the sign-in verification step, select &ldquo;Use a recovery code&rdquo; and enter one of your 10 saved single-use codes.
              </p>
              <Link
                to="/sign-in"
                className="mt-2 inline-block rounded-sm text-xs font-medium text-ink-900 underline underline-offset-2 transition-colors duration-150 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Return to sign in
              </Link>
            </div>

            {result ? (
              <div className="space-y-3 rounded-card border border-success/30 bg-success/10 p-4 text-xs text-ink-900">
                <div className="flex items-center gap-2 font-semibold text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Reset request logged ({result.reference})</span>
                </div>
                <p className="text-ink-700">
                  All {result.notifiedAdmins} active firm administrator(s) have been notified and recorded in the audit log. A mandatory waiting period applies before your authenticator can be cleared.
                </p>
                <Button asChild variant="secondary" size="sm">
                  <Link to="/sign-in">Back to sign in</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4 border-t border-hairline pt-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-ink-900">
                    Option 2: Request firm administrator verification
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {RECOVERY_PRIVILEGED_NOTICE}
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="lost-email">Firm email address</Label>
                  <Input
                    id="lost-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <Button type="submit" variant="secondary" className="w-full" disabled={submitting}>
                  {submitting ? 'Submitting request…' : 'Submit recovery request to firm admins'}
                </Button>
              </form>
            )}

            <Link
              to="/sign-in"
              className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LostAuthenticatorPage;
