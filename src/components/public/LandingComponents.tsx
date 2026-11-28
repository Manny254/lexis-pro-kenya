import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, FileCheck2, Lock, Pause, Play, ShieldCheck } from 'lucide-react';
import { Seal, PrivilegedSealMark } from '@/components/Seal';
import { CaseStageBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { usePrefersReducedMotion } from '@/components/public/PublicPrimitives';
import type { CaseStage } from '@/types';

interface DiaryRow {
  id: string;
  caseNo: string;
  title: string;
  court: string;
  time: string;
  urgency: string;
  urgent: boolean;
  stage: CaseStage;
  advocate: string;
  note: string;
}

interface FirmDiaryData {
  id: 'waweru' | 'kamau';
  name: string;
  dateLabel: string;
  activeCount: string;
  rows: DiaryRow[];
}

const FIRMS_DATA: Record<'waweru' | 'kamau', FirmDiaryData> = {
  waweru: {
    id: 'waweru',
    name: 'Waweru & Otieno Advocates',
    dateLabel: 'Thu 26 Nov 2026',
    activeCount: '3 matters today',
    rows: [
      {
        id: 'w1',
        caseNo: 'HCCC/E118/2025',
        title: 'Mwangi Holdings v Rift Logistics Ltd',
        court: 'Milimani Commercial Courts · Rm 4',
        time: '09:00 EAT',
        urgency: 'Today',
        urgent: true,
        stage: 'Hearing',
        advocate: 'Amina Waweru',
        note: 'Mention for directions on witness statements and bundle pagination.',
      },
      {
        id: 'w2',
        caseNo: 'ELC/042/2026',
        title: 'Njoroge Family Estate — Kiambu Parcel',
        court: 'Environment & Land Court · Nairobi',
        time: '10:30 EAT',
        urgency: 'In 2 days',
        urgent: true,
        stage: 'Pre-Trial',
        advocate: 'David Otieno',
        note: 'Confirm surveyor report service before pre-trial conference.',
      },
      {
        id: 'w3',
        caseNo: 'ELRC/204/2025',
        title: 'Kariuki v Savannah Freight Services',
        court: 'Employment & Labour Relations Court',
        time: '14:00 EAT',
        urgency: 'In 5 days',
        urgent: false,
        stage: 'Mediation',
        advocate: 'Amina Waweru',
        note: 'Court-annexed mediation session scheduled with counsel.',
      },
    ],
  },
  kamau: {
    id: 'kamau',
    name: 'Kamau, Njoroge & Co.',
    dateLabel: 'Thu 26 Nov 2026',
    activeCount: '3 matters today',
    rows: [
      {
        id: 'k1',
        caseNo: 'CMCC/1903/2026',
        title: 'Athi River Hardware v Tatu Builders',
        court: 'Nairobi Chief Magistrate Court · Rm 7',
        time: '08:45 EAT',
        urgency: 'Today',
        urgent: true,
        stage: 'Hearing',
        advocate: 'Peter Kamau',
        note: 'Defence hearing on supply invoices and delivery notes.',
      },
      {
        id: 'k2',
        caseNo: 'SUCC/811/2025',
        title: 'Estate of the Late Wanjiru Mbugua',
        court: 'High Court Family Division · Milimani',
        time: '11:15 EAT',
        urgency: 'Tomorrow',
        urgent: true,
        stage: 'Filing',
        advocate: 'Esther Njoroge',
        note: 'Certificate of confirmation of grant ready for registry collection.',
      },
      {
        id: 'k3',
        caseNo: 'JR/067/2026',
        title: 'R v County Licensing Board ex p. Meru Growers',
        court: 'High Court Judicial Review Division',
        time: '15:00 EAT',
        urgency: 'In 6 days',
        urgent: false,
        stage: 'Judgment',
        advocate: 'Peter Kamau',
        note: 'Judgment notice issued; prepare client briefing letter.',
      },
    ],
  },
};

export const FirmDiaryPreview: React.FC = () => {
  const [selectedFirm, setSelectedFirm] = useState<'waweru' | 'kamau'>('waweru');
  const firm = FIRMS_DATA[selectedFirm];
  const [activeRowId, setActiveRowId] = useState<string>(firm.rows[0].id);

  useEffect(() => {
    setActiveRowId(FIRMS_DATA[selectedFirm].rows[0].id);
  }, [selectedFirm]);

  const activeRow = firm.rows.find(r => r.id === activeRowId) ?? firm.rows[0];

  return (
    <div className="space-y-3">
      {/* Two-firm isolation switch */}
      <div
        role="radiogroup"
        aria-label="Preview isolated firm workspaces"
        className="inline-flex w-full flex-wrap gap-1.5 rounded-md border border-[#B08D4C]/35 bg-[#0F1B2D] p-1 sm:w-auto"
      >
        {(['waweru', 'kamau'] as const).map(key => {
          const item = FIRMS_DATA[key];
          const checked = selectedFirm === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => setSelectedFirm(key)}
              className={`flex min-h-[44px] flex-1 items-center justify-center rounded px-3.5 py-2 text-center text-xs font-medium leading-tight transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2B27A] sm:flex-initial ${
                checked
                  ? 'bg-[#EFE6D2] text-[#0F1B2D]'
                  : 'text-[#F7F4EE]/80 hover:bg-[#F7F4EE]/10 hover:text-[#F7F4EE]'
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      {/* Product Frame reusing actual Today styling and badges */}
      <div className="overflow-hidden rounded-card border border-[#B08D4C]/45 bg-paper text-ink-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Seal size={20} />
            <div className="min-w-0">
              <p className="truncate font-serif text-[15px] font-medium text-ink-900">{firm.name}</p>
              <p className="font-mono text-[11px] text-ink-muted">
                {firm.dateLabel} · {firm.activeCount}
              </p>
            </div>
          </div>
          <PrivilegedSealMark />
        </div>

        <div className="divide-y divide-hairline bg-paper">
          {firm.rows.map(row => {
            const isSelected = row.id === activeRow.id;
            return (
              <button
                key={row.id}
                type="button"
                aria-pressed={isSelected}
                onMouseEnter={() => setActiveRowId(row.id)}
                onFocus={() => setActiveRowId(row.id)}
                onClick={() => setActiveRowId(row.id)}
                className={`flex min-h-[56px] w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                  isSelected ? 'bg-row-hover' : 'bg-paper hover:bg-row-hover'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-medium text-ink-700">{row.caseNo}</span>
                    <span className="text-sm font-medium text-ink-900">{row.title}</span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {row.time} · {row.court}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={row.urgent ? 'error' : 'neutral'}>
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {row.urgency}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live inline case preview */}
        <div
          aria-live="polite"
          className="border-t border-hairline bg-surface px-4 py-3.5 sm:px-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-brass-text">
                Matter brief
              </span>
              <span className="text-hairline-strong">·</span>
              <span className="font-mono text-xs text-ink-700">{activeRow.caseNo}</span>
            </div>
            <CaseStageBadge stage={activeRow.stage} />
          </div>
          <p className="mt-1.5 text-[13px] leading-5 text-ink-700">{activeRow.note}</p>
          <p className="mt-1 font-mono text-[11px] text-ink-muted">
            Advocate: {activeRow.advocate} · {activeRow.court}
          </p>
        </div>
      </div>

      <p className="font-mono text-[12px] leading-5 text-[#D2B27A]">
        Another firm&apos;s records never reach your screen.
      </p>
    </div>
  );
};

const KENYAN_COURTS_MARQUEE = [
  'High Court',
  'Environment and Land Court',
  'Employment and Labour Relations Court',
  'Milimani Commercial Courts',
  "Magistrates' Courts",
  'Court of Appeal',
];

export const CourtsMarqueeStrip: React.FC = () => {
  const reduced = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) return;
    const el = trackRef.current;
    if (!el) return;
    let rafId: number | null = null;
    let offset = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(ts - lastTs, 64);
      lastTs = ts;
      if (!paused) {
        offset += (dt / 1000) * 28; // calm 28px/sec
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0 && offset >= halfWidth) {
          offset -= halfWidth;
        }
        el.style.transform = `translateX(-${offset.toFixed(2)}px)`;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [paused, reduced]);

  return (
    <section
      aria-label="Kenyan courts supported"
      className="border-y border-hairline-strong bg-[#EFE6D2] py-8 text-ink-900"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {reduced ? (
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {KENYAN_COURTS_MARQUEE.map((court, idx) => (
              <li key={court} className="flex items-center gap-4">
                <span className="font-serif text-xl italic text-ink-900 sm:text-2xl">{court}</span>
                {idx < KENYAN_COURTS_MARQUEE.length - 1 && (
                  <span className="text-sm text-brass-text" aria-hidden="true">
                    ◇
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1 overflow-hidden">
              <div ref={trackRef} className="flex w-max items-center will-change-transform">
                {[0, 1].map(loopIdx => (
                  <div
                    key={loopIdx}
                    aria-hidden={loopIdx === 1}
                    className="flex shrink-0 items-center"
                  >
                    {KENYAN_COURTS_MARQUEE.map(court => (
                      <span key={`${loopIdx}-${court}`} className="flex items-center">
                        <span className="whitespace-nowrap px-4 font-serif text-xl italic text-ink-900 sm:text-2xl">
                          {court}
                        </span>
                        <span className="text-sm text-brass-text" aria-hidden="true">
                          ◇
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaused(p => !p)}
              aria-pressed={paused}
              aria-label={paused ? 'Play courts list' : 'Pause courts list'}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-hairline-strong bg-paper px-3 text-xs font-medium text-ink-900 transition-colors duration-150 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Play</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              )}
            </button>
          </div>
        )}

        <p className="mt-4 font-mono text-xs uppercase tracking-[0.1em] text-brass-text">
          Speaks the language of Kenyan courts.
        </p>
      </div>
    </section>
  );
};

export const ChapterExportCard: React.FC = () => {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState<number>(reduced ? 3 : 0);

  useEffect(() => {
    if (reduced) {
      setStep(3);
      return;
    }
    const timer = window.setInterval(() => {
      setStep(prev => (prev + 1) % 4);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [reduced]);

  const progress = step === 0 ? 32 : step === 1 ? 68 : step === 2 ? 92 : 100;
  const done = step === 3;

  return (
    <div className="rounded-card border border-hairline-strong bg-surface p-6 text-ink-900">
      <div className="flex items-center justify-between border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-brass-text" aria-hidden="true" />
          <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-ink-700">
            Firm archive export
          </span>
        </div>
        <span className="font-mono text-xs text-ink-muted">JSON · CSV</span>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-ink-900">
            {done ? 'Archive verified and ready' : 'Bundling firm records…'}
          </span>
          <span className="font-mono text-ink-700">{progress}%</span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-row-hover">
          <div
            className="h-full bg-ink-900 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <ul className="grid grid-cols-2 gap-2 pt-2 text-xs text-ink-700 sm:grid-cols-4">
          {['Clients', 'Cases', 'Documents', 'Audit log'].map((label, idx) => {
            const checked = step >= idx || done;
            return (
              <li
                key={label}
                className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 ${
                  checked ? 'border-hairline-strong bg-paper text-ink-900' : 'border-hairline bg-surface text-ink-muted'
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${checked ? 'text-success' : 'text-hairline-strong'}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-2 rounded border border-hairline bg-paper px-3.5 py-2.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
            SHA-256 verification digest
          </p>
          <p className="mt-0.5 break-all font-mono text-xs text-ink-900">
            {done
              ? '8e4c19a3d72b0f641c8852aa93f0e112c47d90e4b8a1723f991a2'
              : 'Computing digest across bundle…'}
          </p>
        </div>
      </div>
    </div>
  );
};

interface DayMoment {
  time: string;
  person: string;
  role: string;
  title: string;
  summary: string;
  cropLabel: string;
  cropRef: string;
  cropLine: string;
  cropMeta: string;
  cropBadge: string;
}

const DAY_MOMENTS: DayMoment[] = [
  {
    time: '07:40 EAT',
    person: 'Amina',
    role: 'Managing Partner',
    title: 'Morning docket before Milimani',
    summary:
      'Amina opens Today over tea. Two morning mentions and a service deadline sit in order of urgency at the top of her screen.',
    cropLabel: 'Today · Urgent queue',
    cropRef: 'HCCC/E118/2025',
    cropLine: 'Mwangi Holdings v Rift Logistics Ltd',
    cropMeta: '09:00 EAT · Milimani Commercial Rm 4',
    cropBadge: 'Today',
  },
  {
    time: '10:15 EAT',
    person: 'David',
    role: 'Senior Advocate',
    title: 'Corridor update from phone',
    summary:
      'Leaving court, David logs the new hearing date from the corridor and assigns Grace a filing task due before Friday.',
    cropLabel: 'Hearing & task update',
    cropRef: 'ELC/042/2026',
    cropLine: 'Serve supplementary affidavit before Friday 16:00 EAT',
    cropMeta: 'Assigned to Grace Muthoni · Priority High',
    cropBadge: 'Assigned',
  },
  {
    time: '14:30 EAT',
    person: 'Grace',
    role: 'Practice Clerk',
    title: 'Client intake & authority recorded',
    summary:
      'Grace converts a qualified consultation enquiry into an active client file and logs instruction authority in the timeline.',
    cropLabel: 'Client authority timeline',
    cropRef: 'FILE/2026/0142',
    cropLine: 'Demo Supplies Ltd · Instruction authority granted',
    cropMeta: 'Recorded by Grace Muthoni · 14:30 EAT',
    cropBadge: 'Granted',
  },
  {
    time: '17:45 EAT',
    person: 'Samuel',
    role: 'Associate Advocate',
    title: 'Evening check & clean handover',
    summary:
      'Before closing chambers, Samuel reviews the day’s activity chain and verifies the chambers archive checksum.',
    cropLabel: 'Audit trail & archive',
    cropRef: 'CHAIN · VERIFIED',
    cropLine: '14 workspace entries recorded today across 4 files',
    cropMeta: 'Digest 8e4c…91a2 · Portable export ready',
    cropBadge: 'Verified',
  },
];

export const DayInPracticeTimeline: React.FC = () => {
  const reduced = usePrefersReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [userLocked, setUserLocked] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || userLocked) return;
    const el = containerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        if (rect.top < vh * 0.7 && rect.bottom > vh * 0.2) {
          const progress = Math.min(
            0.999,
            Math.max(0, (vh * 0.6 - rect.top) / Math.max(rect.height, 300)),
          );
          const nextIdx = Math.min(DAY_MOMENTS.length - 1, Math.floor(progress * DAY_MOMENTS.length));
          setActiveIdx(nextIdx);
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reduced, userLocked]);

  const active = DAY_MOMENTS[activeIdx];

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Desktop horizontal 4-step strip; mobile vertical list */}
      <div
        role="tablist"
        aria-label="Moments in a chambers day"
        className="grid grid-cols-1 gap-3 md:grid-cols-4"
      >
        {DAY_MOMENTS.map((moment, idx) => {
          const selected = idx === activeIdx;
          return (
            <button
              key={moment.time}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setUserLocked(true);
                setActiveIdx(idx);
              }}
              className={`min-h-[44px] rounded-card border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                selected
                  ? 'border-ink-900 bg-[#EFE6D2] text-ink-900'
                  : 'border-hairline bg-surface text-ink-700 hover:bg-row-hover'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-brass-text">{moment.time}</span>
                <span className="font-mono text-[11px] text-ink-muted">{moment.person}</span>
              </div>
              <p className="mt-1.5 font-serif text-lg font-medium leading-6 text-ink-900">
                {moment.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Focused active moment + UI crop */}
      <div
        role="tabpanel"
        aria-live="polite"
        className="grid grid-cols-1 gap-6 rounded-card border border-hairline-strong bg-surface p-6 lg:grid-cols-12 lg:items-center lg:p-8"
      >
        <div className="space-y-3 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-brass-text">
            <span>{active.time}</span>
            <span aria-hidden="true">·</span>
            <span>
              {active.person}, {active.role}
            </span>
          </div>
          <h3 className="font-serif text-2xl font-medium leading-8 text-ink-900 sm:text-[28px] sm:leading-9">
            {active.title}
          </h3>
          <p className="text-[16px] leading-7 text-ink-700">{active.summary}</p>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-card border border-hairline-strong bg-paper p-5">
            <div className="flex items-center justify-between border-b border-hairline pb-2.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                {active.cropLabel}
              </span>
              <Badge variant={activeIdx === 0 ? 'error' : activeIdx === 2 ? 'success' : 'brass'}>
                {active.cropBadge}
              </Badge>
            </div>
            <div className="mt-3.5 space-y-1.5">
              <p className="font-mono text-xs text-brass-text">{active.cropRef}</p>
              <p className="text-sm font-medium text-ink-900">{active.cropLine}</p>
              <p className="text-xs text-ink-muted">{active.cropMeta}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Compact privilege badge footer inside timeline */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <ShieldCheck className="h-4 w-4 text-brass-text" aria-hidden="true" />
        <span>All four actions sit inside one firm-isolated audit record.</span>
        <Lock className="ml-1 h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
      </div>
    </div>
  );
};
