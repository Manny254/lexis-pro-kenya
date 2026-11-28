import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCases, useClients, useHearings, usePracticeMutations } from '@/api/hooks';
import { formatKenyanDate, formatRelativeDays, getDaysUntil } from '@/lib/dates';
import { HEARING_TYPES, KENYAN_COURTS, type Hearing, type HearingType } from '@/types';
import { PageHeader } from '@/components/PageHeader';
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
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type CalendarView = 'agenda' | 'month' | 'week';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonthCells(anchor: Date): Date[] {
  const startOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  // Monday-first grid
  const startDay = (startOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(startOfMonth);
  gridStart.setDate(startOfMonth.getDate() - startDay);
  return Array.from({ length: 42 }, (_, idx) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + idx);
    return d;
  });
}

function getWeekDays(anchor: Date): Date[] {
  const startDay = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - startDay);
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return d;
  });
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const CalendarModule: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canEdit = user?.role === 'admin' || user?.role === 'attorney';
  const hearingsQ = useHearings();
  const casesQ = useCases();
  const clientsQ = useClients();
  const { createHearing, deleteHearing, restoreHearings } = usePracticeMutations();

  const [view, setView] = useState<CalendarView>('agenda');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Hearing | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialForm = {
    caseId: '',
    title: '',
    court: KENYAN_COURTS[0] as string,
    type: 'Hearing' as HearingType,
    date: '',
    time: '',
    judge: '',
    notes: '',
  };
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const caseRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);

  const hearings = useMemo(() => hearingsQ.data ?? [], [hearingsQ.data]);
  const cases = casesQ.data ?? [];
  const clients = clientsQ.data ?? [];

  const upcoming = useMemo(
    () =>
      hearings
        .filter(h => getDaysUntil(h.date) >= 0)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [hearings],
  );

  const past = useMemo(
    () =>
      hearings
        .filter(h => getDaysUntil(h.date) < 0)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5),
    [hearings],
  );

  const urgent = useMemo(() => upcoming.filter(h => getDaysUntil(h.date) <= 3), [upcoming]);

  const hearingsByDate = useMemo(() => {
    const map = new Map<string, Hearing[]>();
    hearings.forEach(h => {
      const list = map.get(h.date) ?? [];
      list.push(h);
      map.set(h.date, list);
    });
    return map;
  }, [hearings]);

  const isDirty =
    form.caseId !== '' ||
    form.title !== '' ||
    form.court !== KENYAN_COURTS[0] ||
    form.type !== 'Hearing' ||
    form.date !== '' ||
    form.time !== '' ||
    form.judge !== '' ||
    form.notes !== '';

  const validateField = (key: string, value: string): string => {
    if (key === 'caseId' && !value) return 'Select the related case.';
    if (key === 'title' && !value.trim()) return 'Hearing title is required.';
    if (key === 'date' && !value) return 'Date is required.';
    if (key === 'time' && !value.trim()) return 'Time is required.';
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
    (['caseId', 'title', 'date', 'time'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ caseId: true, title: true, date: true, time: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.caseId) caseRef.current?.focus();
      else if (nextErrors.title) titleRef.current?.focus();
      else if (nextErrors.date) dateRef.current?.focus();
      else if (nextErrors.time) timeRef.current?.focus();
      return;
    }

    const selectedCase = cases.find(c => c.id === form.caseId);
    await createHearing.mutateAsync({
      caseId: form.caseId,
      clientId: selectedCase?.clientId || '',
      title: form.title.trim(),
      court: form.court,
      date: form.date,
      time: form.time.trim(),
      type: form.type,
      judge: form.judge.trim(),
      notes: form.notes.trim(),
    });
    toast.success('Hearing added to calendar.');
    resetForm();
    setShowAdd(false);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const backup = await deleteHearing.mutateAsync(confirmDelete.id);
    const title = confirmDelete.title;
    setConfirmDelete(null);
    toast(`Hearing "${title}" removed`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreHearings.mutateAsync(backup);
        },
      },
    });
  };

  const shiftAnchor = (dir: -1 | 1) => {
    const next = new Date(anchorDate);
    if (view === 'month') {
      next.setMonth(next.getMonth() + dir);
    } else {
      next.setDate(next.getDate() + dir * 7);
    }
    setAnchorDate(next);
  };

  const periodLabel =
    view === 'month'
      ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(anchorDate)
      : `Week of ${formatKenyanDate(getWeekDays(anchorDate)[0])}`;

  const renderHearingRow = (h: Hearing, faded = false) => {
    const days = getDaysUntil(h.date);
    const client = clients.find(c => c.id === h.clientId);
    const relCase = cases.find(c => c.id === h.caseId);
    const isUrgent = !faded && days <= 3;

    return (
      <div
        key={h.id}
        className={cn(
          'flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 sm:flex-row sm:items-center sm:justify-between',
          faded && 'opacity-65',
        )}
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'flex w-16 shrink-0 flex-col items-center justify-center rounded-md border px-2 py-2 text-center',
              isUrgent
                ? 'border-error/30 bg-error/10 text-error'
                : 'border-hairline bg-paper text-ink-900',
            )}
          >
            <span className="font-mono text-lg font-medium leading-none tabular-nums">
              {Math.abs(days)}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider">
              {faded ? 'days ago' : days === 0 ? 'today' : days === 1 ? 'day' : 'days'}
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-ink-900">{h.title}</span>
              <Badge variant={isUrgent ? 'error' : 'info'}>{h.type}</Badge>
              <span className="text-xs text-ink-muted">{formatRelativeDays(days)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-700">
              <span>{h.court}</span>
              <span className="text-ink-muted">·</span>
              <span className="tabular-nums">
                {formatKenyanDate(h.date)} at {h.time}
              </span>
              {h.judge && (
                <>
                  <span className="text-ink-muted">·</span>
                  <span>{h.judge}</span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
              {client && (
                <Link
                  to={`/app/clients/${client.id}`}
                  className="rounded-sm hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {client.name}
                </Link>
              )}
              {relCase && (
                <Link
                  to={`/app/cases/${relCase.id}`}
                  className="rounded-sm font-mono hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {relCase.caseNo}
                </Link>
              )}
            </div>
            {h.notes && <p className="pt-1 text-xs text-ink-muted">{h.notes}</p>}
          </div>
        </div>

        {(relCase || client || (!faded && canEdit)) && (
          <div className="flex shrink-0 items-center justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="iconSm"
                  aria-label={`Actions for ${h.title}`}
                  className="text-ink-muted hover:text-ink-900"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {relCase && (
                  <DropdownMenuItem onClick={() => navigate(`/app/cases/${relCase.id}`)}>
                    <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                    Open case file
                  </DropdownMenuItem>
                )}
                {client && (
                  <DropdownMenuItem onClick={() => navigate(`/app/clients/${client.id}`)}>
                    <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                    Open client file
                  </DropdownMenuItem>
                )}
                {!faded && canEdit && (
                  <>
                    {(relCase || client) && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      onClick={() => setConfirmDelete(h)}
                      className="text-error focus:bg-error/10 focus:text-error"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Court calendar"
        subtitle="Hearings, mentions, rulings, and statutory court dates."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Calendar view"
              className="inline-flex rounded-md border border-hairline bg-surface p-0.5"
            >
              {(['agenda', 'week', 'month'] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    'min-h-[40px] rounded px-3 text-xs font-medium capitalize transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-[36px]',
                    view === v ? 'bg-primary text-paper' : 'text-ink-700 hover:text-ink-900',
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
            {canEdit && (
              <Button onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4" />
                Schedule hearing
              </Button>
            )}
          </div>
        }
      />

      {urgent.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-error/30 bg-error/10 px-4 py-3 text-xs text-error">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="font-semibold">
            {urgent.length} hearing{urgent.length > 1 ? 's' : ''} within 3 days:
          </span>
          {urgent.map(h => (
            <span key={h.id} className="rounded border border-error/20 bg-surface px-2 py-0.5 text-ink-900">
              {h.title} · {h.court} · {formatKenyanDate(h.date)} ({h.time})
            </span>
          ))}
        </div>
      )}

      {hearingsQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : hearingsQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load court calendar.
            </span>
            <Button variant="secondary" size="sm" onClick={() => hearingsQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : view === 'month' || view === 'week' ? (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
            <h2 className="font-serif text-[20px] font-medium text-ink-900">{periodLabel}</h2>
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={() => setAnchorDate(new Date())}>
                Today
              </Button>
              <Button
                variant="secondary"
                size="iconSm"
                aria-label="Previous period"
                onClick={() => shiftAnchor(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="iconSm"
                aria-label="Next period"
                onClick={() => shiftAnchor(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div
            className={cn(
              view === 'month' ? 'grid' : 'hidden md:grid',
              'grid-cols-7 border-b border-hairline bg-paper text-[11px] font-semibold uppercase tracking-wider text-ink-muted',
            )}
          >
            {WEEKDAY_LABELS.map(day => (
              <div key={day} className="border-r border-hairline px-2 py-2 last:border-r-0">
                {day}
              </div>
            ))}
          </div>

          {view === 'month' ? (
            <div className="grid grid-cols-7">
              {getMonthCells(anchorDate).map(cell => {
                const iso = toIsoDate(cell);
                const isCurrentMonth = cell.getMonth() === anchorDate.getMonth();
                const isToday = iso === toIsoDate(new Date());
                const dayHearings = hearingsByDate.get(iso) ?? [];
                return (
                  <div
                    key={iso}
                    className={cn(
                      'min-h-[92px] border-b border-r border-hairline p-2 [&:nth-child(7n)]:border-r-0',
                      !isCurrentMonth && 'bg-paper/60 text-ink-muted',
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums',
                          isToday ? 'bg-primary font-semibold text-paper' : 'text-ink-700',
                        )}
                      >
                        {cell.getDate()}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dayHearings.map(h => (
                        <Link
                          key={h.id}
                          to={h.caseId ? `/app/cases/${h.caseId}` : '/app/calendar'}
                          className={cn(
                            'block truncate rounded border px-1.5 py-0.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
                            getDaysUntil(h.date) >= 0 && getDaysUntil(h.date) <= 3
                              ? 'border-error/30 bg-error/10 text-error'
                              : 'border-hairline bg-paper text-ink-900 hover:bg-row-hover',
                          )}
                          title={`${h.title} · ${h.time} · ${h.court}`}
                        >
                          {h.time} {h.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 divide-y divide-hairline md:grid-cols-7 md:divide-x md:divide-y-0">
              {getWeekDays(anchorDate).map(day => {
                const iso = toIsoDate(day);
                const isToday = iso === toIsoDate(new Date());
                const dayHearings = hearingsByDate.get(iso) ?? [];
                return (
                  <div key={iso} className="min-h-[180px] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-ink-muted">
                        {WEEKDAY_LABELS[(day.getDay() + 6) % 7]}
                      </span>
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums',
                          isToday ? 'bg-primary font-semibold text-paper' : 'text-ink-900',
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                    {dayHearings.length === 0 ? (
                      <p className="text-xs text-ink-muted">No dates</p>
                    ) : (
                      <div className="space-y-2">
                        {dayHearings.map(h => (
                          <Link
                            key={h.id}
                            to={h.caseId ? `/app/cases/${h.caseId}` : '/app/calendar'}
                            className="block rounded-md border border-hairline bg-paper p-2 text-xs transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                          >
                            <div className="font-medium text-ink-900">{h.title}</div>
                            <div className="mt-0.5 text-[11px] text-ink-muted">{h.time}</div>
                            <div className="truncate text-[11px] text-ink-700">{h.court}</div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Upcoming ({upcoming.length})
            </h2>
            {upcoming.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <CalendarIcon className="mb-3 h-8 w-8 text-ink-muted" />
                  <p className="text-base font-medium text-ink-900">No upcoming hearings</p>
                  <p className="mt-1 text-sm text-ink-muted">
                    Schedule your next court appearance to track it here.
                  </p>
                  {canEdit && (
                    <Button className="mt-4" onClick={() => setShowAdd(true)}>
                      <Plus className="h-4 w-4" />
                      Schedule hearing
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">{upcoming.map(h => renderHearingRow(h))}</div>
            )}
          </section>

          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Past hearings (last {past.length})
              </h2>
              <div className="space-y-2.5">{past.map(h => renderHearingRow(h, true))}</div>
            </section>
          )}
        </div>
      )}

      {/* Schedule Hearing Dialog (single-column 560px) */}
      <Dialog open={showAdd} onOpenChange={v => { if (!v) attemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>Schedule hearing</DialogTitle>
              <DialogDescription>
                Add a court date, mention, ruling, or mediation session.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div className="space-y-1.5">
                <Label htmlFor="hearing-case">Related case</Label>
                <Select
                  value={form.caseId || undefined}
                  onValueChange={val => {
                    setForm(f => ({ ...f, caseId: val }));
                    setErrors(prev => {
                      const next = { ...prev };
                      delete next.caseId;
                      return next;
                    });
                  }}
                >
                  <SelectTrigger
                    ref={caseRef}
                    id="hearing-case"
                    aria-invalid={!!errors.caseId}
                    onBlur={() => handleBlur('caseId')}
                  >
                    <SelectValue placeholder="Select case…" />
                  </SelectTrigger>
                  <SelectContent>
                    {cases.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title} ({c.caseNo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {touched.caseId && errors.caseId && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.caseId}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hearing-title">Hearing title</Label>
                <Input
                  ref={titleRef}
                  id="hearing-title"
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
                  <p className="text-xs text-ink-muted">e.g. Main Hearing — Plaintiff Witnesses.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hearing-court">Court</Label>
                <Select
                  value={form.court}
                  onValueChange={val => setForm(f => ({ ...f, court: val }))}
                >
                  <SelectTrigger id="hearing-court">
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
                <Label htmlFor="hearing-type">Appearance type</Label>
                <Select
                  value={form.type}
                  onValueChange={val => setForm(f => ({ ...f, type: val as HearingType }))}
                >
                  <SelectTrigger id="hearing-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HEARING_TYPES.map(t => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hearing-date">Date</Label>
                <Input
                  ref={dateRef}
                  id="hearing-date"
                  type="date"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  onBlur={() => handleBlur('date')}
                  aria-invalid={!!errors.date}
                />
                {touched.date && errors.date && (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.date}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hearing-time">Time (EAT)</Label>
                <Input
                  ref={timeRef}
                  id="hearing-time"
                  value={form.time}
                  onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
                  onBlur={() => handleBlur('time')}
                  aria-invalid={!!errors.time}
                />
                {touched.time && errors.time ? (
                  <p className="flex items-center gap-1.5 text-xs text-error">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.time}
                  </p>
                ) : (
                  <p className="text-xs text-ink-muted">Format e.g. 9:00 AM or 09:00.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hearing-judge">Presiding Judge / Magistrate</Label>
                <Input
                  id="hearing-judge"
                  value={form.judge}
                  onChange={e => setForm(f => ({ ...f, judge: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hearing-notes">Preparation notes</Label>
                <Textarea
                  id="hearing-notes"
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={attemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createHearing.isPending}>
                {createHearing.isPending ? 'Saving…' : 'Schedule hearing'}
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
            <AlertDialogTitle>Delete hearing &ldquo;{confirmDelete?.title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes &ldquo;{confirmDelete?.title}&rdquo; scheduled for{' '}
              {confirmDelete ? formatKenyanDate(confirmDelete.date) : ''} at {confirmDelete?.court} from the firm calendar. You can undo this immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Delete hearing
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CalendarModule;
