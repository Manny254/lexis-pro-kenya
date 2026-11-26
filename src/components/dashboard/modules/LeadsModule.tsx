import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useLeads, usePracticeMutations } from '@/api/hooks';
import { formatKenyanDate } from '@/lib/dates';
import {
  CASE_TYPES,
  KENYAN_COUNTIES,
  type CaseType,
  type Lead,
  type LeadSource,
  type LeadStatus,
} from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { BackButton } from '@/components/BackButton';
import { PaginationBar } from '@/components/PaginationBar';
import { LeadStatusBadge } from '@/components/StatusBadge';
import { UnsavedChangesDialog } from '@/components/UnsavedChangesDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';

const PAGE_SIZE = 8;
const STATUS_OPTIONS: Array<LeadStatus | 'ALL'> = [
  'ALL',
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'CONVERTED',
  'DEAD',
];

const LeadsModule: React.FC = () => {
  const navigate = useNavigate();
  const leadsQ = useLeads();
  const { createLead, updateLeadStatus, convertLead } = usePracticeMutations();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [viewing, setViewing] = useState<Lead | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialForm = {
    fullName: '',
    email: '',
    phone: '',
    county: 'Nairobi',
    practiceArea: CASE_TYPES[0] as CaseType,
    source: 'WALK_IN' as LeadSource,
    matterSummary: '',
  };
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  const leads = useMemo(() => leadsQ.data ?? [], [leadsQ.data]);

  const filtered = useMemo(
    () =>
      leads.filter(l => {
        if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
        const q = search.trim().toLowerCase();
        if (
          q &&
          !`${l.fullName} ${l.phone} ${l.email} ${l.practiceArea} ${l.county}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }),
    [leads, search, statusFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = !!search.trim() || statusFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPage(1);
  };

  const isDirty =
    form.fullName !== '' ||
    form.email !== '' ||
    form.phone !== '' ||
    form.county !== 'Nairobi' ||
    form.practiceArea !== CASE_TYPES[0] ||
    form.source !== 'WALK_IN' ||
    form.matterSummary !== '';

  const validateField = (key: string, value: string): string => {
    if (key === 'fullName' && !value.trim()) return 'Full name is required.';
    if (key === 'email') {
      if (!value.trim()) return 'Email address is required.';
      if (!/\S+@\S+\.\S+/.test(value.trim())) return 'Enter a valid email address.';
    }
    if (key === 'phone' && !value.trim()) return 'Phone number is required.';
    if (key === 'matterSummary' && !value.trim()) return 'Matter summary is required.';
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
    (['fullName', 'email', 'phone', 'matterSummary'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ fullName: true, email: true, phone: true, matterSummary: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.fullName) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.matterSummary) summaryRef.current?.focus();
      return;
    }

    await createLead.mutateAsync({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      county: form.county,
      practiceArea: form.practiceArea,
      source: form.source,
      matterSummary: form.matterSummary.trim(),
    });
    toast.success('Lead added to intake register.');
    resetForm();
    setShowAdd(false);
  };

  const handleConvert = async (lead: Lead) => {
    if (lead.status === 'CONVERTED') return;
    const client = await convertLead.mutateAsync(lead.id);
    if (viewing?.id === lead.id) {
      setViewing({ ...lead, status: 'CONVERTED' });
    }
    toast.success(`${lead.fullName} converted to client`, {
      action: {
        label: 'Open client',
        onClick: () => navigate(`/app/clients/${client.id}`),
      },
    });
  };

  const handleStatusChange = async (lead: Lead, status: LeadStatus) => {
    const updated = await updateLeadStatus.mutateAsync({ id: lead.id, status });
    setViewing(updated);
    toast.success(`Lead status updated to ${status.toLowerCase()}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        subtitle="Prospective client enquiries from the public intake form and chambers referrals."
        backLink={<BackButton fallback="/app/today" />}
        action={
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" />
            Add lead
          </Button>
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
            placeholder="Search by name, phone, practice area, or county…"
            aria-label="Search leads"
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => {
            setStatusFilter(e.target.value as LeadStatus | 'ALL');
            setPage(1);
          }}
          aria-label="Filter by status"
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>
              {s === 'ALL' ? 'All statuses' : s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      {/* Ledger */}
      {leadsQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : leadsQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load leads.
            </span>
            <Button variant="secondary" size="sm" onClick={() => leadsQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : leads.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <UserPlus className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No leads yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Enquiries submitted through your consultation form will appear here.
            </p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              Add lead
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
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Practice area</TableHead>
                  <TableHead>County</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(lead => (
                  <TableRow
                    key={lead.id}
                    className="cursor-pointer"
                    onClick={() => setViewing(lead)}
                  >
                    <TableCell>
                      <div className="font-medium text-ink-900">{lead.fullName}</div>
                      <div className="text-xs text-ink-muted">{lead.email}</div>
                    </TableCell>
                    <TableCell className="text-ink-700 tabular-nums">{lead.phone}</TableCell>
                    <TableCell className="text-ink-700">{lead.practiceArea}</TableCell>
                    <TableCell className="text-ink-700">{lead.county}</TableCell>
                    <TableCell>
                      <LeadStatusBadge status={lead.status} />
                    </TableCell>
                    <TableCell className="text-ink-muted tabular-nums">
                      {formatKenyanDate(lead.date)}
                    </TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setViewing(lead)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                        {lead.status !== 'CONVERTED' && (
                          <Button
                            size="sm"
                            disabled={convertLead.isPending}
                            onClick={() => handleConvert(lead)}
                          >
                            Convert
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(lead => (
              <div key={lead.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-ink-900">{lead.fullName}</div>
                    <div className="text-xs text-ink-muted">{lead.phone}</div>
                  </div>
                  <LeadStatusBadge status={lead.status} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span>{lead.practiceArea}</span>
                  <span>·</span>
                  <span>{lead.county}</span>
                  <span>·</span>
                  <span>{formatKenyanDate(lead.date)}</span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button variant="secondary" size="sm" onClick={() => setViewing(lead)}>
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  {lead.status !== 'CONVERTED' && (
                    <Button size="sm" onClick={() => handleConvert(lead)}>
                      Convert
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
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

      {/* Add Lead Dialog (single-column 560px) */}
      <Dialog open={showAdd} onOpenChange={v => { if (!v) attemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>New lead</DialogTitle>
              <DialogDescription>
                Record a consultation enquiry before converting to an active client file.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div className="space-y-1.5">
                <Label htmlFor="lead-name">Full name</Label>
                <Input
                  ref={nameRef}
                  id="lead-name"
                  value={form.fullName}
                  onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                  onBlur={() => handleBlur('fullName')}
                  aria-invalid={!!errors.fullName}
                />
                {touched.fullName && errors.fullName && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-email">Email address</Label>
                <Input
                  ref={emailRef}
                  id="lead-email"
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
                <Label htmlFor="lead-phone">Phone (+254)</Label>
                <Input
                  ref={phoneRef}
                  id="lead-phone"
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
                <Label htmlFor="lead-county">County</Label>
                <select
                  id="lead-county"
                  value={form.county}
                  onChange={e => setForm(f => ({ ...f, county: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  {KENYAN_COUNTIES.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-area">Practice area</Label>
                <select
                  id="lead-area"
                  value={form.practiceArea}
                  onChange={e => setForm(f => ({ ...f, practiceArea: e.target.value as CaseType }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  {CASE_TYPES.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-source">Enquiry source</Label>
                <select
                  id="lead-source"
                  value={form.source}
                  onChange={e => setForm(f => ({ ...f, source: e.target.value as LeadSource }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="WALK_IN">Walk-in</option>
                  <option value="REFERRAL">Referral</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="BOOKING_FORM">Booking form</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-summary">Matter summary</Label>
                <Textarea
                  ref={summaryRef}
                  id="lead-summary"
                  value={form.matterSummary}
                  onChange={e => setForm(f => ({ ...f, matterSummary: e.target.value }))}
                  onBlur={() => handleBlur('matterSummary')}
                  aria-invalid={!!errors.matterSummary}
                  rows={3}
                />
                {touched.matterSummary && errors.matterSummary && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.matterSummary}
                  </p>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={attemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createLead.isPending}>
                {createLead.isPending ? 'Saving…' : 'Create lead'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Lead Detail Modal */}
      <Dialog open={!!viewing} onOpenChange={v => { if (!v) setViewing(null); }}>
        <DialogContent className="max-w-[520px]">
          {viewing && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle>{viewing.fullName}</DialogTitle>
                  <LeadStatusBadge status={viewing.status} />
                </div>
                <DialogDescription>
                  Received {formatKenyanDate(viewing.date)} · {viewing.county}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 text-sm">
                <dl className="grid grid-cols-1 gap-3 rounded-md border border-hairline bg-paper p-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Phone</dt>
                    <dd className="mt-0.5 text-ink-900 tabular-nums">{viewing.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Email</dt>
                    <dd className="mt-0.5 text-ink-900">{viewing.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Practice area</dt>
                    <dd className="mt-0.5 text-ink-900">{viewing.practiceArea}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">County</dt>
                    <dd className="mt-0.5 text-ink-900">{viewing.county}</dd>
                  </div>
                </dl>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Matter summary
                  </h3>
                  <p className="mt-1 text-sm text-ink-700">{viewing.matterSummary}</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead-status-edit">Enquiry status</Label>
                  <select
                    id="lead-status-edit"
                    value={viewing.status}
                    onChange={e => void handleStatusChange(viewing, e.target.value as LeadStatus)}
                    className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                  >
                    {STATUS_OPTIONS.filter(s => s !== 'ALL').map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-hairline pt-4">
                <Button variant="secondary" onClick={() => setViewing(null)}>
                  Close
                </Button>
                {viewing.status !== 'CONVERTED' && (
                  <Button
                    disabled={convertLead.isPending}
                    onClick={() => void handleConvert(viewing)}
                  >
                    Convert to client
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}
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
    </div>
  );
};

export default LeadsModule;
