import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  ChevronRight,
  Clock,
  Edit2,
  Eye,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCases, useClients, usePracticeMutations, useTeamMembers } from '@/api/hooks';
import { formatKenyanDate, formatRelativeDays, getDaysUntil } from '@/lib/dates';
import { CASE_STAGES, KENYAN_COURTS, type Case, type CaseStage } from '@/types';
import { PageHeader } from '@/components/PageHeader';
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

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

  const clientRef = useRef<HTMLButtonElement>(null);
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
                    id="case-client"
                    aria-invalid={!!errors.clientId}
                    onBlur={() => handleBlur('clientId')}
                  >
                    <SelectValue placeholder="Select client…" />
                  </SelectTrigger>
                  <SelectContent>
                    {(clientsQ.data ?? []).map(c => (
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
                <Select
                  value={form.court}
                  onValueChange={val => setForm(f => ({ ...f, court: val }))}
                >
                  <SelectTrigger id="case-court">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KENYAN_COURTS.map(c => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-stage">Stage</Label>
                <Select
                  value={form.stage}
                  onValueChange={val => setForm(f => ({ ...f, stage: val as CaseStage }))}
                >
                  <SelectTrigger id="case-stage">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CASE_STAGES.map(s => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="case-advocate">Assigned advocate</Label>
                <Select
                  value={form.advocate}
                  onValueChange={val => setForm(f => ({ ...f, advocate: val }))}
                >
                  <SelectTrigger id="case-advocate">
                    <SelectValue placeholder="Select advocate…" />
                  </SelectTrigger>
                  <SelectContent>
                    {advocates.map(u => (
                      <SelectItem key={u.id} value={u.name}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
  const [editing, setEditing] = useState<Case | null>(null);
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
        <Select
          value={stageFilter}
          onValueChange={val => {
            setStageFilter(val as 'All' | CaseStage);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by stage" className="w-full sm:w-[155px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All stages</SelectItem>
            {CASE_STAGES.map(s => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={courtFilter}
          onValueChange={val => {
            setCourtFilter(val);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by court" className="w-full sm:w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All courts</SelectItem>
            {KENYAN_COURTS.map(c => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
                  <TableHead className="w-[168px] min-w-[168px] whitespace-nowrap px-3 pl-4">Reference</TableHead>
                  <TableHead className="px-3">Matter</TableHead>
                  <TableHead className="px-3">Court</TableHead>
                  <TableHead className="whitespace-nowrap px-3">Stage</TableHead>
                  <TableHead className="whitespace-nowrap px-3">Next date</TableHead>
                  <TableHead className="whitespace-nowrap px-3">Advocate</TableHead>
                  {canEdit && <TableHead className="w-16 px-3 pr-4 text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(cs => {
                  const hasDate = !!cs.nextHearing;
                  const days = hasDate ? getDaysUntil(cs.nextHearing) : 0;
                  const urgent = hasDate && days >= 0 && days <= 3;
                  const past = hasDate && days < 0;
                  return (
                    <TableRow
                      key={cs.id}
                      tabIndex={0}
                      role="link"
                      aria-label={`Open case ${cs.caseNo}: ${cs.title}`}
                      onClick={() => navigate(`/app/cases/${cs.id}`)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/app/cases/${cs.id}`);
                        }
                      }}
                      className="h-[52px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <TableCell className="w-[168px] min-w-[168px] whitespace-nowrap px-3 py-2 pl-4 font-mono text-xs text-ink-900">
                        {cs.caseNo}
                      </TableCell>
                      <TableCell className="px-3 py-1.5">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Link
                              to={`/app/cases/${cs.id}`}
                              tabIndex={-1}
                              onClick={e => e.stopPropagation()}
                              className="block max-w-[190px] truncate font-medium leading-5 text-ink-900 hover:underline xl:max-w-[225px]"
                            >
                              {cs.title}
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            align="start"
                            className="max-w-xs border-hairline bg-surface text-ink-900"
                          >
                            <p className="text-xs font-medium">{cs.title}</p>
                          </TooltipContent>
                        </Tooltip>
                        <div className="max-w-[190px] truncate text-xs leading-4 text-ink-muted xl:max-w-[225px]">
                          {clientName(cs.clientId)}
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-2 text-ink-700">
                        <div className="max-w-[140px] truncate xl:max-w-[160px]" title={cs.court}>
                          {cs.court}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-3 py-2">
                        <CaseStageBadge stage={cs.stage} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-3 py-1.5">
                        {!hasDate ? (
                          <span className="text-xs text-ink-muted">No date set</span>
                        ) : past ? (
                          <>
                            <div className="text-xs leading-4 text-ink-muted">
                              Last date · {formatKenyanDate(cs.nextHearing)}
                            </div>
                            <div className="mt-0.5">
                              <span className="inline-flex items-center rounded-full bg-ink-900/10 px-2 py-0.5 text-[11px] font-medium leading-none text-ink-700">
                                {Math.abs(days)} {Math.abs(days) === 1 ? 'day' : 'days'} ago
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-xs leading-4 text-ink-900">
                              {formatKenyanDate(cs.nextHearing)}
                            </div>
                            <div className="mt-0.5">
                              <Badge variant={urgent ? 'error' : 'neutral'}>
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {formatRelativeDays(days)}
                              </Badge>
                            </div>
                          </>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-3 py-2 text-ink-700">
                        {cs.advocate}
                      </TableCell>
                      {canEdit && (
                        <TableCell
                          className="px-3 py-1.5 pr-4 text-right"
                          onClick={e => e.stopPropagation()}
                          onKeyDown={e => e.stopPropagation()}
                        >
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="iconSm"
                                aria-label={`Actions for ${cs.caseNo}`}
                                className="text-ink-muted hover:text-ink-900"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => navigate(`/app/cases/${cs.id}`)}>
                                <Eye className="h-3.5 w-3.5 text-ink-700" />
                                Open
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setEditing(cs)}>
                                <Edit2 className="h-3.5 w-3.5 text-ink-700" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setConfirmDelete(cs)}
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
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(cs => {
              const hasDate = !!cs.nextHearing;
              const days = hasDate ? getDaysUntil(cs.nextHearing) : 0;
              const dateSummary = !hasDate
                ? 'No date set'
                : days < 0
                  ? `Last date · ${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ago`
                  : formatRelativeDays(days);
              return (
                <div key={cs.id} className="flex items-start gap-2 p-4">
                  <Link
                    to={`/app/cases/${cs.id}`}
                    className="min-w-0 flex-1 space-y-1.5 rounded-sm p-1 -m-1 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-ink-muted">{cs.caseNo}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <CaseStageBadge stage={cs.stage} />
                        <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </div>
                    </div>
                    <div className="truncate font-medium text-ink-900">{cs.title}</div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span>{cs.court}</span>
                      <span>·</span>
                      <span>{dateSummary}</span>
                    </div>
                  </Link>
                  {canEdit && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="iconSm"
                          aria-label={`Actions for ${cs.caseNo}`}
                          className="shrink-0 text-ink-muted hover:text-ink-900"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => navigate(`/app/cases/${cs.id}`)}>
                          <Eye className="h-3.5 w-3.5 text-ink-700" />
                          Open
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setEditing(cs)}>
                          <Edit2 className="h-3.5 w-3.5 text-ink-700" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setConfirmDelete(cs)}
                          className="text-error focus:bg-error/10 focus:text-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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

      {editing && (
        <CaseFormDialog
          open={!!editing}
          existing={editing}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={v => { if (!v) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete case {confirmDelete?.caseNo}?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes &ldquo;{confirmDelete?.title}&rdquo; from active case lists and removes it from upcoming docket views. You can undo this immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Delete case
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CasesModule;
