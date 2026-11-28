import React from 'react';
import { PrivilegedSealMark } from '@/components/Seal';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showSeal?: boolean;
  action?: React.ReactNode;
  backLink?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  showSeal = true,
  action,
  backLink,
}) => (
  <header className="mb-6 border-b border-hairline pb-4">
    {backLink && <div className="mb-2">{backLink}</div>}
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0 space-y-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="font-serif text-[32px] font-medium leading-[40px] tracking-tight text-ink-900">
            {title}
          </h1>
          {showSeal && <PrivilegedSealMark />}
        </div>
        {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action && (
        <div className="flex shrink-0 flex-wrap items-center gap-3 sm:pt-1">
          {action}
        </div>
      )}
    </div>
  </header>
);
