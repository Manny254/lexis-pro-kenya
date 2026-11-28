import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  MessageSquare,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useClients, useMessages, usePracticeMutations } from '@/api/hooks';
import { formatKenyanDate, getDaysUntil } from '@/lib/dates';
import { COMM_TYPES, type CommType, type Message } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { PaginationBar } from '@/components/PaginationBar';
import { UnsavedChangesDialog } from '@/components/UnsavedChangesDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';

const PAGE_SIZE = 8;

const CommunicationsModule: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const messagesQ = useMessages();
  const clientsQ = useClients();
  const { createMessage, deleteMessage, restoreMessages } = usePracticeMutations();

  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState<'All' | CommType>('All');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Message | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialForm = {
    clientId: '',
    type: 'Call' as CommType,
    content: '',
    followUp: '',
  };
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const clientRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const messages = useMemo(() => messagesQ.data ?? [], [messagesQ.data]);
  const clients = useMemo(() => clientsQ.data ?? [], [clientsQ.data]);

  const isFollowUpOverdue = (m: Message) => !!m.followUp && getDaysUntil(m.followUp) < 0;
  const overdueCount = useMemo(() => messages.filter(isFollowUpOverdue).length, [messages]);

  const filtered = useMemo(
    () =>
      messages.filter(m => {
        const q = search.trim().toLowerCase();
        const client = clients.find(c => c.id === m.clientId);
        const matchSearch =
          !q ||
          m.content.toLowerCase().includes(q) ||
          m.author.toLowerCase().includes(q) ||
          (client?.name.toLowerCase().includes(q) ?? false);
        const matchClient = clientFilter === 'All' || m.clientId === clientFilter;
        const matchType = typeFilter === 'All' || m.type === typeFilter;
        return matchSearch && matchClient && matchType;
      }),
    [messages, clients, search, clientFilter, typeFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = !!search.trim() || clientFilter !== 'All' || typeFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setClientFilter('All');
    setTypeFilter('All');
    setPage(1);
  };

  const isDirty =
    form.clientId !== '' || form.type !== 'Call' || form.content !== '' || form.followUp !== '';

  const validateField = (key: string, value: string): string => {
    if (key === 'clientId' && !value) return 'Select a client.';
    if (key === 'content' && !value.trim()) return 'Notes or summary is required.';
    return '';
  };

  const handleBlur = (key: keyof typeof form) => {
    setTouched(prev => ({ ...prev, [key]: true }));
    const msg = validateField(key, String(form[key]));
    setErrors(prev => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const resetForm = () => {
    setForm(initialForm);
    setErrors({});
    setTouched({});
  };

  const attemptClose = () => {
    if (isDirty) setConfirmDiscard(true);
    else {
      resetForm();
      setShowAdd(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    (['clientId', 'content'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ clientId: true, content: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.clientId) clientRef.current?.focus();
      else if (nextErrors.content) contentRef.current?.focus();
      return;
    }

    await createMessage.mutateAsync({
      clientId: form.clientId,
      type: form.type,
      content: form.content.trim(),
      author: user?.name || 'Firm member',
      followUp: form.followUp || undefined,
    });
    toast.success('Communication logged.');
    resetForm();
    setShowAdd(false);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const backup = await deleteMessage.mutateAsync(confirmDelete.id);
    setConfirmDelete(null);
    toast('Communication entry removed', {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreMessages.mutateAsync(backup);
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communications"
        subtitle="Calls, letters, meetings, and client follow-up dates."
        action={
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" />
            Log communication
          </Button>
        }
      />

      {overdueCount > 0 && (
        <div className="flex items-center gap-2 rounded-card border border-error/30 bg-error/10 px-4 py-3 text-xs font-medium text-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            {overdueCount} follow-up{overdueCount > 1 ? 's' : ''} overdue — review and update below.
          </span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by summary, author, or client…"
            aria-label="Search communications"
            className="pl-9"
          />
        </div>
        <Select
          value={clientFilter}
          onValueChange={val => {
            setClientFilter(val);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by client" className="w-full sm:w-[195px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All clients</SelectItem>
            {clients.map(c => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={typeFilter}
          onValueChange={val => {
            setTypeFilter(val as 'All' | CommType);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by channel" className="w-full sm:w-[165px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All channels</SelectItem>
            {COMM_TYPES.map(t => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Ledger */}
      {messagesQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : messagesQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load communications.
            </span>
            <Button variant="secondary" size="sm" onClick={() => messagesQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : messages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <MessageSquare className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No communications logged yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Record calls, emails, meetings, and attendance notes for every client.
            </p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              Log communication
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-base font-medium text-ink-900">Nothing matches these filters</p>
            <p className="mt-1 text-sm text-ink-muted">Adjust your search or clear active filters.</p>
            {hasFilters && (
              <Button variant="link" onClick={clearFilters} className="mt-2">
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-surface">
                  <TableHead>Channel</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead>Follow-up</TableHead>
                  <TableHead>Logged</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(m => {
                  const client = clients.find(c => c.id === m.clientId);
                  const overdue = isFollowUpOverdue(m);
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <Badge variant={m.type === 'WhatsApp' ? 'success' : m.type === 'Call' ? 'brass' : 'info'}>
                          {m.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {client ? (
                          <Link
                            to={`/app/clients/${client.id}`}
                            className="rounded-sm font-medium text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            {client.name}
                          </Link>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-md text-ink-700">{m.content}</TableCell>
                      <TableCell>
                        {m.followUp ? (
                          overdue ? (
                            <Badge variant="error">
                              <AlertCircle className="h-3 w-3" />
                              Overdue · {formatKenyanDate(m.followUp)}
                            </Badge>
                          ) : (
                            <span className="text-xs text-ink-700 tabular-nums">
                              {formatKenyanDate(m.followUp)}
                            </span>
                          )
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-ink-muted">
                        <div className="tabular-nums">{formatKenyanDate(m.date)}</div>
                        <div>{m.author}</div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Actions for ${m.type} note`}
                              className="text-ink-muted hover:text-ink-900"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {client && (
                              <>
                                <DropdownMenuItem onClick={() => navigate(`/app/clients/${client.id}`)}>
                                  <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                                  Open client file
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                              </>
                            )}
                            <DropdownMenuItem
                              onClick={() => setConfirmDelete(m)}
                              className="text-error focus:bg-error/10 focus:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(m => {
              const client = clients.find(c => c.id === m.clientId);
              const overdue = isFollowUpOverdue(m);
              return (
                <div key={m.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={m.type === 'WhatsApp' ? 'success' : m.type === 'Call' ? 'brass' : 'info'}>
                        {m.type}
                      </Badge>
                      <span className="text-xs text-ink-muted">{formatKenyanDate(m.date)}</span>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="iconSm"
                          aria-label={`Actions for ${m.type} note`}
                          className="-mr-1 -mt-1 text-ink-muted hover:text-ink-900"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {client && (
                          <>
                            <DropdownMenuItem onClick={() => navigate(`/app/clients/${client.id}`)}>
                              <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                              Open client file
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                          </>
                        )}
                        <DropdownMenuItem
                          onClick={() => setConfirmDelete(m)}
                          className="text-error focus:bg-error/10 focus:text-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="font-medium text-ink-900">{client?.name || '—'}</div>
                  <p className="text-sm text-ink-700">{m.content}</p>
                  {m.followUp && (
                    <div className="text-xs">
                      {overdue ? (
                        <span className="font-medium text-error">
                          Follow-up overdue ({formatKenyanDate(m.followUp)})
                        </span>
                      ) : (
                        <span className="text-ink-muted">Follow-up: {formatKenyanDate(m.followUp)}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <PaginationBar
            page={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </Card>
      )}

      {/* Log Communication Dialog (single-column 560px) */}
      <Dialog open={showAdd} onOpenChange={v => { if (!v) attemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>Log communication</DialogTitle>
              <DialogDescription>
                Record a client conversation or attendance note.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div className="space-y-1.5">
                <Label htmlFor="comm-client">Client</Label>
                <Select
                  value={form.clientId || undefined}
                  onValueChange={val => {
                    setForm(f => ({ ...f, clientId: val }));
                    setErrors(prev => {
                      const next = { ...prev };
                      delete next.clientId;
                      return next;
                    });
                  }}
                >
                  <SelectTrigger
                    ref={clientRef}
                    id="comm-client"
                    aria-invalid={!!errors.clientId}
                    onBlur={() => handleBlur('clientId')}
                  >
                    <SelectValue placeholder="Select client…" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {touched.clientId && errors.clientId && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.clientId}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="comm-type">Channel</Label>
                <Select
                  value={form.type}
                  onValueChange={val => setForm(f => ({ ...f, type: val as CommType }))}
                >
                  <SelectTrigger id="comm-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COMM_TYPES.map(t => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="comm-content">Notes / summary</Label>
                <Textarea
                  ref={contentRef}
                  id="comm-content"
                  value={form.content}
                  onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  onBlur={() => handleBlur('content')}
                  aria-invalid={!!errors.content}
                  rows={4}
                />
                {touched.content && errors.content && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.content}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="comm-followup">Follow-up date (optional)</Label>
                <Input
                  id="comm-followup"
                  type="date"
                  value={form.followUp}
                  onChange={e => setForm(f => ({ ...f, followUp: e.target.value }))}
                />
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={attemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMessage.isPending}>
                {createMessage.isPending ? 'Saving…' : 'Log communication'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <UnsavedChangesDialog
        open={confirmDiscard}
        onDiscard={() => {
          setConfirmDiscard(false);
          resetForm();
          setShowAdd(false);
        }}
        onKeepEditing={() => setConfirmDiscard(false)}
      />

      <AlertDialog open={!!confirmDelete} onOpenChange={v => { if (!v) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete communication entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the {confirmDelete?.type.toLowerCase()} entry logged by {confirmDelete?.author} for{' '}
              {clients.find(c => c.id === confirmDelete?.clientId)?.name || 'this client'}. You can undo this immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Delete entry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CommunicationsModule;
