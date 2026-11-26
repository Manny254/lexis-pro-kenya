import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, FileQuestion, Lock, RefreshCw, WifiOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

function useSmartBack(fallback: string) {
  const navigate = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };
}

export const NotFoundScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const fallback = isAuthenticated ? '/app/today' : '/';
  const goBack = useSmartBack(fallback);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-start gap-4 pt-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-ink-700">
            <FileQuestion className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
              We can&apos;t find that record.
            </h1>
            <p className="text-sm text-ink-muted">
              It may have been moved, removed, or you may not have access to open it.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="secondary" onClick={goBack}>
              <ArrowLeft className="h-4 w-4" />
              Go back
            </Button>
            <Button onClick={() => navigate(isAuthenticated ? '/app/today' : '/sign-in')}>
              {isAuthenticated ? 'Back to Today' : 'Go to sign in'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export const ForbiddenScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const goBack = useSmartBack(isAuthenticated ? '/app/today' : '/');

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-start gap-4 pt-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-error">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
              Access restricted
            </h1>
            <p className="text-sm text-ink-muted">
              Your current role does not allow opening this area. Ask a firm admin if you need access.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={goBack}>
              <ArrowLeft className="h-4 w-4" />
              Go back
            </Button>
            <Button onClick={() => navigate(isAuthenticated ? '/app/today' : '/sign-in')}>
              {isAuthenticated ? 'Back to Today' : 'Go to sign in'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export const ServerErrorScreen: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const goBack = useSmartBack(isAuthenticated ? '/app/today' : '/');

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-start gap-4 pt-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-error">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
              Something went wrong on our side
            </h1>
            <p className="text-sm text-ink-muted">
              Your saved records are safe. Try reloading this page or return to Today.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => (onRetry ? onRetry() : window.location.reload())}>
              <RefreshCw className="h-4 w-4" />
              Try again
            </Button>
            <Button variant="secondary" onClick={goBack}>
              <ArrowLeft className="h-4 w-4" />
              Go back
            </Button>
            <Button variant="ghost" onClick={() => navigate(isAuthenticated ? '/app/today' : '/')}>
              {isAuthenticated ? 'Back to Today' : 'Home'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export const OfflineScreen: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => {
  const { isAuthenticated } = useAuth();
  const goBack = useSmartBack(isAuthenticated ? '/app/today' : '/');

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-start gap-4 pt-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-warning">
            <WifiOff className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-[26px] font-medium leading-[34px] text-ink-900">
              You appear to be offline
            </h1>
            <p className="text-sm text-ink-muted">
              Check your mobile data or chambers Wi-Fi and try again.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => (onRetry ? onRetry() : window.location.reload())}>
              <RefreshCw className="h-4 w-4" />
              Retry connection
            </Button>
            <Button variant="secondary" onClick={goBack}>
              <ArrowLeft className="h-4 w-4" />
              Go back
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
