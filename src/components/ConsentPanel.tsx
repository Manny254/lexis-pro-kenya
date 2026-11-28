import React, { useState } from 'react';
import { AlertCircle, Plus, ShieldCheck } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useConsentRecords, usePracticeMutations } from '@/api/hooks';
import { formatEATDateTime } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConsentStatusBadge } from '@/components/StatusBadge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import type { ConsentStatus } from '@/types';

interface ConsentPanelProps {
  entityType: 'client' | 'case';
  entityId: string;
  canEdit: boolean;
}

export const ConsentPanel: React.FC<ConsentPanelProps> = ({ entityType, entityId, canEdit }) => {
  const { user } = useAuth();
  const consentQ = useConsentRecords(entityType, entityId);
  const { recordConsent } = usePracticeMutations();

  const [open, setOpen] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [lawfulBasis, setLawfulBasis] = useState('Explicit consent');
  const [status, setStatus] = useState<ConsentStatus>('Granted');
  const [policyVersion, setPolicyVersion] = useState('v2.1 (Jan 2026)');
  const [error, setError] = useState('');

  const openModal = (presetPurpose = '', presetStatus: ConsentStatus = 'Granted') => {
    setPurpose(presetPurpose);
    setStatus(presetStatus);
    setLawfulBasis(presetStatus === 'Withdrawn' ? 'Client withdrawal request' : 'Explicit consent');
    setError('');
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim()) {
      setError('Describe the purpose for this consent entry.');
      return;
    }
    await recordConsent.mutateAsync({
      entityType,
      entityId,
      purpose: purpose.trim(),
      lawfulBasis: lawfulBasis.trim() || 'Explicit consent',
      status,
      policyVersion: policyVersion.trim() || 'v2.1 (Jan 2026)',
      recordedBy: user?.name || 'Firm member',
    });
    toast.success(`Consent ${status.toLowerCase()} recorded.`);
    setOpen(false);
  };

  if (consentQ.isLoading) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (consentQ.isError) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between pt-6">
          <span className="text-sm text-error">Could not load consent history.</span>
          <Button variant="secondary" size="sm" onClick={() => consentQ.refetch()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const records = consentQ.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-ink-900">Consent timeline</h3>
          <p className="text-sm text-ink-muted">
            Every grant or withdrawal is appended as a permanent entry; existing entries are never edited.
          </p>
        </div>
        {canEdit && (
          <Button size="sm" onClick={() => openModal('', 'Granted')}>
            <Plus className="h-4 w-4" />
            Record consent
          </Button>
        )}
      </div>

      {records.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ShieldCheck className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-base font-medium text-ink-900">No consent recorded yet</p>
            <p className="mt-1 max-w-sm text-sm text-ink-muted">
              Record when a client grants or withdraws consent for handling their brief or sharing documents.
            </p>
            {canEdit && (
              <Button size="sm" className="mt-4" onClick={() => openModal('', 'Granted')}>
                Record consent
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="divide-y divide-hairline p-0">
            {records.map(entry => (
              <div key={entry.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ConsentStatusBadge status={entry.status} />
                    <span className="text-sm font-medium text-ink-900">{entry.purpose}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <span>Basis: {entry.lawfulBasis}</span>
                    <span>·</span>
                    <span>Policy {entry.policyVersion}</span>
                    <span>·</span>
                    <span>Recorded by {entry.recordedBy}</span>
                    <span>·</span>
                    <span className="font-mono">{formatEATDateTime(entry.recordedAt)}</span>
                  </div>
                </div>
                {canEdit && entry.status === 'Granted' && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openModal(entry.purpose, 'Withdrawn')}
                  >
                    Record withdrawal
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{status === 'Withdrawn' ? 'Record consent withdrawal' : 'Record consent'}</DialogTitle>
            <DialogDescription>
              This appends a new immutable entry to the timeline.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="consent-status">Decision</Label>
              <Select value={status} onValueChange={val => setStatus(val as ConsentStatus)}>
                <SelectTrigger id="consent-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Granted">Granted</SelectItem>
                  <SelectItem value="Withdrawn">Withdrawn</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="consent-purpose">Purpose</Label>
              <Input
                id="consent-purpose"
                value={purpose}
                onChange={e => {
                  setPurpose(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Sharing survey exhibits with appointed surveyor"
                autoFocus
              />
              {error && (
                <p className="flex items-center gap-1.5 text-xs text-error">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {error}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="consent-basis">Lawful basis</Label>
              <Input
                id="consent-basis"
                value={lawfulBasis}
                onChange={e => setLawfulBasis(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="consent-policy">Policy version</Label>
              <Input
                id="consent-policy"
                value={policyVersion}
                onChange={e => setPolicyVersion(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={recordConsent.isPending}>
                {recordConsent.isPending ? 'Saving…' : 'Append entry'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
