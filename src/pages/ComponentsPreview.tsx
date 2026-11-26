import React from 'react';
import { BackButton } from '@/components/BackButton';
import LeadsModule from '@/components/dashboard/modules/LeadsModule';

const ComponentsPreview: React.FC = () => (
  <div className="min-h-screen bg-paper px-6 py-8 text-ink-900">
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="space-y-2 border-b border-hairline pb-4">
        <BackButton fallback="/" label="Back" />
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
          Component Preview
        </p>
        <h1 className="font-serif text-[28px] font-medium text-ink-900">
          Practice Workspace Modules
        </h1>
      </div>
      <LeadsModule />
    </div>
  </div>
);

export default ComponentsPreview;
