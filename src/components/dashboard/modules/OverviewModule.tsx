import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Calendar, CheckSquare, Clock, FolderOpen, RefreshCw } from 'lucide-react';
import { useCases, useClients, useHearings, useTasks } from '@/api/hooks';
import { formatKenyanDate, formatRelativeDays, getDaysUntil } from '@/lib/dates';
import { PageHeader } from '@/components/PageHeader';
import { CaseStageBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const BlockError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <Card>
    <CardContent className="flex items-center justify-between gap-4 py-5">
      <div className="flex items-center gap-2 text-sm text-error">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RefreshCw className="h-3.5 w-3.5" />
        Retry
      </Button>
    </CardContent>
  </Card>
);

const BlockSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <Card>
    <CardContent className="divide-y divide-hairline p-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 p-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      ))}
    </CardContent>
  </Card>
);

const OverviewModule: React.FC = () => {
  const hearingsQ = useHearings();
  const tasksQ = useTasks();
  const casesQ = useCases();
  const clientsQ = useClients();

  const todayLabel = formatKenyanDate(new Date());

  const calendarItems = useMemo(() => {
    const hearings = (hearingsQ.data ?? [])
      .map(h => ({
        kind: 'hearing' as const,
        id: h.id,
        caseId: h.caseId,
        title: h.title,
        subtitle: h.court,
        date: h.date,
        time: h.time,
        days: getDaysUntil(h.date),
      }))
      .filter(item => item.days >= 0);

    const deadlines = (tasksQ.data ?? [])
      .filter(t => t.status !== 'Done')
      .map(t => ({
        kind: 'task' as const,
        id: t.id,
        caseId: t.caseId,
        title: t.title,
        subtitle: t.assignedTo,
        date: t.deadline,
        time: 'Deadline',
        days: getDaysUntil(t.deadline),
      }))
      .filter(item => item.days >= 0 && item.days <= 7);

    return [...hearings, ...deadlines].sort((a, b) => a.date.localeCompare(b.date));
  }, [hearingsQ.data, tasksQ.data]);

  const overdueTasks = useMemo(
    () => (tasksQ.data ?? []).filter(t => t.status !== 'Done' && getDaysUntil(t.deadline) < 0),
    [tasksQ.data],
  );

  const staleCases = useMemo(
    () =>
      (casesQ.data ?? []).filter(c => {
        if (c.stage === 'Closed') return false;
        const hearingDays = c.nextHearing ? getDaysUntil(c.nextHearing) : -1;
        const lastOpenedDays = c.lastOpened ? Math.abs(getDaysUntil(c.lastOpened)) : 0;
        return hearingDays < 0 || lastOpenedDays >= 14;
      }),
    [casesQ.data],
  );

  const recentCases = useMemo(() => {
    const list = [...(casesQ.data ?? [])];
    return list
      .sort((a, b) => (b.lastOpened || b.filingDate).localeCompare(a.lastOpened || a.filingDate))
      .slice(0, 5);
  }, [casesQ.data]);

  const caseById = useMemo(() => {
    const map = new Map<string, { caseNo: string; title: string }>();
    (casesQ.data ?? []).forEach(c => map.set(c.id, { caseNo: c.caseNo, title: c.title }));
    return map;
  }, [casesQ.data]);

  const clientById = useMemo(() => {
    const map = new Map<string, string>();
    (clientsQ.data ?? []).forEach(c => map.set(c.id, c.name));
    return map;
  }, [clientsQ.data]);

  const calendarLoading = hearingsQ.isLoading || tasksQ.isLoading || casesQ.isLoading;
  const calendarError = hearingsQ.isError || tasksQ.isError;

  const attentionLoading = tasksQ.isLoading || casesQ.isLoading;
  const attentionError = tasksQ.isError || casesQ.isError;

  const recentLoading = casesQ.isLoading || clientsQ.isLoading;
  const recentError = casesQ.isError;

  return (
    <div className="space-y-8">
      <PageHeader
        title={todayLabel}
        subtitle="Your chambers diary for hearings, deadlines, and open matters."
        action={
          <Button asChild size="sm">
            <Link to="/app/calendar">Open calendar</Link>
          </Button>
        }
      />

      {/* Block 1: On the calendar */}
      <section aria-labelledby="today-calendar-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="today-calendar-heading" className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
            On the calendar
          </h2>
          <Link
            to="/app/calendar"
            className="rounded-sm text-xs font-medium text-ink-700 transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            View full calendar
          </Link>
        </div>

        {calendarLoading ? (
          <BlockSkeleton rows={3} />
        ) : calendarError ? (
          <BlockError
            message="Could not load today's calendar items."
            onRetry={() => {
              void hearingsQ.refetch();
              void tasksQ.refetch();
            }}
          />
        ) : calendarItems.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-8 text-sm text-ink-muted">
              <Calendar className="h-4 w-4 shrink-0" />
              <span>Nothing on the calendar today.</span>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="divide-y divide-hairline p-0">
              {calendarItems.map(item => {
                const relCase = item.caseId ? caseById.get(item.caseId) : undefined;
                const urgent = item.days <= 3;
                const targetHref = item.caseId ? `/app/cases/${item.caseId}` : '/app/tasks';
                return (
                  <Link
                    key={`${item.kind}-${item.id}`}
                    to={targetHref}
                    className="flex flex-col gap-2 px-5 py-3.5 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {relCase && (
                          <span className="font-mono text-xs text-ink-700">{relCase.caseNo}</span>
                        )}
                        <span className="text-sm font-medium text-ink-900">{item.title}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                        <span className="whitespace-nowrap">
                          {formatKenyanDate(item.date)} · {item.time}
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">
                          ·
                        </span>
                        <span>{item.subtitle}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {urgent ? (
                        <Badge variant="error">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatRelativeDays(item.days)}
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatRelativeDays(item.days)}
                        </Badge>
                      )}
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}
      </section>

      {/* Block 2: Needs attention */}
      <section aria-labelledby="today-attention-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="today-attention-heading" className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
            Needs attention
          </h2>
          <Link
            to="/app/tasks"
            className="rounded-sm text-xs font-medium text-ink-700 transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            View all tasks
          </Link>
        </div>

        {attentionLoading ? (
          <BlockSkeleton rows={2} />
        ) : attentionError ? (
          <BlockError
            message="Could not check overdue tasks and stale matters."
            onRetry={() => {
              void tasksQ.refetch();
              void casesQ.refetch();
            }}
          />
        ) : overdueTasks.length === 0 && staleCases.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-8 text-sm text-ink-muted">
              <CheckSquare className="h-4 w-4 shrink-0 text-success" />
              <span>No overdue tasks or stale cases require attention.</span>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="divide-y divide-hairline p-0">
              {overdueTasks.map(task => {
                const daysOverdue = Math.abs(getDaysUntil(task.deadline));
                const relCase = task.caseId ? caseById.get(task.caseId) : undefined;
                return (
                  <Link
                    key={`overdue-${task.id}`}
                    to="/app/tasks"
                    className="flex flex-col gap-2 px-5 py-3.5 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {relCase && <span className="font-mono text-xs text-ink-700">{relCase.caseNo}</span>}
                        <span className="text-sm font-medium text-ink-900">{task.title}</span>
                      </div>
                      <p className="text-xs text-ink-muted">
                        Assigned to {task.assignedTo} · Due {formatKenyanDate(task.deadline)}
                      </p>
                    </div>
                    <Badge variant="error" className="self-start sm:self-center">
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                      Overdue · {daysOverdue}d
                    </Badge>
                  </Link>
                );
              })}

              {staleCases.map(cs => (
                <Link
                  key={`stale-${cs.id}`}
                  to={`/app/cases/${cs.id}`}
                  className="flex flex-col gap-2 px-5 py-3.5 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-ink-700">{cs.caseNo}</span>
                      <span className="text-sm font-medium text-ink-900">{cs.title}</span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {cs.court} · {cs.nextHearing ? `Last date · ${formatKenyanDate(cs.nextHearing)}` : 'No hearing date recorded'}
                    </p>
                  </div>
                  <Badge variant="warning" className="self-start sm:self-center">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Needs new date
                  </Badge>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </section>

      {/* Block 3: Recently opened */}
      <section aria-labelledby="today-recent-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="today-recent-heading" className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
            Recently opened
          </h2>
          <Link
            to="/app/cases"
            className="rounded-sm text-xs font-medium text-ink-700 transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            All cases
          </Link>
        </div>

        {recentLoading ? (
          <BlockSkeleton rows={3} />
        ) : recentError ? (
          <BlockError
            message="Could not load recently opened cases."
            onRetry={() => void casesQ.refetch()}
          />
        ) : recentCases.length === 0 ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-8 text-sm text-ink-muted">
              <FolderOpen className="h-4 w-4 shrink-0" />
              <span>No cases have been opened yet.</span>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="divide-y divide-hairline p-0">
              {recentCases.map(cs => (
                <Link
                  key={cs.id}
                  to={`/app/cases/${cs.id}`}
                  className="flex flex-col gap-2 px-5 py-3.5 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-ink-700">{cs.caseNo}</span>
                      <span className="text-sm font-medium text-ink-900">{cs.title}</span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {clientById.get(cs.clientId) || 'Client'} · {cs.advocate} · {cs.court}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <CaseStageBadge stage={cs.stage} />
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
};

export default OverviewModule;
