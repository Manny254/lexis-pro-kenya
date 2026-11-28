import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Calendar, CheckSquare, Clock, Edit2, FolderOpen, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCase, useClients, useDocuments, useHearings, useTasks } from '@/api/hooks';
import { formatKenyanDate, formatRelativeDays, getDaysUntil } from '@/lib/dates';
import { BackButton } from '@/components/BackButton';
import { PageHeader } from '@/components/PageHeader';
import { CaseStageBadge, TaskStatusBadge } from '@/components/StatusBadge';
import { ConsentPanel } from '@/components/ConsentPanel';
import { NotFoundScreen } from '@/components/SystemScreens';
import { CaseFormDialog } from '@/components/dashboard/modules/CasesModule';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const CaseFilePage: React.FC = () => {
  const { caseId = '' } = useParams<{ caseId: string }>();
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'attorney';

  const caseQ = useCase(caseId);
  const clientsQ = useClients();
  const hearingsQ = useHearings();
  const docsQ = useDocuments();
  const tasksQ = useTasks();

  const [editing, setEditing] = useState(false);

  if (caseQ.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (caseQ.isError) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between py-8">
          <span className="flex items-center gap-2 text-sm text-error">
            <AlertCircle className="h-4 w-4" />
            Could not load case file.
          </span>
          <Button variant="secondary" size="sm" onClick={() => caseQ.refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!caseQ.data) {
    return <NotFoundScreen />;
  }

  const cs = caseQ.data;
  const client = (clientsQ.data ?? []).find(c => c.id === cs.clientId);
  const relHearings = (hearingsQ.data ?? []).filter(h => h.caseId === cs.id);
  const relDocs = (docsQ.data ?? []).filter(d => d.caseId === cs.id);
  const relTasks = (tasksQ.data ?? []).filter(t => t.caseId === cs.id);
  const days = getDaysUntil(cs.nextHearing);

  return (
    <div className="space-y-6">
      <PageHeader
        title={cs.title}
        subtitle={`${cs.court}`}
        backLink={
          <div className="flex items-center gap-3">
            <BackButton fallback="/app/cases" label="Back" />
            <span className="text-hairline-strong">·</span>
            <Link
              to="/app/cases"
              className="rounded-sm text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              All cases
            </Link>
          </div>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <CaseStageBadge stage={cs.stage} />
            <Badge variant={cs.nextHearing && days >= 0 && days <= 3 ? 'error' : 'neutral'}>
              <Clock className="h-3 w-3" aria-hidden="true" />
              {!cs.nextHearing
                ? 'No date set'
                : days < 0
                  ? `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ago`
                  : formatRelativeDays(days)}
            </Badge>
            {canEdit && (
              <Button size="sm" onClick={() => setEditing(true)}>
                <Edit2 className="h-3.5 w-3.5" />
                Edit case
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="flex h-auto flex-wrap justify-start gap-1 border border-hairline bg-surface p-1">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="hearings">Hearings ({relHearings.length})</TabsTrigger>
              <TabsTrigger value="documents">Documents ({relDocs.length})</TabsTrigger>
              <TabsTrigger value="tasks">Tasks ({relTasks.length})</TabsTrigger>
              <TabsTrigger value="consent">Consent</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <Card>
                <CardContent className="space-y-3 pt-6">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
                    Proceedings summary
                  </h2>
                  <p className="text-[15px] leading-6 text-ink-700">
                    {cs.description || 'No proceedings summary recorded yet.'}
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="hearings">
              <Card>
                <CardContent className="divide-y divide-hairline p-0">
                  {relHearings.length === 0 ? (
                    <div className="flex items-center gap-3 p-6 text-sm text-ink-muted">
                      <Calendar className="h-4 w-4" />
                      <span>No court appearances scheduled for this case yet.</span>
                    </div>
                  ) : (
                    relHearings.map(h => (
                      <div key={h.id} className="space-y-1 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-ink-900">{h.title}</span>
                          <Badge variant={getDaysUntil(h.date) >= 0 && getDaysUntil(h.date) <= 3 ? 'error' : 'neutral'}>
                            {h.type} · {formatKenyanDate(h.date)} · {h.time}
                          </Badge>
                        </div>
                        <p className="text-xs text-ink-muted">
                          {h.court} {h.judge ? `· ${h.judge}` : ''}
                        </p>
                        {h.notes && <p className="text-sm text-ink-700">{h.notes}</p>}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="documents">
              <Card>
                <CardContent className="divide-y divide-hairline p-0">
                  {relDocs.length === 0 ? (
                    <div className="flex items-center gap-3 p-6 text-sm text-ink-muted">
                      <FolderOpen className="h-4 w-4" />
                      <span>No documents linked to this case yet.</span>
                    </div>
                  ) : (
                    relDocs.map(d => (
                      <div key={d.id} className="flex items-center justify-between gap-4 p-4">
                        <div>
                          <div className="font-medium text-ink-900">{d.name}</div>
                          <div className="text-xs text-ink-muted">
                            {d.type} · {formatKenyanDate(d.uploaded)} · {d.uploadedBy}
                          </div>
                        </div>
                        <span className="font-mono text-xs uppercase text-ink-muted">{d.fileExt}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="tasks">
              <Card>
                <CardContent className="divide-y divide-hairline p-0">
                  {relTasks.length === 0 ? (
                    <div className="flex items-center gap-3 p-6 text-sm text-ink-muted">
                      <CheckSquare className="h-4 w-4" />
                      <span>No tasks linked to this case.</span>
                    </div>
                  ) : (
                    relTasks.map(t => (
                      <div key={t.id} className="flex items-center justify-between gap-4 p-4">
                        <div>
                          <div className="font-medium text-ink-900">{t.title}</div>
                          <div className="text-xs text-ink-muted">
                            Due {formatKenyanDate(t.deadline)} · {t.assignedTo}
                          </div>
                        </div>
                        <TaskStatusBadge status={t.status} />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="consent">
              <ConsentPanel entityType="case" entityId={cs.id} canEdit={canEdit} />
            </TabsContent>
          </Tabs>
        </div>

        <aside>
          <Card>
            <CardContent className="space-y-4 pt-6">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
                Case facts
              </h2>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-ink-muted">Court reference</dt>
                  <dd className="font-mono text-ink-900">{cs.caseNo}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Client</dt>
                  <dd>
                    {client ? (
                      <Link
                        to={`/app/clients/${client.id}`}
                        className="rounded-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        {client.name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Court</dt>
                  <dd className="text-ink-900">{cs.court}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Assigned advocate</dt>
                  <dd className="text-ink-900">{cs.advocate}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">
                    {cs.nextHearing && days < 0 ? 'Last date' : 'Next date'}
                  </dt>
                  <dd className="text-ink-900">
                    {cs.nextHearing ? formatKenyanDate(cs.nextHearing) : 'No date set'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Filing date</dt>
                  <dd className="text-ink-900">{formatKenyanDate(cs.filingDate)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>

      {editing && (
        <CaseFormDialog
          open={editing}
          existing={cs}
          onClose={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}
    </div>
  );
};
