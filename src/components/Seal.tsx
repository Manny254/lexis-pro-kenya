import React from 'react';
import { PRIVILEGED_SEAL_LABEL } from '@/content/claims';

interface SealProps {
  size?: number;
  className?: string;
}

export const Seal: React.FC<SealProps> = ({ size = 20, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`shrink-0 text-brass ${className}`}
  >
    <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeWidth="1.25" strokeDasharray="1.8 1.4" />
    <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.2" />
    <path d="M12 7.2V16.8M8.7 9.6H15.3M8.7 9.6L7.3 13.1C7.3 13.85 8.1 14.3 8.7 14.3C9.3 14.3 10.1 13.85 10.1 13.1L8.7 9.6ZM15.3 9.6L13.9 13.1C13.9 13.85 14.7 14.3 15.3 14.3C15.9 14.3 16.7 13.85 16.7 13.1L15.3 9.6ZM9.8 16.8H14.2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PrivilegedSealMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-brass-text ${className}`}>
    <Seal size={20} />
    <span>{PRIVILEGED_SEAL_LABEL}</span>
  </span>
);
