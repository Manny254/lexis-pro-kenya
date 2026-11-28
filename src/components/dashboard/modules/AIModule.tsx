import React, { useState } from 'react';
import { Download, Pencil, Sparkles, X } from 'lucide-react';
import { useCases } from '@/api/hooks';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const DOC_TYPES = ['Demand Letter', 'Affidavit', 'Case Summary', 'Court Filing', 'Legal Notice', 'Other'];

const DEMAND_LETTER_TEXT = `WITHOUT PREJUDICE

Dear Sir/Madam,

RE: Outstanding Commercial Balance — Supply Agreement Dated 15 March 2025

We act for and on behalf of Fatuma Hassan of Mombasa in the above
matter. We write to formally demand settlement of the outstanding
balance due and owing to our client for goods delivered to you
pursuant to the Supply Agreement dated 15 March 2025.

Kindly respond within fourteen (14) days of the date hereof
failing which our client shall commence legal proceedings
without further notice.

Yours faithfully,
Chambers of Demo & Associates`;

interface Draft {
  id: string;
  title: string;
  caseNo: string;
  status: 'PENDING APPROVAL' | 'APPROVED';
  generated: string;
  approvedBy?: string;
  body: string;
}

const SEED_DRAFTS: Draft[] = [
  {
    id: 'dr1',
    title: 'Demand Letter — Hassan v. Demo Supplies',
    caseNo: 'COMM/E/089/2026',
    status: 'PENDING APPROVAL',
    generated: '3 Jun 2025',
    body: DEMAND_LETTER_TEXT,
  },
  {
    id: 'dr2',
    title: 'Case Summary — Kamau v. Nairobi City County',
    caseNo: 'ELRC/E/112/2025',
    status: 'APPROVED',
    generated: '1 Jun 2025',
    approvedBy: 'Adv. David Otieno',
    body: 'Case summary of Kamau v. Nairobi City County — wrongful dismissal proceedings before the Employment & Labour Court. Client served 14 years before termination on 12 February 2025…',
  },
];

const DraftReviewPanel: React.FC<{ draft: Draft; onClose: () => void }> = ({ draft, onClose }) => {
  const [previewAs, setPreviewAs] = useState<'pa' | 'attorney'>('pa');
  const [text, setText] = useState(draft.body);

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-end bg-ink-900/40"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-[640px] flex-col overflow-y-auto border-l border-hairline bg-surface p-6 shadow-md"
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h3 className="font-serif text-xl font-medium text-ink-900">{draft.title}</h3>
            <Badge variant={draft.status === 'APPROVED' ? 'success' : 'warning'}>
              {draft.status}
            </Badge>
          </div>
          <Button variant="ghost" size="iconSm" onClick={onClose} aria-label="Close review">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mb-3 flex items-center gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Preview as:
          </span>
          <div className="inline-flex rounded-md border border-hairline bg-paper p-0.5">
            {(['pa', 'attorney'] as const).map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setPreviewAs(r)}
                className={cn(
                  'rounded px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  previewAs === r ? 'bg-primary text-paper' : 'text-ink-700 hover:text-ink-900',
                )}
              >
                {r === 'pa' ? 'PA Admin' : 'Advocate'}
              </button>
            ))}
          </div>
        </div>

        <Textarea
          value={text}
          onChange={e => setText(e.target.value)}
          className="min-h-[320px] flex-1 font-mono text-sm leading-relaxed"
        />

        {previewAs === 'pa' ? (
          <div className="mt-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Your view: PA Admin
            </p>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => void navigator.clipboard.writeText(text)}>
                Copy text
              </Button>
              <Button variant="ghost" size="iconSm" title="Edit" aria-label="Edit draft text">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              Awaiting advocate approval before use.
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Your view: Advocate
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">Approve draft</Button>
              <Button variant="destructive" size="sm">
                Reject
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void navigator.clipboard.writeText(text)}>
                Copy text
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AIModule: React.FC = () => {
  const casesQ = useCases();
  const cases = casesQ.data ?? [];
  const [selectedCase, setSelectedCase] = useState('');
  const [docType, setDocType] = useState('');
  const [drafts] = useState<Draft[]>(SEED_DRAFTS);
  const [reviewing, setReviewing] = useState<Draft | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Drafts"
        subtitle="Generate and review assisted legal document drafts."
      />

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-brass-text" />
            <h2 className="font-serif text-lg font-medium text-ink-900">Prepare a draft</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="draft-case">Related case</Label>
              <Select value={selectedCase || undefined} onValueChange={setSelectedCase}>
                <SelectTrigger id="draft-case">
                  <SelectValue placeholder="Select case…" />
                </SelectTrigger>
                <SelectContent>
                  {cases.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title} · {c.caseNo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="draft-type">Document type</Label>
              <Select value={docType || undefined} onValueChange={setDocType}>
                <SelectTrigger id="draft-type">
                  <SelectValue placeholder="Select type…" />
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
          </div>
          <Button className="w-full">
            <Sparkles className="h-4 w-4" />
            Generate draft
          </Button>
          <p className="text-center text-xs text-ink-muted">
            Drafts require advocate approval before use.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
          Recent drafts
        </h3>
        <div className="space-y-3">
          {drafts.map(d => (
            <Card key={d.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-serif text-base font-medium text-ink-900">{d.title}</h4>
                    <Badge variant={d.status === 'APPROVED' ? 'success' : 'warning'}>
                      {d.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Case {d.caseNo} · Generated {d.generated}
                    {d.approvedBy && <> · Approved by {d.approvedBy}</>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {d.status === 'PENDING APPROVAL' ? (
                    <Button variant="secondary" size="sm" onClick={() => setReviewing(d)}>
                      Review draft
                    </Button>
                  ) : (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => setReviewing(d)}>
                        View
                      </Button>
                      <Button variant="ghost" size="iconSm" title="Download" aria-label={`Download ${d.title}`}>
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {reviewing && <DraftReviewPanel draft={reviewing} onClose={() => setReviewing(null)} />}
    </div>
  );
};

export default AIModule;
