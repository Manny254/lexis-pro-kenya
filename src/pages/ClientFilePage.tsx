import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Briefcase, CheckSquare, Edit2, FolderOpen, MessageSquare, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCases, useClient, useDocuments, useMessages, useTasks } from '@/api/hooks';
import { formatKenyanDate } from '@/lib/dates';
import { BackButton } from '@/components/BackButton';
import { PageHeader } from '@/components/PageHeader';
import { ClientStatusBadge, CaseStageBadge, PriorityBadge, TaskStatusBadge } from '@/components/StatusBadge';
import { ConsentPanel } from '@/components/ConsentPanel';
import { NotFoundScreen } from '@/components/SystemScreens';
import { ClientFormDialog } from '@/components/dashboard/modules/ClientsModule';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const ClientFilePage: React.FC = () => {
  const { clientId = '' } = useParams<{ clientId: string }>();
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'attorney';

  const clientQ = useClient(clientId);
  const casesQ = useCases();
  const docsQ = useDocuments();
  const tasksQ = useTasks();
  const messagesQ = useMessages();

  const [editing, setEditing] = useState(false);

  if (clientQ.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (clientQ.isError) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between py-8">
          <span className="flex items-center gap-2 text-sm text-error">
            <AlertCircle className="h-4 w-4" />
            Could not load client file.
          </span>
          <Button variant="secondary" size="sm" onClick={() => clientQ.refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!clientQ.data) {
    return <NotFoundScreen />;
  }

  const client = clientQ.data;
  const relCases = (casesQ.data ?? []).filter(c => c.clientId === client.id);
  const relDocs = (docsQ.data ?? []).filter(d => d.clientId === client.id);
  const relTasks = (tasksQ.data ?? []).filter(t => t.clientId === client.id);
  const relMsgs = (messagesQ.data ?? []).filter(m => m.clientId === client.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={client.name}
        subtitle={`${client.caseType} · ${client.location}`}
        backLink={
          <div className="flex items-center gap-3">
            <BackButton fallback="/app/clients" label="Back" />
            <span className="text-hairline-strong">·</span>
            <Link
              to="/app/clients"
              className="rounded-sm text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              All clients
            </Link>
          </div>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <ClientStatusBadge status={client.status} />
            <PriorityBadge priority={client.priority} />
            {canEdit && (
              <Button size="sm" onClick={() => setEditing(true)}>
                <Edit2 className="h-3.5 w-3.5" />
                Edit client
              </Button>
            )}
          </div>
        }
      />

      {/* FILE layout: Tabs + desktop facts rail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="flex h-auto flex-wrap justify-start gap-1 border border-hairline bg-surface p-1">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="cases">Cases ({relCases.length})</TabsTrigger>
              <TabsTrigger value="documents">Documents ({relDocs.length})</TabsTrigger>
              <TabsTrigger value="tasks">Tasks ({relTasks.length})</TabsTrigger>
              <TabsTrigger value="communications">Communications ({relMsgs.length})</TabsTrigger>
              <TabsTrigger value="consent">Consent</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardContent className="space-y-3 pt-6">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
                    Matter notes
                  </h2>
                  <p className="text-[15px] leading-6 text-ink-700">
                    {client.notes || 'No intake notes recorded for this client yet.'}
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="cases">
              <Card>
                <CardContent className="divide-y divide-hairline p-0">
                  {relCases.length === 0 ? (
                    <div className="flex items-center gap-3 p-6 text-sm text-ink-muted">
                      <Briefcase className="h-4 w-4" />
                      <span>No cases opened for this client yet.</span>
                    </div>
                  ) : (
                    relCases.map(cs => (
                      <Link
                        key={cs.id}
                        to={`/app/cases/${cs.id}`}
                        className="flex items-center justify-between gap-4 p-4 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <div>
                          <div className="font-medium text-ink-900">{cs.title}</div>
                          <div className="text-xs text-ink-muted">
                            <span className="font-mono">{cs.caseNo}</span> · {cs.court}
                          </div>
                        </div>
                        <CaseStageBadge stage={cs.stage} />
                      </Link>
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
                      <span>No documents filed for this client yet.</span>
                    </div>
                  ) : (
                    relDocs.map(d => (
                      <div key={d.id} className="flex items-center justify-between gap-4 p-4">
                        <div>
                          <div className="font-medium text-ink-900">{d.name}</div>
                          <div className="text-xs text-ink-muted">
                            {d.type} · Uploaded {formatKenyanDate(d.uploaded)} by {d.uploadedBy}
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
                      <span>No tasks linked to this client.</span>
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

            <TabsContent value="communications">
              <Card>
                <CardContent className="divide-y divide-hairline p-0">
                  {relMsgs.length === 0 ? (
                    <div className="flex items-center gap-3 p-6 text-sm text-ink-muted">
                      <MessageSquare className="h-4 w-4" />
                      <span>No communications logged for this client.</span>
                    </div>
                  ) : (
                    relMsgs.map(m => (
                      <div key={m.id} className="space-y-1 p-4">
                        <div className="flex items-center justify-between text-xs text-ink-muted">
                          <span className="font-medium text-ink-900">{m.type}</span>
                          <span>
                            {formatKenyanDate(m.date)} · {m.author}
                          </span>
                        </div>
                        <p className="text-sm text-ink-700">{m.content}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="consent">
              <ConsentPanel entityType="client" entityId={client.id} canEdit={canEdit} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Facts rail */}
        <aside>
          <Card>
            <CardContent className="space-y-4 pt-6">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted font-sans">
                Client facts
              </h2>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-ink-muted">File reference</dt>
                  <dd className="font-mono text-ink-900">{client.lskRef}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Email</dt>
                  <dd className="break-all text-ink-900">{client.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Phone</dt>
                  <dd className="font-mono text-ink-900">{client.phone}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">County</dt>
                  <dd className="text-ink-900">{client.location}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Date opened</dt>
                  <dd className="text-ink-900">{formatKenyanDate(client.date)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>

      {editing && (
        <ClientFormDialog
          open={editing}
          client={client}
          onClose={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}
    </div>
  );
};
