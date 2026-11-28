import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Menu,
  X,
} from 'lucide-react';
import { useSubmitPartnerRequest } from '@/api/hooks';
import {
  PARTNER_FIRM_SIZE_OPTIONS,
  PARTNER_ROLE_OPTIONS,
  validatePartnerRequestField,
  type PartnerFirmSize,
  type PartnerRequestErrors,
  type PartnerRequestField,
  type PartnerRequestFields,
  type PartnerRole,
} from '@/lib/partnerRequest';
import { PrivilegedSealMark, Seal } from '@/components/Seal';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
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
  DiaryLedgerSvg,
  EditorialNightPlate,
  PaperGrain,
  Reveal,
  TricolourHairline,
} from '@/components/public/PublicPrimitives';
import {
  ChapterExportCard,
  CourtsMarqueeStrip,
  DayInPracticeTimeline,
  FirmDiaryPreview,
} from '@/components/public/LandingComponents';

const NAV_ITEMS = [
  { label: 'Product', href: '#chapter-diary' },
  { label: 'Privacy', href: '#chapter-privilege' },
  { label: 'A day in practice', href: '#day-in-practice' },
  { label: 'Questions', href: '#questions' },
];

const BEFORE_AFTER_ROWS = [
  {
    today: 'WhatsApp threads and wall diaries',
    after: 'One court diary ordered by urgency',
  },
  {
    today: 'Client records across email attachments',
    after: 'One record per client with instruction timeline',
  },
  {
    today: 'Morning scramble outside Milimani corridors',
    after: 'Next hearing dates and tasks shared across chambers',
  },
  {
    today: 'One shared login for advocates and clerks',
    after: 'Individual sign-ins with role boundaries and activity history',
  },
  {
    today: 'Spreadsheets trapped in folders nobody can verify',
    after: 'Portable firm export ready whenever chambers chooses',
  },
];

const FAQ_ITEMS = [
  {
    value: 'live',
    q: 'Is this live?',
    a: 'We are validating Lexis Pro Kenya with practising Kenyan chambers right now; it is not open for general release yet. Design-partner firms test the daily diary, case files, and portable export alongside our team.',
  },
  {
    value: 'programme',
    q: 'What does the validation programme involve?',
    a: 'We start with a brief introduction call to understand your firm’s routine, prepare a workspace for your team of two to five, and check in regularly while you test hearings, deadlines, client intake, and handovers.',
  },
  {
    value: 'visibility',
    q: 'Who can see my clients’ files?',
    a: 'We are building it so that each firm works inside an isolated workspace and another firm’s records never reach your screen. Inside chambers, access follows the role assigned to each colleague.',
  },
  {
    value: 'export',
    q: 'Can I take my data out?',
    a: 'We are building immediate JSON and CSV firm exports with no approval gate, so authorised partners and admins can take out clients, cases, document metadata, and activity history whenever they choose.',
  },
  {
    value: 'ai',
    q: 'Does it use AI?',
    a: 'There is no AI in this version. Dockets, matter timelines, and client files are organised strictly from the records your chambers enters.',
  },
];

const FIRM_SIZE_LABELS: Record<PartnerFirmSize, string> = {
  '1': '1',
  '2 to 5': '2 to 5',
  '6 to 10': '6 to 10',
  'More than 10': 'More',
};

const INITIAL_FORM: PartnerRequestFields = {
  firmName: '',
  contactName: '',
  role: 'Partner',
  email: '',
  phone: '',
  firmSize: '2 to 5',
  note: '',
};

export const Landing: React.FC = () => {
  const submitMutation = useSubmitPartnerRequest();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [form, setForm] = useState<PartnerRequestFields>(INITIAL_FORM);
  const [touched, setTouched] = useState<Partial<Record<PartnerRequestField, boolean>>>({});
  const [errors, setErrors] = useState<PartnerRequestErrors>({});
  const [receipt, setReceipt] = useState<{ id: string; firmName: string } | null>(null);
  const [submitError, setSubmitError] = useState('');

  const firmRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 64);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const validateVisibleField = (field: PartnerRequestField, value: string): string | undefined => {
    if (field === 'phone') {
      if (!value.trim()) return undefined; // Optional inside "Add more detail"
      return validatePartnerRequestField('phone', value);
    }
    return validatePartnerRequestField(field, value);
  };

  const handleFieldChange = (field: PartnerRequestField, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const nextErr = validateVisibleField(field, value);
      setErrors(prev => {
        const copy = { ...prev };
        if (nextErr) copy[field] = nextErr;
        else delete copy[field];
        return copy;
      });
    }
  };

  const handleFieldBlur = (field: PartnerRequestField) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const nextErr = validateVisibleField(field, form[field]);
    setErrors(prev => {
      const copy = { ...prev };
      if (nextErr) copy[field] = nextErr;
      else delete copy[field];
      return copy;
    });
  };

  const focusFirstInvalid = (nextErrors: PartnerRequestErrors) => {
    if (nextErrors.firmName) firmRef.current?.focus();
    else if (nextErrors.contactName) contactRef.current?.focus();
    else if (nextErrors.email) emailRef.current?.focus();
    else if (nextErrors.phone) {
      setDetailsOpen(true);
      window.requestAnimationFrame(() => phoneRef.current?.focus());
    } else if (nextErrors.note) {
      setDetailsOpen(true);
      window.requestAnimationFrame(() => noteRef.current?.focus());
    }
  };

  const submitForm = async () => {
    setSubmitError('');

    const nextTouched: Partial<Record<PartnerRequestField, boolean>> = {
      firmName: true,
      contactName: true,
      email: true,
      phone: !!form.phone.trim(),
      note: !!form.note.trim(),
    };
    setTouched(nextTouched);

    const nextErrors: PartnerRequestErrors = {};
    (['firmName', 'contactName', 'email'] as PartnerRequestField[]).forEach(field => {
      const err = validateVisibleField(field, form[field]);
      if (err) nextErrors[field] = err;
    });
    if (form.phone.trim()) {
      const phoneErr = validateVisibleField('phone', form.phone);
      if (phoneErr) nextErrors.phone = phoneErr;
    }
    if (form.note.trim()) {
      const noteErr = validateVisibleField('note', form.note);
      if (noteErr) nextErrors.note = noteErr;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalid(nextErrors);
      return;
    }

    try {
      const res = await submitMutation.mutateAsync({
        firmName: form.firmName.trim(),
        contactName: form.contactName.trim(),
        role: form.role,
        email: form.email.trim(),
        phone: form.phone.trim() || '+254 700 000 000',
        firmSize: form.firmSize,
        note: form.note.trim() || undefined,
      });
      setReceipt({ id: res.id, firmName: res.firmName });
    } catch (err) {
      setSubmitError((err as Error).message || 'We could not send your request right now. Please try again.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitForm();
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-paper text-ink-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-paper focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-ink-900 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>

      {/* Fixed Header: transparent on Night hero -> solid paper after 64px */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'border-b border-hairline bg-paper text-ink-900'
            : 'bg-transparent text-[#F7F4EE]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Seal size={22} />
            <span className="truncate font-serif text-base font-medium tracking-tight">
              Lexis Pro Kenya
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {NAV_ITEMS.map(item => (
              <a
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-sm text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  scrolled
                    ? 'text-ink-700 hover:text-ink-900'
                    : 'text-[#F7F4EE]/85 hover:text-[#F7F4EE]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-4 md:flex">
            <Link
              to="/sign-in"
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-sm px-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                scrolled
                  ? 'text-ink-900 hover:underline'
                  : 'text-[#F7F4EE] hover:text-[#D2B27A]'
              }`}
            >
              Sign in
            </Link>
            <a
              href="#validation-request"
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                scrolled
                  ? 'bg-ink-900 text-paper hover:bg-ink-700'
                  : 'bg-[#EFE6D2] text-[#0F1B2D] hover:bg-paper'
              }`}
            >
              Join the validation programme
            </a>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(o => !o)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-current/20 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0B1524] px-6 py-6 text-[#F7F4EE] md:hidden"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Seal size={22} />
              <span className="font-serif text-base font-medium">Lexis Pro Kenya</span>
            </div>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#B08D4C]/40 text-[#F7F4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2B27A]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col divide-y divide-[#B08D4C]/20">
            {NAV_ITEMS.map(item => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[56px] items-center justify-between font-serif text-2xl font-medium text-[#F7F4EE]"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-4 w-4 text-[#D2B27A]" aria-hidden="true" />
              </a>
            ))}
          </nav>

          <div className="space-y-3 border-t border-[#B08D4C]/25 pt-6">
            <a
              href="#validation-request"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#EFE6D2] px-4 text-sm font-medium text-[#0F1B2D]"
            >
              Join the validation programme
            </a>
            <Link
              to="/sign-in"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] w-full items-center justify-center rounded-md border border-[#B08D4C]/50 px-4 text-sm font-medium text-[#F7F4EE]"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}

      <main id="main-content">
        {/* Hero on Night #0B1524 */}
        <section
          id="top"
          className="relative bg-[#0B1524] pb-20 pt-28 text-[#F7F4EE] md:flex md:min-h-[760px] md:items-center md:pb-24 md:pt-32"
        >
          <PaperGrain />
          <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center lg:gap-6">
              <div className="space-y-6 lg:col-span-6">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#D2B27A]">
                  FOR KENYAN CHAMBERS OF TWO TO FIVE
                </p>

                <h1 className="font-serif text-[44px] font-medium leading-[1.02] tracking-[-0.02em] text-[#F7F4EE] md:text-[clamp(56px,7vw,96px)]">
                  Your clients&apos; files stay{' '}
                  <em className="italic text-[#D2B27A]">yours.</em>
                </h1>

                <p className="max-w-xl text-[18px] leading-[30px] text-[#F7F4EE]/85 sm:text-[20px] sm:leading-[32px]">
                  A practice workspace for Kenyan advocates: the court diary, the case file and the client record in one calm place.
                </p>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href="#validation-request"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#EFE6D2] px-5 text-sm font-medium text-[#0F1B2D] transition-colors duration-150 hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2B27A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1524]"
                  >
                    <span>Join the validation programme</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#day-in-practice"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#B08D4C]/55 px-5 text-sm font-medium text-[#F7F4EE] transition-colors duration-150 hover:bg-[#F7F4EE]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D2B27A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1524]"
                  >
                    See how a day runs
                  </a>
                </div>

                <p className="pt-1 font-mono text-xs text-[#D2B27A]">
                  Now inviting design-partner firms
                </p>
              </div>

              <div className="lg:col-span-6">
                <FirmDiaryPreview />
              </div>
            </div>
          </div>
        </section>

        {/* Courts Strip (#EFE6D2 vellum) */}
        <CourtsMarqueeStrip />

        {/* Chapter 01: The diary */}
        <section
          id="chapter-diary"
          className="border-b border-hairline bg-paper py-[72px] md:py-[128px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-6">
                <div className="space-y-5 lg:col-span-5">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    01 · THE DIARY
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-ink-900 md:text-[clamp(36px,4vw,56px)]">
                    Nothing <em className="italic text-brass-text">missed.</em>
                  </h2>
                  <p className="text-[18px] leading-[30px] text-ink-700">
                    Before 08:00, every mention, hearing and filing deadline across the firm sits in one calm list ordered by what needs court attention today.
                  </p>
                  <div className="border-t border-hairline pt-4">
                    <DiaryLedgerSvg className="h-28 w-auto" />
                    <p className="mt-2 text-[13px] leading-[20px] text-ink-muted">
                      Cause-list dates, registry tasks and advocate assignments share one docket.
                    </p>
                  </div>
                </div>

                <div className="space-y-5 lg:col-span-6 lg:col-start-7">
                  <div className="overflow-hidden rounded-card border border-hairline-strong bg-surface">
                    <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
                      <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                        Today · On the calendar
                      </span>
                      <span className="font-mono text-xs text-ink-700">East Africa Time</span>
                    </div>
                    <div className="divide-y divide-hairline">
                      <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                        <div>
                          <p className="font-mono text-[11px] text-ink-700">HCCC/E118/2025</p>
                          <p className="text-sm font-medium text-ink-900">
                            Directions mention — Mwangi Holdings
                          </p>
                          <p className="text-xs text-ink-muted">09:00 · Milimani Commercial Courts</p>
                        </div>
                        <Badge variant="error">Today</Badge>
                      </div>
                      <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                        <div>
                          <p className="font-mono text-[11px] text-ink-700">ELC/042/2026</p>
                          <p className="text-sm font-medium text-ink-900">
                            Serve supplementary affidavit &amp; index
                          </p>
                          <p className="text-xs text-ink-muted">Assigned to Grace Muthoni</p>
                        </div>
                        <Badge variant="warning">In 2 days</Badge>
                      </div>
                    </div>
                  </div>

                  <EditorialNightPlate
                    slotLabel="07:40 EAT · Chambers desk"
                    caption="Quiet preparation before morning mentions — cause list, brief and diary aligned."
                    variant="desk"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Chapter 02: Privilege */}
        <section
          id="chapter-privilege"
          className="border-b border-hairline bg-surface py-[72px] md:py-[128px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-6">
                <div className="order-2 space-y-4 lg:order-1 lg:col-span-6">
                  <div className="rounded-card border border-hairline-strong bg-paper p-5">
                    <div className="flex items-center justify-between border-b border-hairline pb-3">
                      <PrivilegedSealMark />
                      <span className="font-mono text-[11px] text-ink-muted">Role boundaries</span>
                    </div>

                    <div className="mt-4 divide-y divide-hairline text-xs">
                      <div className="grid grid-cols-3 gap-2 py-2.5 font-medium text-ink-900">
                        <span>Partner</span>
                        <span className="col-span-2 text-ink-700">
                          Matters, team administration, audit timeline, portable export
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 py-2.5 font-medium text-ink-900">
                        <span>Advocate</span>
                        <span className="col-span-2 text-ink-700">
                          Clients, case briefs, calendar appearances, files &amp; notes
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 py-2.5 font-medium text-ink-900">
                        <span>Practice Clerk</span>
                        <span className="col-span-2 text-ink-700">
                          Intake leads, registry tasks, filing deadlines &amp; calendar
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 rounded border border-hairline bg-surface p-3.5">
                      <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted">
                        <span>ACTIVITY TIMELINE</span>
                        <span>HASH VERIFIED</span>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-ink-900">
                        Amina Waweru opened case file HCCC/E118/2025
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        07:42 EAT · Session signed in via two-factor verification
                      </p>
                    </div>
                  </div>
                </div>

                <div className="order-1 space-y-5 lg:order-2 lg:col-span-5 lg:col-start-8">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    02 · PRIVILEGE
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-ink-900 md:text-[clamp(36px,4vw,56px)]">
                    Privileged by <em className="italic text-brass-text">design.</em>
                  </h2>
                  <p className="text-[18px] leading-[30px] text-ink-700">
                    Each practice works inside its own isolated workspace. Every member signs in on their own account with clear role boundaries and an append-only record of file access.
                  </p>
                  <p className="text-[13px] leading-[20px] text-ink-muted">
                    No shared firm passwords. No blurred lines between clerks, advocates and managing partners.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Chapter 03: Custody */}
        <section
          id="chapter-custody"
          className="border-b border-hairline bg-paper py-[72px] md:py-[128px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-6">
                <div className="space-y-5 lg:col-span-5">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    03 · CUSTODY
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-ink-900 md:text-[clamp(36px,4vw,56px)]">
                    Yours to <em className="italic text-brass-text">take.</em>
                  </h2>
                  <p className="text-[18px] leading-[30px] text-ink-700">
                    Client records belong to your chambers, never to software. Export your complete clients, cases, documents list and audit timeline in standard portable formats whenever you decide.
                  </p>
                  <p className="text-[13px] leading-[20px] text-ink-muted">
                    Every archive includes a SHA-256 verification digest so partners can confirm nothing changed in transit.
                  </p>
                </div>

                <div className="lg:col-span-6 lg:col-start-7">
                  <ChapterExportCard />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Chapter 04: A day in practice */}
        <section
          id="day-in-practice"
          className="border-b border-hairline bg-surface py-[72px] md:py-[128px]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-6">
                <div className="space-y-4 lg:col-span-6">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    04 · A DAY IN PRACTICE
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-ink-900 md:text-[clamp(36px,4vw,56px)]">
                    Four colleagues, one <em className="italic text-brass-text">practice.</em>
                  </h2>
                  <p className="text-[18px] leading-[30px] text-ink-700">
                    Follow how Amina, David, Grace and Samuel move from the 07:40 docket to closing chambers without losing a court date or client instruction.
                  </p>
                </div>

                <div className="lg:col-span-5 lg:col-start-8">
                  <EditorialNightPlate
                    slotLabel="17:45 EAT · Upper Hill & Milimani"
                    caption="Closing chambers — every file handed over cleanly for tomorrow's cause list."
                    variant="dusk"
                  />
                </div>
              </div>

              <DayInPracticeTimeline />
            </Reveal>
          </div>
        </section>

        {/* Before and after — pure typographic comparison */}
        <section className="border-b border-hairline bg-paper py-[72px] md:py-[128px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-12 max-w-2xl space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                  BEFORE AND AFTER
                </p>
                <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-ink-900 md:text-[clamp(36px,4vw,56px)]">
                  Less friction between court and <em className="italic text-brass-text">desk.</em>
                </h2>
              </div>

              <div className="border-t border-hairline-strong">
                <div className="hidden grid-cols-12 gap-6 border-b border-hairline py-4 font-mono text-xs uppercase tracking-[0.1em] text-ink-muted md:grid">
                  <span className="col-span-5">Today</span>
                  <span className="col-span-6 col-start-7 text-brass-text">With Lexis Pro</span>
                </div>

                <div className="divide-y divide-hairline">
                  {BEFORE_AFTER_ROWS.map(row => (
                    <div
                      key={row.today}
                      className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline md:gap-6"
                    >
                      <p className="text-[16px] leading-7 text-ink-muted line-through decoration-hairline-strong md:col-span-5">
                        {row.today}
                      </p>
                      <p className="font-serif text-xl font-medium leading-8 text-ink-900 md:col-span-6 md:col-start-7">
                        {row.after}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Questions (Accordion) */}
        <section id="questions" className="border-b border-hairline bg-paper py-[72px] md:py-[128px]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-6">
                <div className="space-y-4 lg:col-span-4">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-brass-text">
                    QUESTIONS
                  </p>
                  <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-ink-900 md:text-[clamp(36px,4vw,56px)]">
                    Plain answers, no <em className="italic text-brass-text">jargon.</em>
                  </h2>
                  <p className="text-[13px] leading-[20px] text-ink-muted">
                    If you have a specific practice question before joining the validation cohort, mention it in the form below.
                  </p>
                </div>

                <div className="lg:col-span-7 lg:col-start-6">
                  <Accordion type="single" collapsible className="border-t border-hairline-strong">
                    {FAQ_ITEMS.map(item => (
                      <AccordionItem
                        key={item.value}
                        value={item.value}
                        className="border-b border-hairline"
                      >
                        <AccordionTrigger className="min-h-[56px] py-5 text-left font-serif text-xl font-medium text-ink-900 hover:no-underline">
                          {item.q}
                        </AccordionTrigger>
                        <AccordionContent className="pb-6 text-[16px] leading-7 text-ink-700">
                          {item.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Closing Request on Night #0B1524 */}
        <section
          id="validation-request"
          className="relative bg-[#0B1524] py-[72px] text-[#F7F4EE] md:py-[128px]"
        >
          <PaperGrain />
          <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-6">
              <div className="space-y-5 lg:col-span-5">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#D2B27A]">
                  VALIDATION PROGRAMME
                </p>
                <h2 className="font-serif text-[32px] font-medium leading-[1.08] tracking-[-0.015em] text-[#F7F4EE] md:text-[clamp(36px,4vw,56px)]">
                  Tell us about your <em className="italic text-[#D2B27A]">chambers.</em>
                </h2>
                <p className="text-[18px] leading-[30px] text-[#F7F4EE]/85">
                  Leave three details to request a private workspace for your firm. Add context on team size or practice mix if you wish.
                </p>
              </div>

              <div className="lg:col-span-6 lg:col-start-7">
                <div className="rounded-card border border-[#B08D4C]/40 bg-surface p-6 text-ink-900 sm:p-8">
                  {receipt ? (
                    <div className="space-y-5" role="status" aria-live="polite">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-success/30 bg-success/10 text-success">
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="font-serif text-2xl font-medium text-ink-900">
                        Thank you. Here is what happens next
                      </h3>
                      <p className="text-sm leading-6 text-ink-700">
                        Request recorded for <strong className="font-medium text-ink-900">{receipt.firmName}</strong>{' '}
                        <span className="font-mono text-xs text-ink-muted">({receipt.id})</span>.
                      </p>
                      <ol className="space-y-3 border-t border-hairline pt-4 text-sm text-ink-700">
                        <li className="flex gap-3">
                          <span className="font-mono text-xs font-medium text-brass-text">01</span>
                          <span>We review your firm profile and reply within two business days (EAT).</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="font-mono text-xs font-medium text-brass-text">02</span>
                          <span>We prepare an isolated workspace tailored to your team size.</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="font-mono text-xs font-medium text-brass-text">03</span>
                          <span>Your advocates and clerk test daily dockets, files and export with direct support.</span>
                        </li>
                      </ol>
                      <Button
                        type="button"
                        variant="secondary"
                        className="min-h-[44px]"
                        onClick={() => {
                          setForm(INITIAL_FORM);
                          setTouched({});
                          setErrors({});
                          setSubmitError('');
                          setDetailsOpen(false);
                          setReceipt(null);
                        }}
                      >
                        Submit another request
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                            onClick={() => void submitForm()}
                            disabled={submitMutation.isPending}
                            className="min-h-[44px] shrink-0 border-error/40 text-error hover:bg-error/10"
                          >
                            Try again
                          </Button>
                        </div>
                      )}

                      <fieldset disabled={submitMutation.isPending} className="space-y-5">
                        <div className="space-y-1.5">
                          <Label htmlFor="brief-firm-name">Firm name</Label>
                          <Input
                            ref={firmRef}
                            id="brief-firm-name"
                            name="firmName"
                            placeholder="e.g. Waweru & Otieno Advocates"
                            value={form.firmName}
                            onChange={e => handleFieldChange('firmName', e.target.value)}
                            onBlur={() => handleFieldBlur('firmName')}
                            aria-invalid={!!errors.firmName}
                            className="min-h-[44px]"
                          />
                          {errors.firmName && (
                            <p className="flex items-center gap-1.5 text-xs text-error">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {errors.firmName}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="brief-contact-name">Your name</Label>
                          <Input
                            ref={contactRef}
                            id="brief-contact-name"
                            name="contactName"
                            placeholder="e.g. Amina Waweru"
                            value={form.contactName}
                            onChange={e => handleFieldChange('contactName', e.target.value)}
                            onBlur={() => handleFieldBlur('contactName')}
                            aria-invalid={!!errors.contactName}
                            className="min-h-[44px]"
                          />
                          {errors.contactName && (
                            <p className="flex items-center gap-1.5 text-xs text-error">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {errors.contactName}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="brief-email">Email</Label>
                          <Input
                            ref={emailRef}
                            id="brief-email"
                            name="email"
                            type="email"
                            placeholder="name@chambers.co.ke"
                            value={form.email}
                            onChange={e => handleFieldChange('email', e.target.value)}
                            onBlur={() => handleFieldBlur('email')}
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

                        {/* Progressive disclosure for role, phone, firm size and note */}
                        <div className="border-t border-hairline pt-2">
                          <button
                            type="button"
                            aria-expanded={detailsOpen}
                            aria-controls="brief-more-detail"
                            onClick={() => setDetailsOpen(o => !o)}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-sm text-sm font-medium text-ink-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            <span>Add more detail</span>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-150 ${detailsOpen ? 'rotate-180' : ''}`}
                              aria-hidden="true"
                            />
                          </button>

                          {detailsOpen && (
                            <div id="brief-more-detail" className="mt-4 space-y-4">
                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                  <Label htmlFor="brief-role">Role</Label>
                                  <Select
                                    value={form.role}
                                    onValueChange={val => handleFieldChange('role', val as PartnerRole)}
                                  >
                                    <SelectTrigger id="brief-role" className="min-h-[44px]">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {PARTNER_ROLE_OPTIONS.map(opt => (
                                        <SelectItem key={opt} value={opt}>
                                          {opt}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div className="space-y-1.5">
                                  <Label htmlFor="brief-phone">Phone (optional)</Label>
                                  <Input
                                    ref={phoneRef}
                                    id="brief-phone"
                                    name="phone"
                                    type="tel"
                                    placeholder="+254 700 000 001"
                                    value={form.phone}
                                    onChange={e => handleFieldChange('phone', e.target.value)}
                                    onBlur={() => handleFieldBlur('phone')}
                                    aria-invalid={!!errors.phone}
                                    className="min-h-[44px]"
                                  />
                                  {errors.phone && (
                                    <p className="flex items-center gap-1.5 text-xs text-error">
                                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      {errors.phone}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <span className="block text-sm font-medium text-ink-900">
                                  Firm size
                                </span>
                                <div
                                  role="radiogroup"
                                  aria-label="Firm size"
                                  className="grid grid-cols-4 gap-2"
                                >
                                  {PARTNER_FIRM_SIZE_OPTIONS.map(opt => {
                                    const selected = form.firmSize === opt;
                                    return (
                                      <button
                                        key={opt}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        onClick={() => handleFieldChange('firmSize', opt)}
                                        className={`min-h-[44px] rounded-md border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                          selected
                                            ? 'border-ink-900 bg-ink-900 text-paper'
                                            : 'border-hairline-strong bg-paper text-ink-700 hover:bg-row-hover'
                                        }`}
                                      >
                                        {FIRM_SIZE_LABELS[opt]}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <Label htmlFor="brief-note">Short note</Label>
                                <Textarea
                                  ref={noteRef}
                                  id="brief-note"
                                  name="note"
                                  rows={3}
                                  placeholder="Courts you appear in most, or what you would like to test first."
                                  value={form.note}
                                  onChange={e => handleFieldChange('note', e.target.value)}
                                  onBlur={() => handleFieldBlur('note')}
                                  aria-invalid={!!errors.note}
                                />
                                {errors.note && (
                                  <p className="flex items-center gap-1.5 text-xs text-error">
                                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    {errors.note}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        <Button
                          type="submit"
                          disabled={submitMutation.isPending}
                          className="min-h-[44px] w-full gap-2 sm:w-auto"
                        >
                          {submitMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              <span>Sending request…</span>
                            </>
                          ) : (
                            <span>Request validation access</span>
                          )}
                        </Button>
                      </fieldset>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with large Newsreader wordmark & 3px tricolour hairline */}
      <footer className="bg-paper text-ink-900">
        <TricolourHairline />
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-10 border-b border-hairline pb-10 md:flex-row md:items-end">
            <div className="space-y-3">
              <Seal size={24} />
              <p className="font-serif text-3xl font-medium tracking-tight text-ink-900 sm:text-4xl">
                Lexis Pro Kenya
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                  Product
                </p>
                <ul className="space-y-2 text-ink-700">
                  <li>
                    <a href="#chapter-diary" className="hover:text-ink-900 hover:underline">
                      The diary
                    </a>
                  </li>
                  <li>
                    <a href="#chapter-privilege" className="hover:text-ink-900 hover:underline">
                      Privilege
                    </a>
                  </li>
                  <li>
                    <a href="#chapter-custody" className="hover:text-ink-900 hover:underline">
                      Custody
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                  Chambers
                </p>
                <ul className="space-y-2 text-ink-700">
                  <li>
                    <a href="#day-in-practice" className="hover:text-ink-900 hover:underline">
                      A day in practice
                    </a>
                  </li>
                  <li>
                    <Link to="/sign-in" className="hover:text-ink-900 hover:underline">
                      Sign in
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                  Questions
                </p>
                <ul className="space-y-2 text-ink-700">
                  <li>
                    <a href="#questions" className="hover:text-ink-900 hover:underline">
                      Plain answers
                    </a>
                  </li>
                  <li>
                    <a href="#validation-request" className="hover:text-ink-900 hover:underline">
                      Validation cohort
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 text-xs text-ink-muted">
            <span>Demo build · synthetic data.</span>
            <span className="font-mono">East Africa Time (EAT)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
