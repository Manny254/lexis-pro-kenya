import React, { useMemo, useState } from 'react';
import { AlertCircle, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuditLogs, useChainStatus, usePracticeMutations, useTeamMembers } from '@/api/hooks';
import { formatEATDateTime, formatEATTime, formatKenyanDate } from '@/lib/dates';
import type { AuditLogEntry, UserRole } from '@/types';
import { BackButton } from '@/components/BackButton';
import { PageHeader } from '@/components/PageHeader';
import { RoleBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const ACTION_TYPES = [
  'ALL',
  'Signed in',
  'Signed out',
  'Viewed record',
  'Created record',
  'Updated record',
  'Deleted record',
  'Recorded consent',
  'Invited member',
  'Changed role',
  'Deactivated member',
  'Exported firm data',
  'Updated security',
  'Scheduled irreversible action',
  'Cancelled irreversible action',
];

const AuditLogPage: React.FC = () => {
  const [actorFilter, setActorFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [rangeFilter, setRangeFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');

  const logsQ = useAuditLogs({ actor: actorFilter, action: actionFilter, range: rangeFilter });
  const chainQ = useChainStatus();
  const teamQ = useTeamMembers();
  const { verifyChain } = usePracticeMutations();

  const logs = useMemo(() => logsQ.data ?? [], [logsQ.data]);
  const chain = chainQ.data;

  const roleByEmail = useMemo(() => {
    const map = new Map<string, UserRole>();
    (teamQ.data ?? []).forEach(m => map.set(m.email.toLowerCase(), m.role));
    return map;
  }, [teamQ.data]);

  const actorNames = useMemo(() => {
    const names = new Set<string>();
    (teamQ.data ?? []).forEach(m => names.add(m.name));
    logs.forEach(l => names.add(l.actorName));
    return Array.from(names);
  }, [teamQ.data, logs]);

  const groupedByDay = useMemo(() => {
    const groups = new Map<string, AuditLogEntry[]>();
    logs.forEach(entry => {
      const dayKey = entry.timestamp.split('T')[0];
      const list = groups.get(dayKey) ?? [];
      list.push(entry);
      groups.set(dayKey, list);
    });
    return Array.from(groups.entries());
  }, [logs]);

  const clearFilters = () => {
    setActorFilter('ALL');
    setActionFilter('ALL');
    setRangeFilter('all');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        subtitle="Read-only record of access, record changes, consent entries, and security actions."
        showSeal={false}
        backLink={<BackButton fallback="/app/today" />}
      />

      {/* Integrity bar */}
      {chain && (
        <Card className={chain.verified ? 'border-hairline' : 'border-error/40 bg-error/5'}>
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {chain.verified ? (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brass/50 bg-brass/10 text-brass-text">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              ) : (
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-error/40 bg-error/10 text-error">
                  <ShieldAlert className="h-4 w-4" />
                </div>
              )}
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      chain.verified ? 'text-sm font-medium text-ink-900' : 'text-sm font-medium text-error'
                    }
                  >
                    {chain.verified ? 'Chain verified' : 'Integrity check needs attention'}
                  </span>
                  <span className="text-xs text-ink-muted">
                    Last checked {formatEATDateTime(chain.lastCheckedAt)}
                  </span>
                </div>
                <p className="text-xs text-ink-700">
                  {chain.verified
                    ? 'Every entry is linked to the previous record. This log cannot be edited or deleted.'
                    : chain.detail || 'A hash link mismatch was found. Re-verify the chain or export an archive.'}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={verifyChain.isPending}
                onClick={() => void verifyChain.mutateAsync(false)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {chain.verified ? 'Verify chain' : 'Re-verify'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by person"
          value={actorFilter}
          onChange={e => setActorFilter(e.target.value)}
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="ALL">All people</option>
          {actorNames.map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by action"
          value={actionFilter}
          onChange={e => setActionFilter(e.target.value)}
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          {ACTION_TYPES.map(a => (
            <option key={a} value={a}>
              {a === 'ALL' ? 'All actions' : a}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by date range"
          value={rangeFilter}
          onChange={e => setRangeFilter(e.target.value as 'all' | 'today' | '7d' | '30d')}
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="all">All dates</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>

        {(actorFilter !== 'ALL' || actionFilter !== 'ALL' || rangeFilter !== 'all') && (
          <Button variant="link" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Timeline grouped by day */}
      {logsQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : logsQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load audit log.
            </span>
            <Button variant="secondary" size="sm" onClick={() => logsQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : groupedByDay.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-base font-medium text-ink-900">Nothing matches these filters</p>
            <p className="mt-1 text-sm text-ink-muted">Adjust your filters to view recorded entries.</p>
            <Button variant="link" onClick={clearFilters} className="mt-2">
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(([day, entries]) => (
            <section key={day} className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                {formatKenyanDate(day)}
              </h2>
              <Card>
                <div className="divide-y divide-hairline">
                  {entries.map(entry => (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-medium text-ink-900">{entry.actorName}</span>
                          {entry.actorEmail.toLowerCase() === 'system@example.test' && !entry.actorRole ? (
                            <Badge variant="neutral">Website</Badge>
                          ) : (
                            <RoleBadge role={entry.actorRole ?? roleByEmail.get(entry.actorEmail.toLowerCase()) ?? 'staff'} />
                          )}
                          <span className="text-ink-700">{entry.action}</span>
                          <span className="font-medium text-ink-900">{entry.recordLabel}</span>
                          <Badge variant="neutral">{entry.recordType}</Badge>
                        </div>
                        <div className="font-mono text-[11px] text-ink-muted">
                          Digest {entry.hashPreview || entry.id}
                        </div>
                      </div>
                      <div className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
                        {formatEATTime(entry.timestamp)}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default AuditLogPage;
