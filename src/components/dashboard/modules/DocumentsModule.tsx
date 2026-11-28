import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCases, useClients, useDocuments, usePracticeMutations } from '@/api/hooks';
import { formatKenyanDate } from '@/lib/dates';
import { DOC_TYPES, type DocType, type Document } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { DOCUMENTS_ADVOCATES_ACT_NOTICE } from '@/content/claims';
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
import { cn } from '@/lib/utils';

const PAGE_SIZE = 8;

const DocumentsModule: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canEdit = user?.role === 'admin' || user?.role === 'attorney';
  const documentsQ = useDocuments();
  const clientsQ = useClients();
  const casesQ = useCases();
  const { createDocument, deleteDocument, restoreDocuments } = usePracticeMutations();

  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState<'All' | DocType>('All');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Document | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialForm = {
    name: '',
    clientId: '',
    caseId: '',
    type: 'Court Pleading' as DocType,
    fileExt: 'pdf',
    size: '—',
  };
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const clientRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const documents = useMemo(() => documentsQ.data ?? [], [documentsQ.data]);
  const clients = useMemo(() => clientsQ.data ?? [], [clientsQ.data]);
  const cases = useMemo(() => casesQ.data ?? [], [casesQ.data]);

  const filtered = useMemo(
    () =>
      documents.filter(d => {
        const q = search.trim().toLowerCase();
        const client = clients.find(c => c.id === d.clientId);
        const matchSearch =
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.type.toLowerCase().includes(q) ||
          (client?.name.toLowerCase().includes(q) ?? false);
        const matchClient = clientFilter === 'All' || d.clientId === clientFilter;
        const matchType = typeFilter === 'All' || d.type === typeFilter;
        return matchSearch && matchClient && matchType;
      }),
    [documents, clients, search, clientFilter, typeFilter],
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

  const clientCases = useMemo(
    () => cases.filter(c => c.clientId === form.clientId),
    [cases, form.clientId],
  );

  const isDirty =
    form.name !== '' ||
    form.clientId !== '' ||
    form.caseId !== '' ||
    form.type !== 'Court Pleading' ||
    form.fileExt !== 'pdf';

  const validateField = (key: string, value: string): string => {
    if (key === 'name' && !value.trim()) return 'File name is required.';
    if (key === 'clientId' && !value) return 'Select the client this document belongs to.';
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

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
    const kb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
    setForm(f => ({ ...f, name: file.name, fileExt: ext, size: sizeLabel }));
    setErrors(prev => {
      const next = { ...prev };
      delete next.name;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    (['name', 'clientId'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ name: true, clientId: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.clientId) clientRef.current?.focus();
      return;
    }

    await createDocument.mutateAsync({
      clientId: form.clientId,
      caseId: form.caseId || undefined,
      name: form.name.trim(),
      size: form.size,
      type: form.type,
      fileExt: form.fileExt,
      uploadedBy: user?.name || 'Firm member',
    });
    toast.success('Document added to file.');
    resetForm();
    setShowAdd(false);
  };

  const handleDownload = (doc: Document) => {
    const client = clients.find(c => c.id === doc.clientId);
    const relCase = cases.find(c => c.id === doc.caseId);
    const content = [
      `Document: ${doc.name}`,
      `Category: ${doc.type}`,
      `Client: ${client?.name || '—'}`,
      `Matter: ${relCase ? `${relCase.caseNo} — ${relCase.title}` : '—'}`,
      `Uploaded: ${doc.uploaded} by ${doc.uploadedBy}`,
      `Version: v${doc.version}`,
      '',
      'Preview summary generated from in-memory workspace record.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.name.replace(/\.[^.]+$/, '')}-summary.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${doc.name}.`);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const backup = await deleteDocument.mutateAsync(confirmDelete.id);
    const docName = confirmDelete.name;
    setConfirmDelete(null);
    toast(`"${docName}" removed`, {
      action: {
        label: 'Undo',
        onClick: () => {
          void restoreDocuments.mutateAsync(backup);
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Pleadings, agreements, evidence, and correspondence indexed by client and matter."
        action={
          canEdit && (
            <Button onClick={() => setShowAdd(true)}>
              <Upload className="h-4 w-4" />
              Upload document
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
            placeholder="Search by file name, document type, or client…"
            aria-label="Search documents"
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
            setTypeFilter(val as 'All' | DocType);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by document type" className="w-full sm:w-[195px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All document types</SelectItem>
            {DOC_TYPES.map(t => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Ledger */}
      {documentsQ.isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : documentsQ.isError ? (
        <Card>
          <CardContent className="flex items-center justify-between py-8">
            <span className="flex items-center gap-2 text-sm text-error">
              <AlertCircle className="h-4 w-4" />
              Could not load documents.
            </span>
            <Button variant="secondary" size="sm" onClick={() => documentsQ.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FileText className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No documents uploaded yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Store court pleadings, contracts, and evidence against a client file.
            </p>
            {canEdit && (
              <Button className="mt-4" onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4" />
                Upload first document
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
                  <TableHead>Document</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Matter</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(d => {
                  const client = clients.find(c => c.id === d.clientId);
                  const relCase = cases.find(c => c.id === d.caseId);
                  return (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="neutral" className="font-mono">
                            {d.fileExt.toUpperCase()}
                          </Badge>
                          <span className="max-w-[240px] truncate font-medium text-ink-900" title={d.name}>
                            {d.name}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-ink-muted">
                          v{d.version}
                          {d.size !== '—' ? ` · ${d.size}` : ''}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="info">{d.type}</Badge>
                      </TableCell>
                      <TableCell>
                        {client ? (
                          <Link
                            to={`/app/clients/${client.id}`}
                            className="rounded-sm text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            {client.name}
                          </Link>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {relCase ? (
                          <Link
                            to={`/app/cases/${relCase.id}`}
                            className="rounded-sm font-mono text-xs text-ink-700 hover:text-ink-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            {relCase.caseNo}
                          </Link>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-ink-muted">
                        <div className="tabular-nums">{formatKenyanDate(d.uploaded)}</div>
                        <div>{d.uploadedBy}</div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Actions for ${d.name}`}
                              className="text-ink-muted hover:text-ink-900"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleDownload(d)}>
                              <Download className="h-3.5 w-3.5 text-ink-700" />
                              Download
                            </DropdownMenuItem>
                            {client && (
                              <DropdownMenuItem onClick={() => navigate(`/app/clients/${client.id}`)}>
                                <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                                Open client file
                              </DropdownMenuItem>
                            )}
                            {relCase && (
                              <DropdownMenuItem onClick={() => navigate(`/app/cases/${relCase.id}`)}>
                                <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                                Open case file
                              </DropdownMenuItem>
                            )}
                            {canEdit && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setConfirmDelete(d)}
                                  className="text-error focus:bg-error/10 focus:text-error"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile stacked cards (<640px) */}
          <div className="divide-y divide-hairline sm:hidden">
            {paged.map(d => {
              const client = clients.find(c => c.id === d.clientId);
              const relCase = cases.find(c => c.id === d.caseId);
              return (
                <div key={d.id} className="flex items-start gap-2 p-4">
                  <button
                    type="button"
                    onClick={() => handleDownload(d)}
                    className="min-w-0 flex-1 space-y-2 rounded-sm p-1 -m-1 text-left transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-ink-900">{d.name}</div>
                        <div className="text-xs text-ink-muted">
                          {d.fileExt.toUpperCase()} · v{d.version}
                          {d.size !== '—' ? ` · ${d.size}` : ''}
                        </div>
                      </div>
                      <Badge variant="info">{d.type}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span>{client?.name || '—'}</span>
                      {relCase && (
                        <>
                          <span>·</span>
                          <span className="font-mono">{relCase.caseNo}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{formatKenyanDate(d.uploaded)}</span>
                    </div>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="iconSm"
                        aria-label={`Actions for ${d.name}`}
                        className="shrink-0 text-ink-muted hover:text-ink-900"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleDownload(d)}>
                        <Download className="h-3.5 w-3.5 text-ink-700" />
                        Download
                      </DropdownMenuItem>
                      {client && (
                        <DropdownMenuItem onClick={() => navigate(`/app/clients/${client.id}`)}>
                          <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                          Open client file
                        </DropdownMenuItem>
                      )}
                      {relCase && (
                        <DropdownMenuItem onClick={() => navigate(`/app/cases/${relCase.id}`)}>
                          <ExternalLink className="h-3.5 w-3.5 text-ink-700" />
                          Open case file
                        </DropdownMenuItem>
                      )}
                      {canEdit && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setConfirmDelete(d)}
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

      {/* Upload Document Dialog (single-column 560px) */}
      <Dialog open={showAdd} onOpenChange={v => { if (!v) attemptClose(); }}>
        <DialogContent className="max-h-[90vh] max-w-[560px] overflow-y-auto p-0">
          <div className="p-6 pb-2">
            <DialogHeader>
              <DialogTitle>Upload document</DialogTitle>
              <DialogDescription>
                Attach a pleading, contract, or file note to a client record.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col">
            <div className="space-y-4 px-6 pb-6">
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={e => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDragging(false);
                  handleFilePick(e.dataTransfer.files[0]);
                }}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center rounded-card border border-dashed px-4 py-6 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  dragging
                    ? 'border-primary bg-row-hover'
                    : 'border-hairline-strong bg-paper hover:bg-row-hover',
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={e => handleFilePick(e.target.files?.[0])}
                />
                <Upload className="mb-2 h-5 w-5 text-ink-700" />
                <p className="text-sm font-medium text-ink-900">Choose a file or drop it here</p>
                <p className="mt-0.5 text-xs text-ink-muted">PDF, DOCX, XLSX, JPG, or PNG</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-name">File name</Label>
                <Input
                  ref={nameRef}
                  id="doc-name"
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
                  <p className="text-xs text-ink-muted">Use a clear descriptive title with extension.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-client">Client</Label>
                <Select
                  value={form.clientId || undefined}
                  onValueChange={val => {
                    setForm(f => ({ ...f, clientId: val, caseId: '' }));
                    setErrors(prev => {
                      const next = { ...prev };
                      delete next.clientId;
                      return next;
                    });
                  }}
                >
                  <SelectTrigger
                    ref={clientRef}
                    id="doc-client"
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
                <Label htmlFor="doc-case">Related case (optional)</Label>
                <Select
                  value={form.caseId || '__none__'}
                  disabled={!form.clientId}
                  onValueChange={val => setForm(f => ({ ...f, caseId: val === '__none__' ? '' : val }))}
                >
                  <SelectTrigger id="doc-case">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None</SelectItem>
                    {clientCases.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.caseNo} — {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-type">Document category</Label>
                <Select
                  value={form.type}
                  onValueChange={val => setForm(f => ({ ...f, type: val as DocType }))}
                >
                  <SelectTrigger id="doc-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DOC_TYPES.map(t => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-ext">File format</Label>
                <Select
                  value={form.fileExt}
                  onValueChange={val => setForm(f => ({ ...f, fileExt: val }))}
                >
                  <SelectTrigger id="doc-ext">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['pdf', 'docx', 'xlsx', 'jpg', 'png'].map(ext => (
                      <SelectItem key={ext} value={ext}>
                        {ext.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md border border-hairline bg-paper px-3 py-2 text-xs text-ink-muted">
                {DOCUMENTS_ADVOCATES_ACT_NOTICE}
              </div>
            </div>

            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-hairline bg-surface px-6 py-4">
              <Button type="button" variant="secondary" onClick={attemptClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createDocument.isPending}>
                {createDocument.isPending ? 'Saving…' : 'Upload document'}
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
            <AlertDialogTitle>Delete document &ldquo;{confirmDelete?.name}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes &ldquo;{confirmDelete?.name}&rdquo; from the firm document register and removes its index entry. You can undo this immediately from the notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className={buttonVariants({ variant: 'destructiveSolid' })}
            >
              Delete document
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default DocumentsModule;
