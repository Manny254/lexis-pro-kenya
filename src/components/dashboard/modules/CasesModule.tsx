import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Briefcase, Clock, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCases, useClients, usePracticeMutations, useTeamMembers } from '@/api/hooks';
import { formatKenyanDate, formatRelativeDays, getDaysUntil } from '@/lib/dates';
import { CASE_STAGES, KENYAN_COURTS, type Case, type CaseStage } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { BackButton } from '@/components/BackButton';
import { PaginationBar } from '@/components/PaginationBar';
import { CaseStageBadge } from '@/components/StatusBadge';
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

interface CaseFormDialogProps {
  open: boolean;
  existing?: Case;
  onClose: () => void;
  onSaved: (c: Case) => void;
}

export const CaseFormDialog: React.FC<CaseFormDialogProps> = ({ open, existing, onClose, onSaved }) => {
  const clientsQ = useClients();
  const teamQ = useTeamMembers();
  const { createCase, updateCase } = usePracticeMutations();

  const advocates = (teamQ.data ?? []).filter(m => m.role !== 'staff' && m.status === 'Active');

  const initial = {
    clientId: existing?.clientId || '',
    title: existing?.title || '',
    caseNo: existing?.caseNo || '',
    court: existing?.court || KENYAN_COURTS[0],
    stage: existing?.stage || ('Filing' as CaseStage),
    advocate: existing?.advocate || advocates[0]?.name || 'David Otieno',
    nextHearing: existing?.nextHearing || '',
    description: existing?.description || '',
  };

  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const clientRef = useRef<HTMLSelectElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const caseNoRef = useRef<HTMLInputElement>(null);
  const hearingRef = useRef<HTMLInputElement>(null);

  const isDirty =
    form.clientId !== initial.clientId ||
    form.title !== initial.title ||
    form.caseNo !== initial.caseNo ||
    form.court !== initial.court ||
    form.stage !== initial.stage ||
    form.advocate !== initial.advocate ||
    form.nextHearing !== initial.nextHearing ||
    form.description !== initial.description;

  const validateField = (key: string, value: string): string => {
    if (key === 'clientId' && !value) return 'Select a client for this case.';
    if (key === 'title' && !value.trim()) return 'Case title is required.';
    if (key === 'caseNo' && !value.trim()) return 'Court case number is required.';
    if (key === 'nextHearing' && !value) return 'Next hearing or mention date is required.';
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
    (['clientId', 'title', 'caseNo', 'nextHearing'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ clientId: true, title: true, caseNo: true, nextHearing: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.clientId) clientRef.current?.focus();
      else if (nextErrors.title) titleRef.current?.focus();
      else if (nextErrors.caseNo) caseNoRef.current?.focus();
      else if (nextErrors.nextHearing) hearingRef.current?.focus();
      return;
    }

    if (existing) {
      const updated = await updateCase.mutateAsync({
        id: existing.id,
        patch: {
          clientId: form.clientId,
          title: form.title.trim(),
          caseNo: form.caseNo.trim(),
          court: form.court,
          stage: form.stage,
          advocate: form.advocate,
          nextHearing: form.nextHearing,
          description: form.description.trim(),
        },
      });
      toast.success('Case file updated.');
      onSaved(updated);
    } else {
      const created = await createCase.mutateAsync({
        clientId: form.clientId,
        title: form.title.trim(),
        caseNo: form.caseNo.trim(),
        court: form.court,
        stage: form.stage,
        advocate: form.advocate,
        nextHearing: form.nextHearing,
        description: form.description.trim(),
      });
      toast.success('Case file opened.');
      onSaved(created);
    }
  };

  const saving = createCase.isPending || updateCase.isPending;

  return (
    <>
      <Dialog open={open} onOpenChange={v => { if (!v) handleAttemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>{existing ? 'Edit case' : 'New case'}</DialogTitle>
              <DialogDescription>
                Court reference, stage, and assigned advocate.
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div className="space-y-1.5">
                <Label htmlFor="case-client">Client</Label>
                <select
                  ref={clientRef}
                  id="case-client"
                  value={form.clientId}
                  onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}
                  onBlur={() => handleBlur('clientId')}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  <option value="">Select client…</option>
                  {(clientsQ.data ?? []).map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {touched.clientId && errors.clientId && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.clientId}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-title">Case title</Label>
                <Input
                  ref={titleRef}
                  id="case-title"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  onBlur={() => handleBlur('title')}
                  aria-invalid={!!errors.title}
                />
                {touched.title && errors.title ? (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.title}
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted">Parties and subject, e.g. Mwangi v. Kamau — Land Dispute.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-no">Court case number</Label>
                <Input
                  ref={caseNoRef}
                  id="case-no"
                  value={form.caseNo}
                  onChange={e => setForm(f => ({ ...f, caseNo: e.target.value }))}
                  onBlur={() => handleBlur('caseNo')}
                  className="font-mono"
                  aria-invalid={!!errors.caseNo}
                />
                {touched.caseNo && errors.caseNo ? (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.caseNo}
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted">Format: ELC E045 of 2026.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-court">Court</Label>
                <select
                  id="case-court"
                  value={form.court}
                  onChange={e => setForm(f => ({ ...f, court: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  {KENYAN_COURTS.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-stage">Stage</Label>
                <select
                  id="case-stage"
                  value={form.stage}
                  onChange={e => setForm(f => ({ ...f, stage: e.target.value as CaseStage }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  {CASE_STAGES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-advocate">Assigned advocate</Label>
                <select
                  id="case-advocate"
                  value={form.advocate}
                  onChange={e => setForm(f => ({ ...f, advocate: e.target.value }))}
                  className="flex h-10 w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                >
                  {advocates.map(u => (
                    <option key={u.id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-hearing">Next court date</Label>
                <Input
                  ref={hearingRef}
                  id="case-hearing"
                  type="date"
                  value={form.nextHearing}
                  onChange={e => setForm(f => ({ ...f, nextHearing: e.target.value }))}
                  onBlur={() => handleBlur('nextHearing')}
                  aria-invalid={!!errors.nextHearing}
                />
                {touched.nextHearing && errors.nextHearing && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.nextHearing}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-description">Summary of proceedings</Label>
                <Textarea
                  id="case-description"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={handleAttemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : existing ? 'Save changes' : 'Create case'}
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

const CasesModule: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const casesQ = useCases();
  const clientsQ = useClients();
  const { deleteCase, restoreCases } = usePracticeMutations();
  const canEdit = user?.role === 'admin' || user?.role === 'attorney';

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | CaseStage>('All');
  const [courtFilter, setCourtFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Case | null>(null);

  const cases = useMemo(() => casesQ.data ?? [], [casesQ.data]);
  const clientName = (id: string) => (clientsQ.data ?? []).find(c => c.id === id)?.name || '—';

  const filtered = useMemo(
    () =>
      cases.filter(cs => {
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          cs.title.toLowerCase().includes(q) ||
          cs.caseNo.toLowerCase().includes(q) ||
          cs.advocate.toLowerCase().includes(q);
        const matchStage = stageFilter === 'All' || cs.stage === stageFilter;
        const matchCourt = courtFilter === 'All' || cs.court === courtFilter;
        return matchQ && matchStage && matchCourt;
      }),
    [cases, search, stageFilter, courtFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = !!search.trim() || stageFilter !== 'All' || courtFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStageFilter('All');
    setCourtFilter('All');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const backup = await deleteCase.mutateAsync(confirmDelete.id);
    const title = confirmDelete.title;
    setConfirmDelete(null);
    toast(`Case "${title}" removed`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreCases.mutateAsync(backup);
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cases"
        subtitle="Court filings, stage progression, and upcoming hearing dates."
        backLink={<BackButton fallback="/app/today" />}
        action={
          canEdit && (
            <Button onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              New case
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search case number, title, or advocate…"
            aria-label="Search cases"
            className="pl-9"
          />
        </div>
        <select
          value={stageFilter}
          onChange={e => {
            setStageFilter(e.target.value as 'All' | CaseStage);
            setPage(1);
          }}
          aria-label="Filter by stage"
          className="h-10 rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="All">All stages</option>
          {CASE_STAGES.map(s => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={courtFilter}
          onChange={e => {
            setCourtFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by court"
          className="h-10 max-w-[240px] rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="All">All courts</option>
          {KENYAN_COURTS.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {casesQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : casesQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load cases.
            </span>
            <Button variant="secondary" size="sm" onClick={() => casesQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : cases.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Briefcase className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No cases opened yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Open a case file to track court appearances, pleadings, and deadlines.
            </p>
            {canEdit && (
              <Button className="mt-4" onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4" />
                New case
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
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-surface">
                  <TableHead>Reference</TableHead>
                  <TableHead>Matter</TableHead>
                  <TableHead>Court</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Next date</TableHead>
                  <TableHead>Advocate</TableHead>
                  {canEdit && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(cs => {
                  const days = getDaysUntil(cs.nextHearing);
                  const urgent = days >= 0 && days <= 3;
                  return (
                    <TableRow
                      key={cs.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/app/cases/${cs.id}`)}
                    >
                      <TableCell className="font-mono text-xs text-ink-900">{cs.caseNo}</TableCell>
                      <TableCell>
                        <div className="font-medium text-ink-900">{cs.title}</div>
                        <div className="text-xs text-ink-muted">{clientName(cs.clientId)}</div>
                      </TableCell>
                      <TableCell className="text-ink-700">{cs.court}</TableCell>
                      <TableCell>
                        <CaseStageBadge stage={cs.stage} />
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-ink-900">{formatKenyanDate(cs.nextHearing)}</div>
                        <div className="mt-0.5">
                          <Badge variant={urgent ? 'error' : days < 0 ? 'warning' : 'neutral'}>
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {formatRelativeDays(days)}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-ink-700">{cs.advocate}</TableCell>
                      {canEdit && (
                        <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="iconSm"
                            aria-label={`Remove ${cs.caseNo}`}
                            className="text-error hover:bg-error/10 hover:text-error"
                            onClick={() => setConfirmDelete(cs)}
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

          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(cs => {
              const days = getDaysUntil(cs.nextHearing);
              return (
                <div key={cs.id} className="space-y-2 p-4">
                  <Link
                    to={`/app/cases/${cs.id}`}
                    className="block space-y-2 rounded-sm transition-colors duration-150 hover:bg-row-hover"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs text-ink-muted">{cs.caseNo}</div>
                        <div className="font-medium text-ink-900">{cs.title}</div>
                      </div>
                      <CaseStageBadge stage={cs.stage} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span>{cs.court}</span>
                      <span>·</span>
                      <span>{formatRelativeDays(days)}</span>
                    </div>
                  </Link>
                  {canEdit && (
                    <div className="flex justify-end pt-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-error hover:bg-error/10 hover:text-error"
                        onClick={() => setConfirmDelete(cs)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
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

      {showAdd && (
        <CaseFormDialog
          open={showAdd}
          onClose={() => setShowAdd(false)}
          onSaved={saved => {
            setShowAdd(false);
            navigate(`/app/cases/${saved.id}`);
          }}
        />
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={v => { if (!v) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove case file?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {confirmDelete?.caseNo} from active case lists. You can undo this immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="border border-error bg-error text-paper hover:bg-error/90"
            >
              Remove case
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CasesModule;
