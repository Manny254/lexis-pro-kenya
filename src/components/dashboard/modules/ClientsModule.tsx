import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ChevronRight,
  Edit2,
  Eye,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useClients, usePracticeMutations } from '@/api/hooks';
import { formatKenyanDate } from '@/lib/dates';
import {
  CASE_TYPES,
  KENYAN_COUNTIES,
  type CaseType,
  type Client,
  type ClientStatus,
  type Priority,
} from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { CLIENTS_PRIVILEGED_NOTE } from '@/content/claims';
import { PaginationBar } from '@/components/PaginationBar';
import { ClientStatusBadge, PriorityBadge } from '@/components/StatusBadge';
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
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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

interface ClientFormDialogProps {
  open: boolean;
  client?: Client;
  onClose: () => void;
  onSaved: (saved: Client) => void;
}

export const ClientFormDialog: React.FC<ClientFormDialogProps> = ({ open, client, onClose, onSaved }) => {
  const { createClient, updateClient } = usePracticeMutations();
  const editing = !!client;

  const initial = {
    name: client?.name || '',
    email: client?.email || '',
    phone: client?.phone || '',
    location: client?.location || 'Nairobi',
    caseType: client?.caseType || ('Land Dispute' as CaseType),
    status: client?.status || ('Consultation' as ClientStatus),
    priority: client?.priority || ('Medium' as Priority),
    notes: client?.notes || '',
  };

  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const isDirty =
    form.name !== initial.name ||
    form.email !== initial.email ||
    form.phone !== initial.phone ||
    form.location !== initial.location ||
    form.caseType !== initial.caseType ||
    form.status !== initial.status ||
    form.priority !== initial.priority ||
    form.notes !== initial.notes;

  const validateField = (key: string, value: string): string => {
    if (key === 'name' && !value.trim()) return 'Full name is required.';
    if (key === 'email') {
      if (!value.trim()) return 'Email address is required.';
      if (!/\S+@\S+\.\S+/.test(value.trim())) return 'Enter a valid email address.';
    }
    if (key === 'phone' && !value.trim()) return 'Phone number is required.';
    return '';
  };

  const handleBlur = (key: keyof typeof form) => {
    setTouched(prev => ({ ...prev, [key]: true }));
    const err = validateField(key, String(form[key]));
    setErrors(prev => {
      const next = { ...prev };
      if (err) next[key] = err;
      else delete next[key];
      return next;
    });
  };

  const handleAttemptClose = () => {
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    (['name', 'email', 'phone'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ name: true, email: true, phone: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      return;
    }

    if (editing && client) {
      const updated = await updateClient.mutateAsync({
        id: client.id,
        patch: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          location: form.location,
          caseType: form.caseType,
          status: form.status,
          priority: form.priority,
          notes: form.notes.trim(),
        },
      });
      toast.success('Client record updated.');
      onSaved(updated);
    } else {
      const created = await createClient.mutateAsync({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        location: form.location,
        caseType: form.caseType,
        status: form.status,
        priority: form.priority,
        notes: form.notes.trim(),
      });
      toast.success('Client record created.');
      onSaved(created);
    }
  };

  const saving = createClient.isPending || updateClient.isPending;

  return (
    <>
      <Dialog open={open} onOpenChange={v => { if (!v) handleAttemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit client' : 'New client'}</DialogTitle>
              <DialogDescription>
                {CLIENTS_PRIVILEGED_NOTE}
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div className="space-y-1.5">
                <Label htmlFor="client-name">Full name</Label>
                <Input
                  ref={nameRef}
                  id="client-name"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  onBlur={() => handleBlur('name')}
                  aria-invalid={!!errors.name}
                />
                {touched.name && errors.name ? (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.name}
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted">Individual or registered company name.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-email">Email address</Label>
                <Input
                  ref={emailRef}
                  id="client-email"
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  onBlur={() => handleBlur('email')}
                  aria-invalid={!!errors.email}
                />
                {touched.email && errors.email && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-phone">Phone (+254)</Label>
                <Input
                  ref={phoneRef}
                  id="client-phone"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  onBlur={() => handleBlur('phone')}
                  aria-invalid={!!errors.phone}
                />
                {touched.phone && errors.phone ? (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.phone}
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted">Kenyan mobile format, e.g. +254 700 000 001.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-county">County</Label>
                <Select
                  value={form.location}
                  onValueChange={val => setForm(f => ({ ...f, location: val }))}
                >
                  <SelectTrigger id="client-county">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KENYAN_COUNTIES.map(c => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-casetype">Practice area</Label>
                <Select
                  value={form.caseType}
                  onValueChange={val => setForm(f => ({ ...f, caseType: val as CaseType }))}
                >
                  <SelectTrigger id="client-casetype">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CASE_TYPES.map(t => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-status">Status</Label>
                <Select
                  value={form.status}
                  onValueChange={val => setForm(f => ({ ...f, status: val as ClientStatus }))}
                >
                  <SelectTrigger id="client-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['Active', 'Consultation', 'Closed'] as const).map(s => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-priority">Priority</Label>
                <Select
                  value={form.priority}
                  onValueChange={val => setForm(f => ({ ...f, priority: val as Priority }))}
                >
                  <SelectTrigger id="client-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['High', 'Medium', 'Low'] as const).map(p => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-notes">Matter summary</Label>
                <Textarea
                  id="client-notes"
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={3}
                />
                <p className="text-xs text-ink-muted">Visible only to members of your firm.</p>
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={handleAttemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create client'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <UnsavedChangesDialog
        open={confirmDiscard}
        onDiscard={() => {
          setConfirmDiscard(false);
          onClose();
        }}
        onKeepEditing={() => setConfirmDiscard(false)}
      />
    </>
  );
};

const ClientsModule: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const clientsQ = useClients();
  const { deleteClient, restoreClients } = usePracticeMutations();
  const canEdit = user?.role === 'admin' || user?.role === 'attorney';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ClientStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | CaseType>('All');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Client | null>(null);

  const clients = useMemo(() => clientsQ.data ?? [], [clientsQ.data]);

  const filtered = useMemo(
    () =>
      clients.filter(c => {
        const q = search.trim().toLowerCase();
        const matchSearch =
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.lskRef.toLowerCase().includes(q);
        const matchStatus = statusFilter === 'All' || c.status === statusFilter;
        const matchType = typeFilter === 'All' || c.caseType === typeFilter;
        return matchSearch && matchStatus && matchType;
      }),
    [clients, search, statusFilter, typeFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = !!search.trim() || statusFilter !== 'All' || typeFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setTypeFilter('All');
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
    setSelected(prev => (prev.size === paged.length && paged.length > 0 ? new Set() : new Set(paged.map(c => c.id))));

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const backup = await deleteClient.mutateAsync(confirmDelete.id);
    const deletedName = confirmDelete.name;
    setConfirmDelete(null);
    toast(`Client "${deletedName}" removed`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreClients.mutateAsync(backup);
        },
      },
    });
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    const ids = Array.from(selected);
    const backup = [...clients];
    for (const id of ids) {
      await deleteClient.mutateAsync(id);
    }
    setSelected(new Set());
    toast(`${ids.length} client record(s) removed`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreClients.mutateAsync(backup);
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        subtitle="Active retainers, consultations, and closed client files."
        action={
          canEdit && (
            <Button onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              New client
            </Button>
          )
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
            placeholder="Search by name, email, or file reference…"
            aria-label="Search clients"
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={val => {
            setStatusFilter(val as 'All' | ClientStatus);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-[155px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All statuses</SelectItem>
            {(['Active', 'Consultation', 'Closed'] as const).map(s => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={typeFilter}
          onValueChange={val => {
            setTypeFilter(val as 'All' | CaseType);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by practice area" className="w-full sm:w-[195px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All practice areas</SelectItem>
            {CASE_TYPES.map(t => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canEdit && selected.size > 0 && (
          <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
            <Trash2 className="h-3.5 w-3.5" />
            Remove ({selected.size})
          </Button>
        )}
      </div>

      {/* States */}
      {clientsQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : clientsQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load clients.
            </span>
            <Button variant="secondary" size="sm" onClick={() => clientsQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : clients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Users className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No clients recorded yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Add your first client to begin tracking retainers, matters, and consent records.
            </p>
            {canEdit && (
              <Button className="mt-4" onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4" />
                New client
              </Button>
            )}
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
                      aria-label="Select all visible clients"
                    />
                  </TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Practice area</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>County</TableHead>
                  <TableHead>Added</TableHead>
                  {canEdit && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(c => (
                  <TableRow
                    key={c.id}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open client ${c.name}`}
                    onClick={() => navigate(`/app/clients/${c.id}`)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/app/clients/${c.id}`);
                      }
                    }}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <TableCell
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={selected.has(c.id)}
                        onCheckedChange={() => toggleSelect(c.id)}
                        aria-label={`Select ${c.name}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Link
                        to={`/app/clients/${c.id}`}
                        tabIndex={-1}
                        onClick={e => e.stopPropagation()}
                        className="font-medium text-ink-900 hover:underline"
                      >
                        {c.name}
                      </Link>
                      <div className="font-mono text-xs text-ink-muted">{c.lskRef}</div>
                    </TableCell>
                    <TableCell className="text-ink-700">{c.caseType}</TableCell>
                    <TableCell>
                      <ClientStatusBadge status={c.status} />
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={c.priority} />
                    </TableCell>
                    <TableCell className="text-ink-700">{c.location}</TableCell>
                    <TableCell className="text-ink-muted tabular-nums">{formatKenyanDate(c.date)}</TableCell>
                    {canEdit && (
                      <TableCell
                        className="text-right"
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Actions for ${c.name}`}
                              className="text-ink-muted hover:text-ink-900"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate(`/app/clients/${c.id}`)}>
                              <Eye className="h-3.5 w-3.5 text-ink-700" />
                              Open
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditing(c)}>
                              <Edit2 className="h-3.5 w-3.5 text-ink-700" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setConfirmDelete(c)}
                              className="text-error focus:bg-error/10 focus:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile stacked cards (<640px) */}
          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(c => (
              <div key={c.id} className="flex items-start gap-2 p-4">
                <Link
                  to={`/app/clients/${c.id}`}
                  className="min-w-0 flex-1 space-y-2 rounded-sm p-1 -m-1 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-ink-900">{c.name}</div>
                      <div className="font-mono text-xs text-ink-muted">{c.lskRef}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <ClientStatusBadge status={c.status} />
                      <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span>{c.caseType}</span>
                    <span>·</span>
                    <span>{c.location}</span>
                    <span>·</span>
                    <span>{formatKenyanDate(c.date)}</span>
                  </div>
                </Link>
                {canEdit && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="iconSm"
                        aria-label={`Actions for ${c.name}`}
                        className="shrink-0 text-ink-muted hover:text-ink-900"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => navigate(`/app/clients/${c.id}`)}>
                        <Eye className="h-3.5 w-3.5 text-ink-700" />
                        Open
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditing(c)}>
                        <Edit2 className="h-3.5 w-3.5 text-ink-700" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setConfirmDelete(c)}
                        className="text-error focus:bg-error/10 focus:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}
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

      {showAdd && (
        <ClientFormDialog
          open={showAdd}
          onClose={() => setShowAdd(false)}
          onSaved={saved => {
            setShowAdd(false);
            navigate(`/app/clients/${saved.id}`);
          }}
        />
      )}

      {editing && (
        <ClientFormDialog
          open={!!editing}
          client={editing}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={v => { if (!v) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete client {confirmDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes {confirmDelete?.name} ({confirmDelete?.lskRef}) from active client lists and hides their intake details. You can undo this immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Delete client
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ClientsModule;
