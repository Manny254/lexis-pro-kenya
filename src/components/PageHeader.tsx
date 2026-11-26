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
  <div className="mb-6 flex flex-col gap-3 border-b border-hairline pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="space-y-1">
      {backLink && <div className="mb-1">{backLink}</div>}
      {showSeal && (
        <div className="mb-1">
          <PrivilegedSealMark />
        </div>
      )}
      <h1 className="font-serif text-[32px] font-medium leading-[40px] tracking-tight text-ink-900">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
    </div>
    {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
  </div>
);
