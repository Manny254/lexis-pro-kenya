import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Mail,
  MapPin,
  Menu,
  Phone,
  X,
} from 'lucide-react';
import { useFirmPublicInfo, usePracticeMutations } from '@/api/hooks';
import { CASE_TYPES, KENYAN_COUNTIES, type CaseType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  ArchMonogram,
  NairobiVectorMapSvg,
  PaperGrain,
  Reveal,
  RibbonedBriefSvg,
  TricolourHairline,
  usePrefersReducedMotion,
} from '@/components/public/PublicPrimitives';
import {
  CHAMBERS_COUNSEL,
  CHAMBERS_INSIGHTS,
  CHAMBERS_PRACTICE_AREAS,
  ILLUSTRATIVE_MATTERS,
} from '@/components/public/ChambersData';

const CHAMBERS_NAV = [
  { label: 'Practice', href: '#practice-areas' },
  { label: 'Counsel', href: '#counsel' },
  { label: 'Selected work', href: '#selected-work' },
  { label: 'Insights', href: '#insights' },
  { label: 'Contact', href: '#contact' },
];

const CHAMBERS_COURTS = [
  'High Court',
  'Environment and Land Court',
  'Employment and Labour Relations Court',
  'Milimani Commercial Courts',
];

const MATTER_FILTERS: Array<{ label: string; value: 'ALL' | CaseType }> = [
  { label: 'All matters', value: 'ALL' },
  { label: 'Land', value: 'Land Dispute' },
  { label: 'Commercial', value: 'Commercial Dispute' },
  { label: 'Employment', value: 'Employment / Labour' },
  { label: 'Succession', value: 'Succession / Probate' },
  { label: 'Criminal', value: 'Criminal Defense' },
  { label: 'Constitutional', value: 'Constitutional Petition' },
];

type Step2Field = 'fullName' | 'email' | 'phone' | 'matterSummary';

export const FirmWebsite: React.FC = () => {
  const firmQ = useFirmPublicInfo();
  const { createLead } = usePracticeMutations();
  const reduced = usePrefersReducedMotion();

  const firm = firmQ.data ?? {
    name: 'Chambers of Demo & Associates',
    address: 'Demo Plaza, Demo Road, Nairobi',
    phone: '+254 700 000 001',
    email: 'counsel@example.test',
  };

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Selected work filtering + fade + inline expansion
  const [matterFilter, setMatterFilter] = useState<'ALL' | CaseType>('ALL');
  const [fadingMatters, setFadingMatters] = useState(false);
  const [expandedMatterId, setExpandedMatterId] = useState<string | null>(ILLUSTRATIVE_MATTERS[0].id);

  // Consultation 3-step panel
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState({
    practiceArea: CASE_TYPES[0] as CaseType,
    fullName: '',
    email: '',
    phone: '',
    county: 'Nairobi',
    matterSummary: '',
  });
  const [touched, setTouched] = useState<Partial<Record<Step2Field, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<Step2Field, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState<{
    name: string;
    email: string;
    phone: string;
    county: string;
    area: string;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleFilterChange = (nextFilter: 'ALL' | CaseType) => {
    if (nextFilter === matterFilter) return;
    if (reduced) {
      setMatterFilter(nextFilter);
      return;
    }
    setFadingMatters(true);
    window.setTimeout(() => {
      setMatterFilter(nextFilter);
      setFadingMatters(false);
    }, 150);
  };

  const visibleMatters =
    matterFilter === 'ALL'
      ? ILLUSTRATIVE_MATTERS
      : ILLUSTRATIVE_MATTERS.filter(m => m.category === matterFilter);

  const validateStep2Field = (field: Step2Field, value: string): string => {
    const trimmed = value.trim();
    if (field === 'fullName') {
      if (!trimmed) return 'Full name is required.';
      if (trimmed.length < 2) return 'Enter your full name.';
    }
    if (field === 'email') {
      if (!trimmed) return 'Email address is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Enter a valid email address.';
    }
    if (field === 'phone') {
      if (!trimmed) return 'Phone number is required.';
      if (!/^(\+254|0)\s*[17]\d[\d\s-]{6,10}$/.test(trimmed)) {
        return 'Enter a valid Kenyan number, e.g. +254 700 000 001.';
      }
    }
    if (field === 'matterSummary') {
      if (!trimmed) return 'Briefly describe your matter so chambers can prepare.';
      if (trimmed.length < 10) return 'Add a little more context (at least 10 characters).';
    }
    return '';
  };

  const handleStep2Change = (field: Step2Field, value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    if (touched[field]) {
      const msg = validateStep2Field(field, value);
      setErrors(prev => {
        const next = { ...prev };
        if (msg) next[field] = msg;
        else delete next[field];
        return next;
      });
    }
  };

  const handleStep2Blur = (field: Step2Field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const msg = validateStep2Field(field, form[field]);
    setErrors(prev => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const handleStep2Next = () => {
    const fields: Step2Field[] = ['fullName', 'email', 'phone', 'matterSummary'];
    const nextErrors: Partial<Record<Step2Field, string>> = {};
    fields.forEach(f => {
      const msg = validateStep2Field(f, form[f]);
      if (msg) nextErrors[f] = msg;
    });
    setTouched({ fullName: true, email: true, phone: true, matterSummary: true });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.fullName) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.matterSummary) summaryRef.current?.focus();
      return;
    }
    setStep(3);
  };

  const submitBooking = async () => {
    setSubmitError('');
    try {
      await createLead.mutateAsync({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        county: form.county,
        practiceArea: form.practiceArea,
        matterSummary: form.matterSummary.trim(),
        source: 'BOOKING_FORM',
      });
      setSubmitted({
        name: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        county: form.county,
        area: form.practiceArea,
      });
    } catch (err) {
      setSubmitError(
        (err as Error).message || 'We could not record your consultation request. Please try again.',
      );
    }
  };

  const selectPracticeAreaAndScroll = (caseType: CaseType) => {
    setSubmitted(null);
    setForm(f => ({ ...f, practiceArea: caseType }));
    setStep(1);
    const el = document.getElementById('consultation');
    if (el) {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-paper text-ink-900">
      <a
        href="#chambers-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-paper focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-ink-900 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-paper text-ink-900">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex min-h-[44px] min-w-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ArchMonogram initials="D&A" size="sm" />
            <span className="truncate font-serif text-base font-medium tracking-tight text-ink-900">
              {firm.name}
            </span>
          </a>

          <nav aria-label="Chambers navigation" className="hidden items-center gap-6 lg:flex">
            {CHAMBERS_NAV.map(item => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-sm text-sm font-medium text-ink-700 transition-colors duration-150 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href="#consultation"
              className="inline-flex min-h-[44px] items-center rounded-md bg-ink-900 px-4 text-sm font-medium text-paper transition-colors duration-150 hover:bg-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Book a consultation
            </a>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close chambers menu' : 'Open chambers menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(o => !o)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-hairline-strong text-ink-900 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Full-screen mobile menu under 768px */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chambers mobile navigation"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-paper px-6 py-6 text-ink-900 md:hidden"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <div className="flex items-center gap-3">
              <ArchMonogram initials="D&A" size="sm" />
              <span className="font-serif text-base font-medium">{firm.name}</span>
            </div>
            <button
              type="button"
              aria-label="Close chambers menu"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-hairline-strong"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col divide-y divide-hairline">
            {CHAMBERS_NAV.map(item => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[56px] items-center justify-between font-serif text-2xl font-medium text-ink-900"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-4 w-4 text-brass-text" aria-hidden="true" />
              </a>
            ))}
          </nav>

          <a
            href="#consultation"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-ink-900 px-4 text-sm font-medium text-paper"
          >
            Book a consultation
          </a>
        </div>
      )}

      <main id="chambers-main">
        {/* Split Hero */}
        <section id="top" className="relative bg-paper py-14 md:py-24">
          <PaperGrain />
          <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center lg:gap-6">
              <div className="space-y-6 lg:col-span-7">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                  NAIROBI · MOMBASA · NAKURU · KISUMU
                </p>

                <h1 className="font-serif text-[44px] font-medium leading-[1.04] tracking-[-0.02em] text-ink-900 md:text-[clamp(52px,6vw,78px)]">
                  Counsel you can reach. Courts we{' '}
                  <em className="italic text-brass-text">know.</em>
                </h1>

                <p className="max-w-xl text-[18px] leading-[30px] text-ink-700 sm:text-[19px] sm:leading-[31px]">
                  {firm.name} advises individuals, family estates and commercial enterprises on land, commercial litigation, employment and succession matters from our Nairobi chambers.
                </p>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href="#consultation"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-ink-900 px-5 text-sm font-medium text-paper transition-colors duration-150 hover:bg-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <span>Book a consultation</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#practice-areas"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-hairline-strong bg-surface px-5 text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Our practice
                  </a>
                </div>
              </div>

              {/* Tall 3:4 Arch Frame on vellum */}
              <div className="lg:col-span-5">
                <div className="mx-auto flex aspect-[3/4] max-w-[380px] flex-col items-center justify-between rounded-t-[999px] rounded-b-sm border border-brass/50 bg-[#EFE6D2] px-6 pb-8 pt-12 text-center">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-brass-text">
                    D&amp;A · CHAMBERS BRIEF
                  </span>
                  <RibbonedBriefSvg className="h-auto w-full max-w-[210px]" />
                  <p className="border-t border-hairline-strong pt-3 font-mono text-[11px] text-ink-700">
                    {firm.name}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full-width Courts Strip on vellum */}
        <section
          aria-label="Courts of appearance"
          className="border-y border-hairline-strong bg-[#EFE6D2] py-7 text-ink-900"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <ul className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              {CHAMBERS_COURTS.map((court, idx) => (
                <li key={court} className="flex items-center gap-6">
                  <span className="font-serif text-lg italic text-ink-900 sm:text-xl">{court}</span>
                  {idx < CHAMBERS_COURTS.length - 1 && (
                    <span className="hidden text-xs text-brass-text lg:inline" aria-hidden="true">
                      ◇
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Practice Areas (01-06 numbered index) */}
        <section id="practice-areas" className="border-b border-hairline bg-paper py-[72px] md:py-[112px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-10 max-w-2xl space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                  OUR PRACTICE
                </p>
                <h2 className="font-serif text-[32px] font-medium leading-[1.1] tracking-[-0.015em] text-ink-900 md:text-[44px]">
                  Focused representation across registries and <em className="italic text-brass-text">tribunals.</em>
                </h2>
              </div>

              <div className="divide-y divide-hairline border-y border-hairline-strong">
                {CHAMBERS_PRACTICE_AREAS.map(area => (
                  <button
                    key={area.number}
                    type="button"
                    onClick={() => selectPracticeAreaAndScroll(area.caseType)}
                    className="group block w-full bg-paper px-4 py-6 text-left transition-colors duration-150 hover:bg-[#EFE6D2] focus-visible:bg-[#EFE6D2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
                  >
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center md:gap-6">
                      <span className="font-mono text-xs font-medium text-brass-text md:col-span-1">
                        {area.number}
                      </span>
                      <span className="font-serif text-[24px] font-medium leading-tight text-ink-900 sm:text-[28px] md:col-span-4">
                        {area.title}
                      </span>
                      <span className="text-sm leading-6 text-ink-700 md:col-span-6">
                        {area.description}
                      </span>
                      <span className="flex justify-end md:col-span-1">
                        <ArrowRight
                          className={`h-5 w-5 text-ink-900 ${
                            reduced
                              ? ''
                              : 'transition-transform duration-150 group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5'
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <div className="grid grid-rows-[0fr] transition-all duration-150 group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]">
                      <div className="overflow-hidden">
                        <p className="pt-2.5 font-mono text-xs text-ink-700 md:pl-[8.333%]">
                          Typical matters: {area.typicalMatters}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Counsel (3 profiles, non-interactive, arch monograms) */}
        <section id="counsel" className="border-b border-hairline bg-surface py-[72px] md:py-[112px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-12 max-w-2xl space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                  COUNSEL
                </p>
                <h2 className="font-serif text-[32px] font-medium leading-[1.1] tracking-[-0.015em] text-ink-900 md:text-[44px]">
                  Direct access to the people handling your <em className="italic text-brass-text">file.</em>
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
                {CHAMBERS_COUNSEL.map(person => (
                  <article
                    key={person.name}
                    className="flex flex-col justify-between border-t border-hairline-strong pt-6"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <ArchMonogram initials={person.initials} size="lg" />
                        <span className="font-mono text-xs text-ink-muted">{person.yearNote}</span>
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-serif text-[26px] font-medium leading-8 text-ink-900">
                          {person.name}
                        </h3>
                        <p className="font-mono text-xs uppercase tracking-[0.08em] text-brass-text">
                          {person.role}
                        </p>
                      </div>
                      <p className="text-sm font-medium text-ink-900">{person.focus}</p>
                      <p className="text-sm leading-6 text-ink-700">{person.style}</p>
                    </div>
                  </article>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Selected Work (ILLUSTRATIVE MATTERS) */}
        <section id="selected-work" className="border-b border-hairline bg-paper py-[72px] md:py-[112px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-2xl space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    ILLUSTRATIVE MATTERS
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.1] tracking-[-0.015em] text-ink-900 md:text-[44px]">
                    Selected <em className="italic text-brass-text">work.</em>
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter illustrative matters by practice area"
                  className="flex flex-wrap gap-2"
                >
                  {MATTER_FILTERS.map(filter => {
                    const active = matterFilter === filter.value;
                    return (
                      <button
                        key={filter.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleFilterChange(filter.value)}
                        className={`min-h-[44px] rounded-md border px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          active
                            ? 'border-ink-900 bg-ink-900 text-paper'
                            : 'border-hairline-strong bg-surface text-ink-700 hover:bg-row-hover'
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className={`divide-y divide-hairline border-y border-hairline-strong transition-opacity duration-150 ${
                  fadingMatters ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {visibleMatters.map(matter => {
                  const isOpen = expandedMatterId === matter.id;
                  return (
                    <div key={matter.id} className="bg-paper px-4 py-6 sm:px-6">
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
                        <div className="space-y-1 lg:col-span-3">
                          <p className="font-mono text-xs text-ink-900">{matter.court}</p>
                          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                            {matter.categoryLabel}
                          </p>
                        </div>

                        <div className="space-y-1.5 lg:col-span-5">
                          <h3 className="font-serif text-xl font-medium leading-7 text-ink-900">
                            {matter.title}
                          </h3>
                          <p className="text-sm leading-6 text-ink-700">{matter.summary}</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-4 lg:justify-end">
                          <span className="font-mono text-xs font-medium text-brass-text">
                            {matter.outcome}
                          </span>
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setExpandedMatterId(isOpen ? null : matter.id)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-hairline-strong bg-surface px-3 text-xs font-medium text-ink-900 transition-colors duration-150 hover:bg-row-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>{isOpen ? 'Hide steps' : 'What chambers did'}</span>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <ul className="mt-4 space-y-2 border-t border-hairline pt-4 text-xs leading-5 text-ink-700 lg:pl-[25%]">
                          {matter.steps.map(stepText => (
                            <li key={stepText} className="flex gap-2">
                              <span className="text-brass-text" aria-hidden="true">
                                —
                              </span>
                              <span>{stepText}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Insights (3 plain-language guides linking to /chambers/insights/:slug) */}
        <section id="insights" className="border-b border-hairline bg-surface py-[72px] md:py-[112px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-10 max-w-2xl space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                  INSIGHTS
                </p>
                <h2 className="font-serif text-[32px] font-medium leading-[1.1] tracking-[-0.015em] text-ink-900 md:text-[44px]">
                  Plain-language notes for <em className="italic text-brass-text">clients.</em>
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {CHAMBERS_INSIGHTS.map(article => (
                  <Link
                    key={article.slug}
                    to={`/chambers/insights/${article.slug}`}
                    className="group flex flex-col justify-between rounded-card border border-hairline bg-paper p-6 transition-colors duration-150 hover:border-hairline-strong hover:bg-[#EFE6D2]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-brass-text">
                        <span>{article.category}</span>
                        <span className="text-ink-muted">{article.readTime}</span>
                      </div>
                      <h3 className="font-serif text-2xl font-medium leading-8 text-ink-900">
                        {article.title}
                      </h3>
                      <p className="text-sm leading-6 text-ink-700">{article.excerpt}</p>
                    </div>
                    <div className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-ink-900">
                      <span>Read guide</span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 ${
                          reduced ? '' : 'transition-transform duration-150 group-hover:translate-x-1'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Contact & 3-Step Booking Panel */}
        <section id="contact" className="bg-paper py-[72px] md:py-[112px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-8">
              {/* Left Column: Contact + Abstract Nairobi Vector Map */}
              <div className="space-y-6 lg:col-span-5">
                <div className="space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    CONTACT CHAMBERS
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.1] tracking-[-0.015em] text-ink-900 md:text-[42px]">
                    Visit or write to our <em className="italic text-brass-text">desk.</em>
                  </h2>
                </div>

                <div className="space-y-3 border-y border-hairline py-5 text-sm text-ink-700">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass-text" aria-hidden="true" />
                    <span>{firm.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 shrink-0 text-brass-text" aria-hidden="true" />
                    <span className="font-mono text-ink-900">{firm.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-brass-text" aria-hidden="true" />
                    <span>{firm.email}</span>
                  </div>
                  <p className="pt-1 font-mono text-xs text-ink-muted">
                    Consultation hours: Monday to Friday, 08:00 – 17:00 EAT
                  </p>
                </div>

                <NairobiVectorMapSvg />
              </div>

              {/* Right Column: 3-Step Consultation Booking Panel */}
              <div id="consultation" className="lg:col-span-7">
                <div className="rounded-card border border-hairline-strong bg-surface p-6 sm:p-8">
                  {submitted ? (
                    <div className="space-y-5" role="status" aria-live="polite">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-success/30 bg-success/10 text-success">
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="font-serif text-2xl font-medium text-ink-900">
                        Consultation enquiry logged
                      </h3>
                      <p className="text-sm leading-6 text-ink-700">
                        Thank you, <strong className="font-medium text-ink-900">{submitted.name}</strong>. Your{' '}
                        <strong className="font-medium text-ink-900">{submitted.area}</strong> enquiry is registered in our chambers intake desk. A member of chambers will reply within one working day.
                      </p>
                      <dl className="grid grid-cols-1 gap-3 rounded-md border border-hairline bg-paper p-4 text-xs sm:grid-cols-2">
                        <div>
                          <dt className="font-mono uppercase text-ink-muted">Matter area</dt>
                          <dd className="mt-0.5 font-medium text-ink-900">{submitted.area}</dd>
                        </div>
                        <div>
                          <dt className="font-mono uppercase text-ink-muted">County</dt>
                          <dd className="mt-0.5 font-medium text-ink-900">{submitted.county}</dd>
                        </div>
                        <div>
                          <dt className="font-mono uppercase text-ink-muted">Email</dt>
                          <dd className="mt-0.5 font-medium text-ink-900">{submitted.email}</dd>
                        </div>
                        <div>
                          <dt className="font-mono uppercase text-ink-muted">Phone</dt>
                          <dd className="mt-0.5 font-mono font-medium text-ink-900">{submitted.phone}</dd>
                        </div>
                      </dl>
                      <Button
                        type="button"
                        variant="secondary"
                        className="min-h-[44px]"
                        onClick={() => {
                          setForm({
                            practiceArea: CASE_TYPES[0],
                            fullName: '',
                            email: '',
                            phone: '',
                            county: 'Nairobi',
                            matterSummary: '',
                          });
                          setTouched({});
                          setErrors({});
                          setSubmitError('');
                          setStep(1);
                          setSubmitted(null);
                        }}
                      >
                        Send another enquiry
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
                        <div>
                          <p className="font-mono text-xs uppercase tracking-[0.1em] text-brass-text">
                            BOOK A CONSULTATION
                          </p>
                          <h3 className="mt-1 font-serif text-2xl font-medium text-ink-900">
                            {step === 1
                              ? 'Select the matter area'
                              : step === 2
                                ? 'Your contact & matter details'
                                : 'Review & confirm intake'}
                          </h3>
                        </div>
                        <span className="font-mono text-xs font-medium text-ink-muted">
                          {step} of 3
                        </span>
                      </div>

                      {step === 1 && (
                        <div className="space-y-6">
                          <div
                            role="radiogroup"
                            aria-label="Practice area"
                            className="flex flex-wrap gap-2"
                          >
                            {CASE_TYPES.map(area => {
                              const selected = form.practiceArea === area;
                              return (
                                <button
                                  key={area}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  onClick={() => setForm(f => ({ ...f, practiceArea: area }))}
                                  className={`min-h-[44px] rounded-md border px-3.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                    selected
                                      ? 'border-ink-900 bg-ink-900 text-paper'
                                      : 'border-hairline-strong bg-paper text-ink-700 hover:bg-row-hover'
                                  }`}
                                >
                                  {area}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex justify-end">
                            <Button
                              type="button"
                              onClick={() => setStep(2)}
                              className="min-h-[44px] gap-2"
                            >
                              <span>Next</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      )}

                      {step === 2 && (
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <Label htmlFor="chambers-full-name">Full name</Label>
                            <Input
                              ref={nameRef}
                              id="chambers-full-name"
                              value={form.fullName}
                              onChange={e => handleStep2Change('fullName', e.target.value)}
                              onBlur={() => handleStep2Blur('fullName')}
                              aria-invalid={!!errors.fullName}
                              className="min-h-[44px]"
                            />
                            {errors.fullName && (
                              <p className="flex items-center gap-1.5 text-xs text-error">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {errors.fullName}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label htmlFor="chambers-email">Email address</Label>
                              <Input
                                ref={emailRef}
                                id="chambers-email"
                                type="email"
                                value={form.email}
                                onChange={e => handleStep2Change('email', e.target.value)}
                                onBlur={() => handleStep2Blur('email')}
                                aria-invalid={!!errors.email}
                                className="min-h-[44px]"
                              />
                              {errors.email && (
                                <p className="flex items-center gap-1.5 text-xs text-error">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  {errors.email}
                                </p>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <Label htmlFor="chambers-phone">Phone (+254)</Label>
                              <Input
                                ref={phoneRef}
                                id="chambers-phone"
                                type="tel"
                                placeholder="+254 700 000 001"
                                value={form.phone}
                                onChange={e => handleStep2Change('phone', e.target.value)}
                                onBlur={() => handleStep2Blur('phone')}
                                aria-invalid={!!errors.phone}
                                className="min-h-[44px]"
                              />
                              {errors.phone ? (
                                <p className="flex items-center gap-1.5 text-xs text-error">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  {errors.phone}
                                </p>
                              ) : (
                                <p className="text-xs text-ink-muted">e.g. +254 700 000 001 or 07XX…</p>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <Label htmlFor="chambers-county">County</Label>
                            <Select
                              value={form.county}
                              onValueChange={val => setForm(f => ({ ...f, county: val }))}
                            >
                              <SelectTrigger id="chambers-county" className="min-h-[44px]">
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
                            <Label htmlFor="chambers-summary">Brief matter summary</Label>
                            <Textarea
                              ref={summaryRef}
                              id="chambers-summary"
                              rows={4}
                              placeholder="Key dates, court or registry involved, and what you need help with."
                              value={form.matterSummary}
                              onChange={e => handleStep2Change('matterSummary', e.target.value)}
                              onBlur={() => handleStep2Blur('matterSummary')}
                              aria-invalid={!!errors.matterSummary}
                            />
                            {errors.matterSummary && (
                              <p className="flex items-center gap-1.5 text-xs text-error">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {errors.matterSummary}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-2">
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => setStep(1)}
                              className="min-h-[44px] gap-2"
                            >
                              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                              <span>Back</span>
                            </Button>
                            <Button
                              type="button"
                              onClick={handleStep2Next}
                              className="min-h-[44px] gap-2"
                            >
                              <span>Next</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      )}

                      {step === 3 && (
                        <div className="space-y-5">
                          {submitError && (
                            <div
                              role="alert"
                              className="flex flex-col gap-3 rounded-md border border-error/30 bg-error/10 p-4 text-sm text-error sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex items-start gap-2.5">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{submitError}</span>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void submitBooking()}
                                disabled={createLead.isPending}
                                className="min-h-[44px] shrink-0 border-error/40 text-error"
                              >
                                Try again
                              </Button>
                            </div>
                          )}

                          <dl className="space-y-3 rounded-md border border-hairline bg-paper p-5 text-sm">
                            <div className="flex flex-wrap justify-between gap-2 border-b border-hairline pb-2.5">
                              <dt className="font-mono text-xs uppercase text-ink-muted">
                                Matter area
                              </dt>
                              <dd className="font-medium text-ink-900">{form.practiceArea}</dd>
                            </div>
                            <div className="flex flex-wrap justify-between gap-2 border-b border-hairline pb-2.5">
                              <dt className="font-mono text-xs uppercase text-ink-muted">Name</dt>
                              <dd className="font-medium text-ink-900">{form.fullName}</dd>
                            </div>
                            <div className="flex flex-wrap justify-between gap-2 border-b border-hairline pb-2.5">
                              <dt className="font-mono text-xs uppercase text-ink-muted">Contact</dt>
                              <dd className="text-ink-900">
                                {form.email} · <span className="font-mono">{form.phone}</span>
                              </dd>
                            </div>
                            <div className="flex flex-wrap justify-between gap-2 border-b border-hairline pb-2.5">
                              <dt className="font-mono text-xs uppercase text-ink-muted">County</dt>
                              <dd className="text-ink-900">{form.county}</dd>
                            </div>
                            <div className="space-y-1">
                              <dt className="font-mono text-xs uppercase text-ink-muted">
                                Summary
                              </dt>
                              <dd className="leading-6 text-ink-700">{form.matterSummary}</dd>
                            </div>
                          </dl>

                          <p className="rounded border border-hairline bg-[#EFE6D2]/60 px-4 py-3 text-xs leading-5 text-ink-700">
                            Submitting this enquiry shares your contact and matter details with {firm.name} strictly for conflict checking and scheduling a consultation. Submitting does not create an advocate–client retainer before instructions are formally accepted.
                          </p>

                          <div className="flex items-center justify-between gap-3 pt-2">
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={createLead.isPending}
                              onClick={() => setStep(2)}
                              className="min-h-[44px] gap-2"
                            >
                              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                              <span>Back</span>
                            </Button>
                            <Button
                              type="button"
                              disabled={createLead.isPending}
                              onClick={() => void submitBooking()}
                              className="min-h-[44px] gap-2"
                            >
                              {createLead.isPending ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                  <span>Submitting enquiry…</span>
                                </>
                              ) : (
                                <span>Submit enquiry</span>
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Night #0B1524 Footer */}
      <footer className="bg-[#0B1524] text-[#F7F4EE]">
        <TricolourHairline />
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-10 border-b border-[#B08D4C]/25 pb-10 md:flex-row md:items-end">
            <div className="max-w-md space-y-3">
              <div className="flex items-center gap-3">
                <ArchMonogram initials="D&A" size="sm" tone="night" />
                <span className="font-serif text-2xl font-medium tracking-tight text-[#F7F4EE]">
                  {firm.name}
                </span>
              </div>
              <p className="text-sm leading-6 text-[#F7F4EE]/75">
                Litigation, land, employment and succession counsel in Nairobi and regional registries.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#F7F4EE]/80">
              {CHAMBERS_NAV.map(item => (
                <a
                  key={item.href}
                  href={item.href}
                  className="hover:text-[#F7F4EE] hover:underline"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 text-xs text-[#F7F4EE]/70">
            <span>Illustrative demo site · synthetic data</span>
            <Link
              to="/"
              className="font-medium text-[#D2B27A] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2B27A]"
            >
              Powered by Lexis Pro
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default FirmWebsite;
