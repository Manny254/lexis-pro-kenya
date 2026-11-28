import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CalendarCheck2,
  CheckSquare,
  Download,
  FolderOpen,
  History,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  Settings,
  Sparkles,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import { FEATURES } from '@/config';
import { useAuth } from '@/contexts/AuthContext';
import { useFirmName } from '@/api/hooks';
import { Seal } from '@/components/Seal';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRACTICE_NAV: NavItem[] = [
  { to: '/app/today', label: 'Today', icon: CalendarCheck2 },
  { to: '/app/clients', label: 'Clients', icon: Users },
  { to: '/app/cases', label: 'Cases', icon: Briefcase },
  { to: '/app/calendar', label: 'Calendar', icon: Calendar },
  { to: '/app/documents', label: 'Documents', icon: FolderOpen },
  { to: '/app/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/app/communications', label: 'Communications', icon: MessageSquare },
  { to: '/app/leads', label: 'Leads', icon: UserPlus },
  ...(FEATURES.aiDrafts ? [{ to: '/app/ai', label: 'AI Drafts', icon: Sparkles }] : []),
];

const ADMIN_NAV: NavItem[] = [
  { to: '/app/team', label: 'Team', icon: UsersRound },
  { to: '/app/audit', label: 'Audit log', icon: History },
  { to: '/app/export', label: 'Export', icon: Download },
];

const DashboardSidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { data: firmName } = useFirmName();
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const linkClass = (isActive: boolean) =>
    `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium ring-offset-background transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-[768px]:max-[1099px]:justify-center min-[768px]:max-[1099px]:px-0 ${
      isActive
        ? 'bg-row-hover text-ink-900'
        : 'text-ink-700 hover:bg-row-hover/70 hover:text-ink-900 active:bg-row-hover'
    }`;

  const handleMobileNav = (to: string) => {
    setMoreOpen(false);
    navigate(to);
  };

  return (
    <>
      {/* Desktop (232px) & Tablet icon rail (64px below 1100px) */}
      <aside className="hidden md:flex md:flex-col md:shrink-0 md:border-r md:border-hairline md:bg-surface md:w-16 min-[1100px]:w-[232px]">
        <div className="flex h-14 items-center gap-2.5 border-b border-hairline px-4 min-[768px]:max-[1099px]:justify-center min-[768px]:max-[1099px]:px-2">
          <Seal size={20} />
          <span className="line-clamp-2 font-serif text-[13px] font-medium leading-tight text-ink-900 min-[768px]:max-[1099px]:hidden">
            {firmName || 'Chambers of Demo & Associates'}
          </span>
        </div>

        <nav aria-label="Primary" className="flex-1 space-y-6 overflow-y-auto px-2.5 py-4">
          <div className="space-y-0.5">
            {PRACTICE_NAV.map(item => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) => linkClass(isActive)}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate min-[768px]:max-[1099px]:hidden">{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          {isAdmin && (
            <div className="space-y-0.5 border-t border-hairline pt-4">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted min-[768px]:max-[1099px]:hidden">
                Firm Admin
              </p>
              {ADMIN_NAV.map(item => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={({ isActive }) => linkClass(isActive)}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate min-[768px]:max-[1099px]:hidden">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </nav>

        <div className="border-t border-hairline p-2.5">
          <NavLink
            to="/app/account"
            title="Account & security"
            className={({ isActive }) => linkClass(isActive)}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span className="truncate min-[768px]:max-[1099px]:hidden">Account & security</span>
          </NavLink>
        </div>
      </aside>

      {/* Mobile bottom tab bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-hairline bg-surface px-2 md:hidden"
      >
        {[
          { to: '/app/today', label: 'Today', icon: CalendarCheck2 },
          { to: '/app/clients', label: 'Clients', icon: Users },
          { to: '/app/cases', label: 'Cases', icon: Briefcase },
        ].map(tab => {
          const Icon = tab.icon;
          const active = location.pathname.startsWith(tab.to);
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                active ? 'text-ink-900' : 'text-ink-muted hover:text-ink-900 active:bg-row-hover'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-md py-1 text-[11px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 active:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <MoreHorizontal className="h-4 w-4" />
              <span>More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-modal border-hairline bg-surface">
            <SheetHeader className="pb-2 text-left">
              <SheetTitle className="flex items-center gap-2 font-serif text-lg font-medium text-ink-900">
                <Seal size={20} />
                <span>{firmName || 'Chambers of Demo & Associates'}</span>
              </SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-2 gap-1.5 py-3">
              {PRACTICE_NAV.slice(3).map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => handleMobileNav(item.to)}
                    className="flex items-center gap-2 rounded-md border border-hairline bg-paper px-3 py-2.5 text-left text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-row-hover active:bg-hairline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <Icon className="h-4 w-4 text-ink-700" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              {isAdmin &&
                ADMIN_NAV.map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => handleMobileNav(item.to)}
                      className="flex items-center gap-2 rounded-md border border-hairline bg-paper px-3 py-2.5 text-left text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-row-hover active:bg-hairline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <Icon className="h-4 w-4 text-ink-700" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              <button
                type="button"
                onClick={() => handleMobileNav('/app/account')}
                className="flex items-center gap-2 rounded-md border border-hairline bg-paper px-3 py-2.5 text-left text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-row-hover active:bg-hairline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Settings className="h-4 w-4 text-ink-700" />
                <span>Account</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  setMoreOpen(false);
                  await logout();
                  navigate('/sign-in');
                }}
                className="flex items-center gap-2 rounded-md border border-error/40 bg-paper px-3 py-2.5 text-left text-sm font-medium text-error transition-colors duration-150 hover:bg-error/10 active:bg-error/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </>
  );
};

export default DashboardSidebar;
