import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/dashboard/AppShell';
import {
  ForbiddenScreen,
  NotFoundScreen,
  OfflineScreen,
  ServerErrorScreen,
} from '@/components/SystemScreens';
import OverviewModule from '@/components/dashboard/modules/OverviewModule';
import ClientsModule from '@/components/dashboard/modules/ClientsModule';
import CasesModule from '@/components/dashboard/modules/CasesModule';
import CalendarModule from '@/components/dashboard/modules/CalendarModule';
import DocumentsModule from '@/components/dashboard/modules/DocumentsModule';
import TasksModule from '@/components/dashboard/modules/TasksModule';
import CommunicationsModule from '@/components/dashboard/modules/CommunicationsModule';
import LeadsModule from '@/components/dashboard/modules/LeadsModule';
import Index from '@/pages/Index';
import FirmWebsite from '@/pages/FirmWebsite';
import FirmInsightPage from '@/pages/FirmInsightPage';
import NotFound from '@/pages/NotFound';
import { ClientFilePage } from '@/pages/ClientFilePage';
import { CaseFilePage } from '@/pages/CaseFilePage';
import AccountSecurityPage from '@/pages/AccountSecurityPage';
import TeamPage from '@/pages/admin/TeamPage';
import AuditLogPage from '@/pages/admin/AuditLogPage';
import ExportPage from '@/pages/admin/ExportPage';
import SignInPage from '@/pages/auth/SignInPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';
import AcceptInvitePage from '@/pages/auth/AcceptInvitePage';
import SetupSecurityPage from '@/pages/auth/SetupSecurityPage';
import LostAuthenticatorPage from '@/pages/auth/LostAuthenticatorPage';
import ComponentsPreview from '@/pages/ComponentsPreview';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace state={{ from: location }} />;
  }
  return <>{children}</>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (user?.role !== 'admin') {
    return <NotFoundScreen />;
  }
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Sonner />
        <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/chambers" element={<FirmWebsite />} />
              <Route path="/chambers/insights/:slug" element={<FirmInsightPage />} />
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
              <Route path="/accept-invite" element={<AcceptInvitePage />} />
              <Route path="/accept-invite/:token" element={<AcceptInvitePage />} />
              <Route path="/setup-security" element={<SetupSecurityPage />} />
              <Route path="/lost-authenticator" element={<LostAuthenticatorPage />} />
              <Route
                path="/forbidden"
                element={
                  <div className="min-h-screen bg-paper text-ink-900">
                    <ForbiddenScreen />
                  </div>
                }
              />
              <Route
                path="/server-error"
                element={
                  <div className="min-h-screen bg-paper text-ink-900">
                    <ServerErrorScreen />
                  </div>
                }
              />
              <Route
                path="/offline"
                element={
                  <div className="min-h-screen bg-paper text-ink-900">
                    <OfflineScreen />
                  </div>
                }
              />
              <Route path="/components" element={<ComponentsPreview />} />

              <Route
                path="/app"
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route index element={<Navigate to="/app/today" replace />} />
                <Route path="today" element={<OverviewModule />} />
                <Route path="clients" element={<ClientsModule />} />
                <Route path="clients/:clientId" element={<ClientFilePage />} />
                <Route path="cases" element={<CasesModule />} />
                <Route path="cases/:caseId" element={<CaseFilePage />} />
                <Route path="calendar" element={<CalendarModule />} />
                <Route path="documents" element={<DocumentsModule />} />
                <Route path="tasks" element={<TasksModule />} />
                <Route path="communications" element={<CommunicationsModule />} />
                <Route path="leads" element={<LeadsModule />} />
                <Route path="account" element={<AccountSecurityPage />} />
                <Route
                  path="team"
                  element={
                    <RequireAdmin>
                      <TeamPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="audit"
                  element={
                    <RequireAdmin>
                      <AuditLogPage />
                    </RequireAdmin>
                  }
                />
                <Route
                  path="export"
                  element={
                    <RequireAdmin>
                      <ExportPage />
                    </RequireAdmin>
                  }
                />
                <Route path="*" element={<NotFoundScreen />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
