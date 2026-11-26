import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Calendar, CheckCircle2, Download, Lock, ShieldCheck } from 'lucide-react';
import { useSubmitPartnerRequest } from '@/api/hooks';
import {
  PARTNER_FIRM_SIZE_OPTIONS,
  PARTNER_ROLE_OPTIONS,
  validatePartnerRequest,
  validatePartnerRequestField,
  type PartnerFirmSize,
  type PartnerRequestErrors,
  type PartnerRequestField,
  type PartnerRequestFields,
  type PartnerRole,
} from '@/lib/partnerRequest';
import OverviewModule from '@/components/dashboard/modules/OverviewModule';
import { Seal } from '@/components/Seal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const PROMISES = [
  {
    icon: Calendar,
    title: 'Nothing missed',
    description:
      'Hearings, mentions, filing deadlines and overdue follow-ups sit together in one daily docket ordered by urgency.',
  },
  {
    icon: ShieldCheck,
    title: 'Privileged by design',
    description:
      'Every firm works inside its own isolated workspace with two-factor sign-in, role controls and an audit record.',
  },
  {
    icon: Download,
    title: 'Yours to take',
    description:
      'Export your firm’s clients, cases, documents and logs in portable formats whenever you decide to move or archive.',
  },
];

const CHAMBERS_DAY = [
  {
    time: '07:40 EAT',
    title: 'Morning docket',
    detail:
      'Amina opens Today before leaving for Milimani. Two High Court mentions and a filing deadline sit at the top of the page.',
  },
  {
    time: '10:15 EAT',
    title: 'Court corridor update',
    detail:
      'David records the next hearing date from his phone and assigns Grace a task to serve the supplementary affidavit before Friday.',
  },
  {
    time: '14:30 EAT',
    title: 'Client intake & authority',
    detail:
      'Samuel converts a qualified enquiry into a client file for Demo Supplies Ltd and logs instruction authority on the brief.',
  },
  {
    time: '17:45 EAT',
    title: 'Clean handover & export',
    detail:
      'Before closing chambers, Amina reviews the day’s audit entries and verifies a portable firm archive.',
  },
];

const INITIAL_FORM: PartnerRequestFields = {
  firmName: '',
  contactName: '',
  role: 'Partner',
  email: '',
  phone: '',
  firmSize: '2 to 5',
  note: '',
};

const TodayScreenPreview: React.FC = () => {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    inner.setAttribute('inert', '');

    const syncScale = () => {
      const availableWidth = outer.clientWidth;
      if (!availableWidth) return;
      const desktopWidth = 1024;
      const scale = availableWidth / desktopWidth;
      const naturalHeight = inner.scrollHeight;
      inner.style.transform = `scale(${scale})`;
      inner.style.transformOrigin = 'top left';
      outer.style.height = `${Math.ceil(naturalHeight * scale)}px`;
    };

    syncScale();
    const ro = new ResizeObserver(syncScale);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="overflow-hidden rounded-card border border-brass/50 bg-paper text-ink-900">
      <div className="flex items-center justify-between gap-3 border-b border-hairline bg-surface px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-ink-700">
          <span className="truncate font-serif text-sm text-ink-900">Chambers of Demo &amp; Associates</span>
          <span className="shrink-0 text-hairline-strong">·</span>
          <span className="shrink-0">Today</span>
        </div>
        <Seal size={20} />
      </div>

      <div ref={outerRef} className="relative w-full overflow-hidden bg-paper">
        <div
          ref={innerRef}
          aria-hidden="true"
          className="pointer-events-none w-[1024px] select-none p-8"
        >
          <OverviewModule />
        </div>
      </div>
    </div>
  );
};

export const Landing: React.FC = () => {
  const submitMutation = useSubmitPartnerRequest();
  const [form, setForm] = useState<PartnerRequestFields>(INITIAL_FORM);
  const [touched, setTouched] = useState<Partial<Record<PartnerRequestField, boolean>>>({});
  const [errors, setErrors] = useState<PartnerRequestErrors>({});
  const [receipt, setReceipt] = useState<{ id: string; firmName: string } | null>(null);
  const [submitError, setSubmitError] = useState('');

  const firmRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const roleRef = useRef<HTMLSelectElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const sizeRef = useRef<HTMLSelectElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const handleFieldChange = (field: PartnerRequestField, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const nextErr = validatePartnerRequestField(field, value);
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
    const nextErr = validatePartnerRequestField(field, form[field]);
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
    else if (nextErrors.role) roleRef.current?.focus();
    else if (nextErrors.email) emailRef.current?.focus();
    else if (nextErrors.phone) phoneRef.current?.focus();
    else if (nextErrors.firmSize) sizeRef.current?.focus();
    else if (nextErrors.note) noteRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const allTouched: Record<PartnerRequestField, boolean> = {
      firmName: true,
      contactName: true,
      role: true,
      email: true,
      phone: true,
      firmSize: true,
      note: true,
    };
    setTouched(allTouched);

    const nextErrors = validatePartnerRequest(form);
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
        phone: form.phone.trim(),
        firmSize: form.firmSize,
        note: form.note.trim() || undefined,
      });
      setReceipt({ id: res.id, firmName: res.firmName });
    } catch (err) {
      setSubmitError((err as Error).message || 'We could not send your request right now. Please try again.');
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-paper text-ink-900">
      {/* Slim fixed top bar */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-brass/30 bg-ink-900 text-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
          <a href="#top" className="flex min-h-[44px] items-center gap-2.5">
            <Seal size={20} />
            <span className="font-serif text-base font-medium tracking-tight text-paper">
              Lexis Pro Kenya
            </span>
          </a>

          <div className="flex items-center gap-3">
            <Link
              to="/chambers"
              className="inline-flex min-h-[44px] items-center rounded-md px-2.5 text-sm font-medium text-paper/85 transition-colors duration-150 hover:bg-paper/10 hover:text-paper sm:hidden"
            >
              <span>Chambers site</span>
            </Link>
            <Link
              to="/sign-in"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-brass/50 px-3.5 text-sm font-medium text-paper transition-colors duration-150 hover:bg-paper/10 sm:hidden"
            >
              <Lock className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
              <span>Staff sign in</span>
            </Link>

            <div className="hidden items-center gap-3 sm:flex">
              <Link
                to="/chambers"
                className="inline-flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-paper/85 transition-colors duration-150 hover:bg-paper/10 hover:text-paper"
              >
                <span>Chambers website</span>
              </Link>
              <Link
                to="/sign-in"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 text-sm font-medium text-paper/90 transition-colors duration-150 hover:bg-paper/10 hover:text-paper"
              >
                <Lock className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
                <span>Staff sign in</span>
              </Link>
              <a
                href="#validation-form"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-paper px-4 text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-surface"
              >
                <span>Join the validation programme</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Section 1: Hero on flat dark navy with brass rules */}
        <section className="border-b border-brass/40 bg-ink-900 pb-16 pt-28 text-paper sm:pb-20 sm:pt-32">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="max-w-3xl space-y-6">
              <div className="flex items-center gap-3">
                <span className="h-px w-10 bg-brass" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-brass">
                  For Kenyan law practices of two to five people
                </span>
              </div>

              <h1 className="font-serif text-[36px] font-medium leading-[42px] tracking-tight text-paper sm:text-[48px] sm:leading-[54px]">
                Your clients&apos; files stay yours.
              </h1>

              <p className="max-w-2xl text-base leading-7 text-paper/80 sm:text-[18px] sm:leading-7">
                A practice workspace for Kenyan law firms: cases, hearings, documents and clients in one place, with every firm&apos;s data kept strictly separate.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href="#validation-form"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-paper px-5 text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-surface"
                >
                  <span>Join the validation programme</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  to="/sign-in"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-brass/60 px-5 text-sm font-medium text-paper transition-colors duration-150 hover:bg-paper/10"
                >
                  <Lock className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
                  <span>Staff sign in</span>
                </Link>
              </div>
            </div>

            {/* Real Today screen preview at desktop width inside hairline frame */}
            <div className="mt-12 sm:mt-14">
              <TodayScreenPreview />
            </div>
          </div>
        </section>

        {/* Section 2: Three promises */}
        <section className="border-b border-hairline bg-paper py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="mb-10 max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass-text">
                Built for chambers
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[34px] text-ink-900">
                Calm certainty before court, and control over every record.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {PROMISES.map(item => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="border-hairline bg-surface">
                    <CardContent className="space-y-3 p-6">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-ink-900">
                        <Icon className="h-4 w-4 text-brass-text" aria-hidden="true" />
                      </div>
                      <h3 className="font-serif text-[21px] font-medium leading-[28px] text-ink-900">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-6 text-ink-700">{item.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Day in the life of a 4-person firm */}
        <section className="border-b border-hairline bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="mb-10 max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass-text">
                A day in practice
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[34px] text-ink-900">
                From the 07:40 docket to evening archive.
              </h2>
              <p className="text-sm leading-6 text-ink-700">
                How a four-person chambers team — Amina, David, Grace and Samuel — runs its matters without losing a court date or scattering client briefs.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-px overflow-hidden rounded-card border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-4">
              {CHAMBERS_DAY.map(step => (
                <div key={step.time} className="flex flex-col gap-2 bg-paper p-6">
                  <span className="font-mono text-xs font-medium text-brass-text">
                    {step.time}
                  </span>
                  <h3 className="font-serif text-[19px] font-medium leading-[26px] text-ink-900">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-6 text-ink-700">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Validation programme request form */}
        <section id="validation-form" className="bg-paper py-16 sm:py-20">
          <div className="mx-auto max-w-2xl px-4 sm:px-8">
            <div className="mb-8 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass-text">
                Validation programme
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[34px] text-ink-900">
                Request access for your firm
              </h2>
              <p className="text-sm leading-6 text-ink-700">
                We are testing this workspace alongside practising Kenyan advocates and practice managers. Leave your details to try a private chambers environment.
              </p>
            </div>

            <Card className="border-hairline bg-surface">
              <CardContent className="p-6 sm:p-8">
                {receipt ? (
                  <div className="space-y-4 py-4" role="status" aria-live="polite">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md border border-success/30 bg-success/10 text-success">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-[22px] font-medium text-ink-900">
                      Thank you. We will be in touch.
                    </h3>
                    <p className="text-sm leading-6 text-ink-700">
                      We recorded the validation request for <strong className="font-medium text-ink-900">{receipt.firmName}</strong> (reference <span className="font-mono text-xs">{receipt.id}</span>).
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-[44px]"
                      onClick={() => {
                        setForm(INITIAL_FORM);
                        setTouched({});
                        setErrors({});
                        setSubmitError('');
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
                        className="flex items-start gap-2.5 rounded-md border border-error/30 bg-error/10 p-3.5 text-sm text-error"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="val-firm-name">Firm name</Label>
                      <Input
                        ref={firmRef}
                        id="val-firm-name"
                        name="firmName"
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
                      <Label htmlFor="val-contact-name">Your name</Label>
                      <Input
                        ref={contactRef}
                        id="val-contact-name"
                        name="contactName"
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
                      <Label htmlFor="val-role">Role</Label>
                      <select
                        ref={roleRef}
                        id="val-role"
                        name="role"
                        value={form.role}
                        onChange={e => handleFieldChange('role', e.target.value as PartnerRole)}
                        onBlur={() => handleFieldBlur('role')}
                        aria-invalid={!!errors.role}
                        className="flex min-h-[44px] w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                      >
                        {PARTNER_ROLE_OPTIONS.map(option => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {errors.role && (
                        <p className="flex items-center gap-1.5 text-xs text-error">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {errors.role}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="val-email">Email</Label>
                      <Input
                        ref={emailRef}
                        id="val-email"
                        name="email"
                        type="email"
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

                    <div className="space-y-1.5">
                      <Label htmlFor="val-phone">Phone</Label>
                      <Input
                        ref={phoneRef}
                        id="val-phone"
                        name="phone"
                        type="tel"
                        value={form.phone}
                        onChange={e => handleFieldChange('phone', e.target.value)}
                        onBlur={() => handleFieldBlur('phone')}
                        aria-invalid={!!errors.phone}
                        className="min-h-[44px]"
                      />
                      {errors.phone ? (
                        <p className="flex items-center gap-1.5 text-xs text-error">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {errors.phone}
                        </p>
                      ) : (
                        <p className="text-xs text-ink-muted">Kenyan format, e.g. +254 700 000 001.</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="val-firm-size">Firm size</Label>
                      <select
                        ref={sizeRef}
                        id="val-firm-size"
                        name="firmSize"
                        value={form.firmSize}
                        onChange={e => handleFieldChange('firmSize', e.target.value as PartnerFirmSize)}
                        onBlur={() => handleFieldBlur('firmSize')}
                        aria-invalid={!!errors.firmSize}
                        className="flex min-h-[44px] w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                      >
                        {PARTNER_FIRM_SIZE_OPTIONS.map(option => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {errors.firmSize && (
                        <p className="flex items-center gap-1.5 text-xs text-error">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {errors.firmSize}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="val-note">Short note (optional)</Label>
                      <Textarea
                        ref={noteRef}
                        id="val-note"
                        name="note"
                        rows={3}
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

                    <Button
                      type="submit"
                      disabled={submitMutation.isPending}
                      className="min-h-[44px] w-full sm:w-auto"
                    >
                      {submitMutation.isPending ? 'Sending request…' : 'Request validation access'}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      {/* Section 5: Footer with 3px tricolour hairline */}
      <footer className="bg-paper">
        <div className="w-full" aria-hidden="true">
          <div className="h-px w-full bg-[#000000]" />
          <div className="h-px w-full bg-[#BB0000]" />
          <div className="h-px w-full bg-[#006600]" />
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:px-8">
          <div className="flex items-center gap-2 text-ink-900">
            <Seal size={20} />
            <span className="font-serif text-sm font-medium">Lexis Pro Kenya</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/chambers" className="hover:text-ink-900 hover:underline">
              Chambers demo website
            </Link>
            <Link to="/sign-in" className="hover:text-ink-900 hover:underline">
              Staff sign in
            </Link>
            <span>Demo build · synthetic data</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
