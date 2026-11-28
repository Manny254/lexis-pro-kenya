import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { verifyExportReauth } from '@/api/admin';
import { usePastExports, usePracticeMutations } from '@/api/hooks';
import { formatEATDateTime } from '@/lib/dates';
import type { ExportRecord } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const ExportPage: React.FC = () => {
  const pastQ = usePastExports();
  const { runExport } = usePracticeMutations();

  const [reauthOpen, setReauthOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [reauthError, setReauthError] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [exportState, setExportState] = useState<'idle' | 'running' | 'ready' | 'error'>('idle');
  const [latestBundle, setLatestBundle] = useState<{
    record: ExportRecord;
    payloadJson: string;
  } | null>(null);
  const [exportError, setExportError] = useState('');

  const pastExports = pastQ.data ?? [];

  const startExportFlow = () => {
    setPassword('');
    setOtpCode('');
    setReauthError('');
    setReauthOpen(true);
  };

  const executeExport = async () => {
    setExportState('running');
    setExportError('');
    try {
      const result = await runExport.mutateAsync(false);
      setLatestBundle(result);
      setExportState('ready');
    } catch (err) {
      setExportError((err as Error).message || 'Could not generate archive.');
      setExportState('error');
    }
  };

  const handleReauthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReauthError('');
    if (!password) {
      setReauthError('Enter your password.');
      return;
    }
    if (otpCode.trim().length !== 6) {
      setReauthError('Enter your 6-digit authenticator code.');
      return;
    }
    setVerifying(true);
    try {
      await verifyExportReauth(password, otpCode);
      setReauthOpen(false);
      await executeExport();
    } catch (err) {
      setReauthError((err as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  const downloadBundle = (bundle: { record: ExportRecord; payloadJson: string }) => {
    const blob = new Blob([bundle.payloadJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexis-pro-firm-export-${bundle.record.createdAt.split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('Archive downloaded.');
  };

  const copyChecksum = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      toast.success('SHA-256 checksum copied.');
    } catch {
      toast('Copy the checksum manually.');
    }
  };

  return (
    <div className="max-w-[820px] space-y-6">
      <PageHeader
        title="Export"
        subtitle="Take a complete, portable copy of your firm's records at any time."
      />

      <Card>
        <CardContent className="space-y-5 p-6">
          <div className="space-y-2">
            <h2 className="font-serif text-[22px] font-medium leading-[30px] text-ink-900">
              Your firm owns its records completely
            </h2>
            <p className="text-sm leading-6 text-ink-700">
              An export archive contains every client profile, case file, court calendar entry, document index, task, communication note, lead enquiry, consent timeline, team directory entry, and the full read-only audit log in structured JSON format with a SHA-256 checksum. You can generate an archive whenever you choose, with no lock-in.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={startExportFlow} disabled={exportState === 'running'}>
              <Download className="h-4 w-4" />
              {exportState === 'running' ? 'Preparing archive…' : 'Export all firm data'}
            </Button>
            <span className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Lock className="h-3.5 w-3.5" />
              Requires password and 6-digit code
            </span>
          </div>

          {exportState === 'running' && (
            <div className="rounded-md border border-hairline bg-paper p-4 text-sm text-ink-700">
              Packaging firm records and calculating SHA-256 checksum…
            </div>
          )}

          {exportState === 'error' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error/30 bg-error/10 p-4 text-xs text-error">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {exportError}
              </span>
              <Button variant="secondary" size="sm" onClick={() => void executeExport()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </Button>
            </div>
          )}

          {exportState === 'ready' && latestBundle && (
            <div className="space-y-3 rounded-card border border-success/30 bg-success/10 p-4 text-sm">
              <div className="flex items-center gap-2 font-medium text-success">
                <CheckCircle2 className="h-4 w-4" />
                <span>Archive ready ({latestBundle.record.recordCount} records)</span>
              </div>
              <p className="text-xs text-ink-700">
                A notice was sent to all admins. Verify the downloaded file against this SHA-256 checksum:
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-hairline bg-surface px-3 py-2">
                <code className="break-all font-mono text-xs text-ink-900">
                  {latestBundle.record.sha256}
                </code>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void copyChecksum(latestBundle.record.sha256)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>
              <Button onClick={() => downloadBundle(latestBundle)}>
                <Download className="h-4 w-4" />
                Download archive (.json)
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Past exports */}
      <Card className="overflow-hidden">
        <CardHeader className="px-6 pt-6 pb-4">
          <CardTitle className="text-base font-medium">Past exports</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {pastQ.isLoading ? (
            <div className="space-y-3 px-6 pb-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : pastQ.isError ? (
            <div className="flex items-center justify-between gap-4 px-6 pb-6">
              <span className="flex items-center gap-2 text-sm text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Could not load past exports.
              </span>
              <Button variant="secondary" size="sm" onClick={() => pastQ.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : pastExports.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-ink-muted">No exports have been generated yet.</p>
          ) : (
            <>
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-surface">
                      <TableHead className="whitespace-nowrap pl-6">Generated</TableHead>
                      <TableHead className="whitespace-nowrap">Requested by</TableHead>
                      <TableHead className="whitespace-nowrap">Records</TableHead>
                      <TableHead className="whitespace-nowrap pr-6">SHA-256 checksum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pastExports.map(exp => (
                      <TableRow key={exp.id}>
                        <TableCell className="whitespace-nowrap pl-6 text-xs text-ink-700 tabular-nums">
                          {formatEATDateTime(exp.createdAt)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-ink-900">{exp.runBy}</TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs text-ink-700 tabular-nums">
                          {exp.recordCount}
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate pr-6 font-mono text-xs text-ink-muted">
                          {exp.sha256}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="divide-y divide-hairline border-t border-hairline sm:hidden">
                {pastExports.map(exp => (
                  <div key={exp.id} className="space-y-1.5 px-6 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink-900">{exp.runBy}</span>
                      <span className="font-mono text-xs text-ink-700 tabular-nums">
                        {exp.recordCount} records
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {formatEATDateTime(exp.createdAt)}
                    </p>
                    <p className="truncate font-mono text-[11px] text-ink-muted">{exp.sha256}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Re-sign-in Modal */}
      <Dialog open={reauthOpen} onOpenChange={v => { if (!v) setReauthOpen(false); }}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Confirm your identity</DialogTitle>
            <DialogDescription>
              Re-enter your password and 6-digit authenticator code to export all firm records.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReauthSubmit} noValidate className="space-y-4">
            {reauthError && (
              <div className="flex items-center gap-2 rounded-md border border-error/30 bg-error/10 p-3 text-xs text-error">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{reauthError}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="export-password">Password</Label>
              <Input
                id="export-password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="export-otp">6-digit authenticator code</Label>
              <InputOTP id="export-otp" maxLength={6} value={otpCode} onChange={setOtpCode}>
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setReauthOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={verifying}>
                {verifying ? 'Verifying…' : 'Confirm and export'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExportPage;
