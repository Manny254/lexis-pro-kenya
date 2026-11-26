import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckSquare,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import {
  useCases,
  useClients,
  usePracticeMutations,
  useTasks,
  useTeamMembers,
} from '@/api/hooks';
import { formatKenyanDate, getDaysUntil } from '@/lib/dates';
import type { Priority, Task, TaskStatus } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { BackButton } from '@/components/BackButton';
import { PaginationBar } from '@/components/PaginationBar';
import { PriorityBadge, TaskStatusBadge } from '@/components/StatusBadge';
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
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 8;

const TasksModule: React.FC = () => {
  const { user } = useAuth();
  const canDelete = user?.role === 'admin';
  const tasksQ = useTasks();
  const clientsQ = useClients();
  const casesQ = useCases();
  const teamQ = useTeamMembers();
  const {
    createTask,
    cycleTaskStatus,
    bulkCompleteTasks,
    deleteTask,
    restoreTasks,
  } = usePracticeMutations();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | Priority>('All');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialForm = {
    title: '',
    assignedTo: '',
    priority: 'Medium' as Priority,
    deadline: '',
    clientId: '',
    caseId: '',
  };
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const titleRef = useRef<HTMLInputElement>(null);
  const deadlineRef = useRef<HTMLInputElement>(null);

  const tasks = useMemo(() => tasksQ.data ?? [], [tasksQ.data]);
  const clients = useMemo(() => clientsQ.data ?? [], [clientsQ.data]);
  const cases = useMemo(() => casesQ.data ?? [], [casesQ.data]);
  const teamMembers = (teamQ.data ?? []).filter(m => m.status === 'Active');

  const isOverdue = (t: Task) => t.status !== 'Done' && getDaysUntil(t.deadline) < 0;

  const filtered = useMemo(
    () =>
      tasks.filter(t => {
        const q = search.trim().toLowerCase();
        const client = clients.find(c => c.id === t.clientId);
        const matchSearch =
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q) ||
          (client?.name.toLowerCase().includes(q) ?? false);
        const matchStatus = statusFilter === 'All' || t.status === statusFilter;
        const matchPriority = priorityFilter === 'All' || t.priority === priorityFilter;
        return matchSearch && matchStatus && matchPriority;
      }),
    [tasks, clients, search, statusFilter, priorityFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = !!search.trim() || statusFilter !== 'All' || priorityFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setPage(1);
  };

  const toggleSelect = (id: string) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected(prev => (prev.size === paged.length && paged.length > 0 ? new Set() : new Set(paged.map(t => t.id))));

  const handleBulkComplete = async () => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    const backup = await bulkCompleteTasks.mutateAsync(ids);
    setSelected(new Set());
    toast.success(`${ids.length} task(s) marked done`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreTasks.mutateAsync(backup);
        },
      },
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const backup = await deleteTask.mutateAsync(confirmDelete.id);
    const title = confirmDelete.title;
    setConfirmDelete(null);
    toast(`Task "${title}" removed`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreTasks.mutateAsync(backup);
        },
      },
    });
  };

  const isDirty =
    form.title !== '' ||
    form.assignedTo !== '' ||
    form.priority !== 'Medium' ||
    form.deadline !== '' ||
    form.clientId !== '' ||
    form.caseId !== '';

  const validateField = (key: string, value: string): string => {
    if (key === 'title' && !value.trim()) return 'Task title is required.';
    if (key === 'deadline' && !value) return 'Deadline date is required.';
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
    (['title', 'deadline'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ title: true, deadline: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.title) titleRef.current?.focus();
      else if (nextErrors.deadline) deadlineRef.current?.focus();
      return;
    }

    await createTask.mutateAsync({
      title: form.title.trim(),
      assignedTo: form.assignedTo || user?.name || teamMembers[0]?.name || 'Unassigned',
      deadline: form.deadline,
      clientId: form.clientId || undefined,
      caseId: form.caseId || undefined,
      status: 'Pending',
      priority: form.priority,
    });
    toast.success('Task created.');
    resetForm();
    setShowAdd(false);
  };

  const clientCases = useMemo(
    () => cases.filter(c => !form.clientId || c.clientId === form.clientId),
    [cases, form.clientId],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        subtitle="Deadlines, registry filings, and assigned chamber actions."
        backLink={<BackButton fallback="/app/today" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {selected.size > 0 && (
              <Button variant="secondary" size="sm" onClick={handleBulkComplete}>
                <Check className="h-3.5 w-3.5" />
                Mark done ({selected.size})
              </Button>
            )}
            <Button onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              New task
            </Button>
          </div>
        }
      />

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
            placeholder="Search by task, assignee, or client…"
            aria-label="Search tasks"
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => {
            setStatusFilter(e.target.value as 'All' | TaskStatus);
            setPage(1);
          }}
          aria-label="Filter by status"
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="All">All statuses</option>
          {(['Pending', 'In Progress', 'Done'] as const).map(s => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={e => {
            setPriorityFilter(e.target.value as 'All' | Priority);
            setPage(1);
          }}
          aria-label="Filter by priority"
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="All">All priorities</option>
          {(['High', 'Medium', 'Low'] as const).map(p => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Ledger */}
      {tasksQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : tasksQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load tasks.
            </span>
            <Button variant="secondary" size="sm" onClick={() => tasksQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : tasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <CheckSquare className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No tasks recorded yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Assign filings, client follow-ups, and deadlines to team members.
            </p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              New task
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
          {/* Desktop table (>=640px) */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-surface">
                  <TableHead className="w-10">
                    <Checkbox
                      checked={selected.size === paged.length && paged.length > 0}
                      onCheckedChange={toggleAll}
                      aria-label="Select all visible tasks"
                    />
                  </TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deadline</TableHead>
                  {canDelete && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(t => {
                  const client = clients.find(c => c.id === t.clientId);
                  const overdue = isOverdue(t);
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <Checkbox
                          checked={selected.has(t.id)}
                          onCheckedChange={() => toggleSelect(t.id)}
                          aria-label={`Select ${t.title}`}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => void cycleTaskStatus.mutateAsync(t.id)}
                            aria-label={`Cycle status for ${t.title}`}
                            className={cn(
                              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                              t.status === 'Done'
                                ? 'border-success bg-success/15 text-success'
                                : t.status === 'In Progress'
                                  ? 'border-info bg-info/10 text-info'
                                  : 'border-hairline-strong bg-surface text-transparent hover:border-primary',
                            )}
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <div>
                            <div
                              className={cn(
                                'font-medium text-ink-900',
                                t.status === 'Done' && 'text-ink-muted line-through',
                              )}
                            >
                              {t.title}
                            </div>
                            {client && (
                              <Link
                                to={`/app/clients/${client.id}`}
                                className="text-xs text-ink-muted hover:text-ink-900 hover:underline"
                              >
                                {client.name}
                              </Link>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-ink-700">{t.assignedTo}</TableCell>
                      <TableCell>
                        <PriorityBadge priority={t.priority} />
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => void cycleTaskStatus.mutateAsync(t.id)}
                          title="Click to advance task status"
                          className="cursor-pointer"
                        >
                          <TaskStatusBadge status={t.status} />
                        </button>
                      </TableCell>
                      <TableCell>
                        {overdue ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-error tabular-nums">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Overdue · {formatKenyanDate(t.deadline)}
                          </span>
                        ) : (
                          <span className="text-xs text-ink-700 tabular-nums">
                            {formatKenyanDate(t.deadline)}
                          </span>
                        )}
                      </TableCell>
                      {canDelete && (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="iconSm"
                            aria-label={`Remove ${t.title}`}
                            className="text-error hover:bg-error/10 hover:text-error"
                            onClick={() => setConfirmDelete(t)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile stacked cards (<640px) */}
          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(t => {
              const client = clients.find(c => c.id === t.clientId);
              const overdue = isOverdue(t);
              return (
                <div key={t.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => void cycleTaskStatus.mutateAsync(t.id)}
                        aria-label={`Cycle status for ${t.title}`}
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                          t.status === 'Done'
                            ? 'border-success bg-success/15 text-success'
                            : 'border-hairline-strong bg-surface text-transparent',
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <div>
                        <div className={cn('font-medium text-ink-900', t.status === 'Done' && 'line-through text-ink-muted')}>
                          {t.title}
                        </div>
                        <div className="text-xs text-ink-muted">
                          {t.assignedTo}
                          {client ? ` · ${client.name}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void cycleTaskStatus.mutateAsync(t.id)}
                      title="Tap to advance task status"
                      aria-label={`Advance status for ${t.title}`}
                    >
                      <TaskStatusBadge status={t.status} />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={t.priority} />
                      <span className={cn('tabular-nums', overdue ? 'font-medium text-error' : 'text-ink-muted')}>
                        {overdue ? `Overdue · ${formatKenyanDate(t.deadline)}` : formatKenyanDate(t.deadline)}
                      </span>
                    </div>
                    {canDelete && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-error hover:bg-error/10 hover:text-error"
                        onClick={() => setConfirmDelete(t)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    )}
                  </div>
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

      {/* New Task Dialog (single-column 560px) */}
      <Dialog open={showAdd} onOpenChange={v => { if (!v) attemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>New task</DialogTitle>
              <DialogDescription>
                Assign an action item and deadline to a member of your firm.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div className="space-y-1.5">
                <Label htmlFor="task-title">Task description</Label>
                <Input
                  ref={titleRef}
                  id="task-title"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  onBlur={() => handleBlur('title')}
                  aria-invalid={!!errors.title}
                />
                {touched.title && errors.title && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="task-assignee">Assigned to</Label>
                <select
                  id="task-assignee"
                  value={form.assignedTo}
                  onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="">Default ({user?.name || 'Firm member'})</option>
                  {teamMembers.map(m => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="task-priority">Priority</Label>
                <select
                  id="task-priority"
                  value={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  {(['High', 'Medium', 'Low'] as const).map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="task-deadline">Deadline</Label>
                <Input
                  ref={deadlineRef}
                  id="task-deadline"
                  type="date"
                  value={form.deadline}
                  onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                  onBlur={() => handleBlur('deadline')}
                  aria-invalid={!!errors.deadline}
                />
                {touched.deadline && errors.deadline && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.deadline}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="task-client">Client (optional)</Label>
                <select
                  id="task-client"
                  value={form.clientId}
                  onChange={e => setForm(f => ({ ...f, clientId: e.target.value, caseId: '' }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="">None</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="task-case">Related case (optional)</Label>
                <select
                  id="task-case"
                  value={form.caseId}
                  onChange={e => setForm(f => ({ ...f, caseId: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="">None</option>
                  {clientCases.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.caseNo} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={attemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createTask.isPending}>
                {createTask.isPending ? 'Saving…' : 'Create task'}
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
            <AlertDialogTitle>Remove task?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {confirmDelete?.title} from the task ledger. You can undo immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="border border-error bg-error text-paper hover:bg-error/90"
            >
              Remove task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TasksModule;
