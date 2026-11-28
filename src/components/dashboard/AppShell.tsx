import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertTriangle, WifiOff } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { usePracticeMutations, useScheduledAction } from '@/api/hooks';
import { formatEATDateTime } from '@/lib/dates';
import DashboardSidebar from '@/components/dashboard/DashboardSidebar';
import TopBar from '@/components/dashboard/TopBar';
import GlobalSearch from '@/components/dashboard/GlobalSearch';
import OnboardingWizard from '@/components/dashboard/OnboardingWizard';
import { SessionExpiredModal } from '@/components/SessionExpiredModal';

export const AppShell: React.FC = () => {
  const { user, needsOnboarding, completeOnboarding } = useAuth();
  const { pathname } = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const scheduledQuery = useScheduledAction();
  const { cancelAction } = usePracticeMutations();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const scheduled = scheduledQuery.data;

  const handleCancelScheduled = async () => {
    await cancelAction.mutateAsync();
    toast.success('Scheduled action cancelled.');
  };

  return (
    <div className="flex min-h-screen bg-paper text-ink-900">
      <DashboardSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Narrow Demo data ribbon */}
        <div className="flex items-center justify-between border-b border-hairline bg-row-hover px-4 py-1 text-xs text-ink-700 sm:px-6">
          <span className="font-medium">Demo data · In-memory preview records</span>
          <span className="hidden text-ink-muted sm:inline">East Africa Time (EAT)</span>
        </div>

        {/* Offline notice */}
        {!online && (
          <div className="flex items-center gap-2 border-b border-error/30 bg-error/10 px-4 py-2 text-xs font-medium text-error sm:px-6">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>You are offline. Changes cannot be saved until your connection returns.</span>
          </div>
        )}

        {/* Persistent 48-hour irreversible action banner */}
        {scheduled && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-error/30 bg-error/10 px-4 py-2 text-xs text-error sm:px-6">
            <span className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                Scheduled for {formatEATDateTime(scheduled.scheduledFor)} ({scheduled.targetLabel}).
              </span>
            </span>
            <button
              type="button"
              onClick={handleCancelScheduled}
              disabled={cancelAction.isPending}
              className="rounded-sm font-semibold underline underline-offset-2 transition-opacity duration-150 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        )}

        <TopBar onSearchOpen={() => setSearchOpen(true)} />

        <main className="flex-1 pb-20 md:pb-10">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8 sm:py-8">
            <Outlet />
          </div>
        </main>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />

      {needsOnboarding && user && (
        <OnboardingWizard
          open={needsOnboarding}
          onDone={() => {
            void completeOnboarding();
          }}
          userName={user.name}
        />
      )}

      <SessionExpiredModal />
    </div>
  );
};
