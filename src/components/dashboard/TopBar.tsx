import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Globe, LogOut, Search, Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFirmName } from '@/api/hooks';
import { Seal } from '@/components/Seal';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

interface TopBarProps {
  onSearchOpen: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ onSearchOpen }) => {
  const { user, logout } = useAuth();
  const { data: firmName } = useFirmName();
  const navigate = useNavigate();

  const roleText = user?.role === 'admin' ? 'Admin' : user?.role === 'attorney' ? 'Advocate' : 'Staff';

  const handleSignOut = async () => {
    await logout();
    navigate('/sign-in');
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-hairline bg-surface px-3 sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 md:hidden">
        <Seal size={20} />
        <span className="truncate font-serif text-sm font-medium text-ink-900">
          {firmName || 'Chambers of Demo & Associates'}
        </span>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label="Search records"
        onClick={onSearchOpen}
        className="h-9 shrink-0 justify-center border-hairline bg-paper px-2.5 font-normal text-ink-muted hover:bg-row-hover hover:text-ink-900 sm:w-full sm:max-w-xs sm:justify-between sm:px-3"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden truncate text-sm sm:inline">Search records…</span>
        </span>
        <kbd className="hidden rounded border border-hairline-strong bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-muted sm:inline-block">
          ⌘K
        </kbd>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex h-9 shrink-0 items-center gap-2 rounded-md border border-hairline bg-paper px-2.5 text-left transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
              {user?.name?.charAt(0) || 'A'}
            </span>
            <span className="hidden text-sm font-medium text-ink-900 sm:inline">{user?.name}</span>
            <span className="hidden text-xs text-ink-muted md:inline">· {roleText}</span>
            <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 border-hairline bg-surface">
          <DropdownMenuLabel className="font-normal">
            <div className="text-sm font-medium text-ink-900">{user?.name}</div>
            <div className="text-xs text-ink-muted">{user?.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-hairline" />
          <DropdownMenuItem onClick={() => navigate('/app/account')} className="cursor-pointer">
            <Shield className="mr-2 h-4 w-4 text-ink-700" />
            <span>Account & security</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate('/app/today')} className="cursor-pointer">
            <UserIcon className="mr-2 h-4 w-4 text-ink-700" />
            <span>Today&apos;s diary</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate('/chambers')} className="cursor-pointer">
            <Globe className="mr-2 h-4 w-4 text-ink-700" />
            <span>View firm website</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-hairline" />
          <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-error focus:text-error">
            <LogOut className="mr-2 h-4 w-4" />
            <span>Sign out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
};

export default TopBar;
