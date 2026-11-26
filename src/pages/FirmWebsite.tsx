import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  Gavel,
  Landmark,
  Lock,
  Mail,
  MapPin,
  Phone,
  Scale,
  Users,
} from 'lucide-react';
import { useFirmPublicInfo, usePracticeMutations } from '@/api/hooks';
import { CASE_TYPES, KENYAN_COUNTIES, type CaseType } from '@/types';
import { BackButton } from '@/components/BackButton';
import { Seal } from '@/components/Seal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const PRACTICE_AREAS: Array<{
  title: string;
  caseType: CaseType;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
}> = [
  {
    title: 'Land & Conveyancing',
    caseType: 'Land Dispute',
    icon: Landmark,
    summary: 'Title verification, transfers, leases, charges, and Environment & Land Court litigation.',
  },
  {
    title: 'Commercial Litigation',
    caseType: 'Commercial Dispute',
    icon: Scale,
    summary: 'Supply contract claims, shareholder disputes, debt recovery, and Milimani Commercial appearances.',
  },
  {
    title: 'Employment & Labour',
    caseType: 'Employment / Labour',
    icon: Users,
    summary: 'Employment contracts, disciplinary advisory, redundancy compliance, and ELRC representation.',
  },
  {
    title: 'Family & Succession',
    caseType: 'Succession / Probate',
    icon: FileText,
    summary: 'Probate and letters of administration, estate distribution, trusts, and children matters.',
  },
  {
    title: 'Criminal Defence',
    caseType: 'Criminal Defense',
    icon: Gavel,
    summary: 'Bail and bond applications, plea advocacy, Magistrate and High Court defence representation.',
  },
  {
    title: 'Public & Constitutional Law',
    caseType: 'Constitutional Petition',
    icon: Building2,
    summary: 'Judicial review, county administrative challenges, and constitutional petitions.',
  },
];

const CHAMBERS_TEAM = [
  {
    name: 'Amina Waweru',
    role: 'Managing Partner',
    reference: 'REF-2019-4821',
    focus: 'Commercial Litigation & Conveyancing',
  },
  {
    name: 'David Otieno',
    role: 'Senior Advocate',
    reference: 'REF-2015-3102',
    focus: 'Environment & Land Court, Employment & Labour',
  },
  {
    name: 'Grace Muthoni',
    role: 'Practice Clerk',
    reference: 'CHAMBERS-NBO',
    focus: 'Court Registry Filings & Client Intake',
  },
];

export const FirmWebsite: React.FC = () => {
  const firmQ = useFirmPublicInfo();
  const { createLead } = usePracticeMutations();

  const firm = firmQ.data ?? {
    name: 'Chambers of Demo & Associates',
    address: 'Demo Plaza, Demo Road, Nairobi',
    phone: '+254 700 000 001',
    email: 'counsel@example.test',
  };

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    county: 'Nairobi',
    practiceArea: CASE_TYPES[0] as CaseType,
    matterSummary: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState<{ name: string; area: string } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  const validateField = (key: string, value: string): string => {
    if (key === 'fullName' && !value.trim()) return 'Full name is required.';
    if (key === 'email') {
      if (!value.trim()) return 'Email address is required.';
      if (!/\S+@\S+\.\S+/.test(value.trim())) return 'Enter a valid email address.';
    }
    if (key === 'phone') {
      if (!value.trim()) return 'Phone number is required.';
      if (!/^(\+254|0)\s*[17]\d[\d\s-]{6,10}$/.test(value.trim())) {
        return 'Enter a valid Kenyan phone number (e.g. +254 700 000 001).';
      }
    }
    if (key === 'matterSummary' && !value.trim()) {
      return 'Briefly describe your matter so chambers can prepare.';
    }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    (['fullName', 'email', 'phone', 'matterSummary'] as const).forEach(k => {
      const msg = validateField(k, form[k]);
      if (msg) nextErrors[k] = msg;
    });
    setErrors(nextErrors);
    setTouched({ fullName: true, email: true, phone: true, matterSummary: true });

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.fullName) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.matterSummary) summaryRef.current?.focus();
      return;
    }

    await createLead.mutateAsync({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      county: form.county,
      practiceArea: form.practiceArea,
      matterSummary: form.matterSummary.trim(),
      source: 'BOOKING_FORM',
    });

    setSubmitted({ name: form.fullName.trim(), area: form.practiceArea });
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-paper text-ink-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-brass/30 bg-ink-900 text-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
            <BackButton
              fallback="/"
              label="Back"
              className="shrink-0 whitespace-nowrap text-paper/80 hover:text-paper"
            />
            <span className="h-4 w-px shrink-0 bg-paper/20" aria-hidden="true" />
            <a href="#top" className="flex min-w-0 items-center gap-2">
              <Seal size={20} className="shrink-0" />
              <span className="truncate font-serif text-sm font-medium tracking-tight text-paper sm:text-base">
                {firm.name}
              </span>
            </a>
          </div>

          <nav aria-label="Firm website navigation" className="hidden items-center gap-6 text-sm text-paper/80 md:flex">
            <a href="#practice-areas" className="transition-colors hover:text-paper">
              Practice areas
            </a>
            <a href="#chambers-team" className="transition-colors hover:text-paper">
              Counsel
            </a>
            <a href="#consultation" className="transition-colors hover:text-paper">
              Consultation
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/sign-in"
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md border border-brass/50 px-2.5 text-xs font-medium text-paper transition-colors hover:bg-paper/10 sm:min-h-[40px] sm:px-3.5 sm:text-sm"
            >
              <Lock className="h-3.5 w-3.5 shrink-0 text-brass" aria-hidden="true" />
              <span>Staff portal</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="border-b border-brass/40 bg-ink-900 pb-16 pt-14 text-paper sm:pb-20 sm:pt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <span className="h-px w-10 bg-brass" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-brass">
                    Nairobi · Mombasa · Nakuru · Kisumu
                  </span>
                </div>

                <h1 className="font-serif text-[36px] font-medium leading-[42px] tracking-tight text-paper sm:text-[48px] sm:leading-[54px]">
                  Clear counsel across Kenya&apos;s courts and registries.
                </h1>

                <p className="max-w-2xl text-base leading-7 text-paper/80 sm:text-[17px]">
                  {firm.name} advises individuals, family estates, and commercial enterprises on litigation, land transactions, employment claims, and succession matters from our Nairobi chambers.
                </p>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href="#consultation"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-paper px-5 text-sm font-medium text-ink-900 transition-colors hover:bg-surface"
                  >
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>Book a consultation</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#practice-areas"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-brass/60 px-5 text-sm font-medium text-paper transition-colors hover:bg-paper/10"
                  >
                    <span>Explore practice areas</span>
                  </a>
                </div>
              </div>

              <Card className="border-brass/40 bg-surface/5 text-paper">
                <CardContent className="space-y-4 p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass">
                    Chambers desk
                  </p>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                      <span>{firm.address}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                      <span className="font-mono">{firm.phone}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                      <span>{firm.email}</span>
                    </div>
                  </div>
                  <p className="border-t border-paper/15 pt-3 text-xs text-paper/75">
                    Consultation hours: Monday to Friday, 08:00 – 17:00 EAT.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Practice Areas */}
        <section id="practice-areas" className="border-b border-hairline bg-paper py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="mb-10 max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass-text">
                Practice areas
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[34px] text-ink-900">
                Focused representation across civil, land, and commercial registries.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {PRACTICE_AREAS.map(area => {
                const Icon = area.icon;
                return (
                  <Card key={area.title} className="border-hairline bg-surface">
                    <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
                      <div className="space-y-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-paper text-brass-text">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <h3 className="font-serif text-[20px] font-medium text-ink-900">
                          {area.title}
                        </h3>
                        <p className="text-sm leading-6 text-ink-700">{area.summary}</p>
                      </div>
                      <a
                        href="#consultation"
                        onClick={() => setForm(f => ({ ...f, practiceArea: area.caseType }))}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-900 underline-offset-2 hover:underline"
                      >
                        <span>Enquire about {area.title}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Chambers Counsel */}
        <section id="chambers-team" className="border-b border-hairline bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="mb-10 max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass-text">
                Our chambers
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[34px] text-ink-900">
                Dedicated advocates and registry support.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {CHAMBERS_TEAM.map(member => (
                <Card key={member.name} className="border-hairline bg-paper">
                  <CardContent className="space-y-2 p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-brass-text">
                        {member.role}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">{member.reference}</span>
                    </div>
                    <h3 className="font-serif text-[20px] font-medium text-ink-900">
                      {member.name}
                    </h3>
                    <p className="text-sm text-ink-700">{member.focus}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Consultation Booking Form (creates live Lead in /app/leads) */}
        <section id="consultation" className="bg-paper py-16 sm:py-20">
          <div className="mx-auto max-w-2xl px-4 sm:px-8">
            <div className="mb-8 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brass-text">
                Client intake
              </p>
              <h2 className="font-serif text-[28px] font-medium leading-[34px] text-ink-900">
                Book a chambers consultation
              </h2>
              <p className="text-sm leading-6 text-ink-700">
                Submit a brief summary of your matter. Enquiries route straight to our chambers intake register for review.
              </p>
            </div>

            <Card className="border-hairline bg-surface">
              <CardContent className="p-6 sm:p-8">
                {submitted ? (
                  <div className="space-y-4 py-4" role="status" aria-live="polite">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md border border-success/30 bg-success/10 text-success">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-[22px] font-medium text-ink-900">
                      Consultation enquiry received
                    </h3>
                    <p className="text-sm leading-6 text-ink-700">
                      Thank you, <strong className="font-medium text-ink-900">{submitted.name}</strong>. Your <strong className="font-medium text-ink-900">{submitted.area}</strong> enquiry has been logged with {firm.name}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setForm({
                            fullName: '',
                            email: '',
                            phone: '',
                            county: 'Nairobi',
                            practiceArea: CASE_TYPES[0],
                            matterSummary: '',
                          });
                          setErrors({});
                          setTouched({});
                          setSubmitted(null);
                        }}
                      >
                        Send another enquiry
                      </Button>
                      <Button asChild>
                        <Link to="/sign-in">View in Staff Portal</Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div className="space-y-1.5">
                      <Label htmlFor="firm-lead-name">Full name</Label>
                      <Input
                        ref={nameRef}
                        id="firm-lead-name"
                        value={form.fullName}
                        onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                        onBlur={() => handleBlur('fullName')}
                        aria-invalid={!!errors.fullName}
                        className="min-h-[44px]"
                      />
                      {touched.fullName && errors.fullName && (
                        <p className="flex items-center gap-1.5 text-xs text-error">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="firm-lead-email">Email address</Label>
                        <Input
                          ref={emailRef}
                          id="firm-lead-email"
                          type="email"
                          value={form.email}
                          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                          onBlur={() => handleBlur('email')}
                          aria-invalid={!!errors.email}
                          className="min-h-[44px]"
                        />
                        {touched.email && errors.email && (
                          <p className="flex items-center gap-1.5 text-xs text-error">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="firm-lead-phone">Phone (+254)</Label>
                        <Input
                          ref={phoneRef}
                          id="firm-lead-phone"
                          type="tel"
                          value={form.phone}
                          onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                          onBlur={() => handleBlur('phone')}
                          aria-invalid={!!errors.phone}
                          className="min-h-[44px]"
                        />
                        {touched.phone && errors.phone ? (
                          <p className="flex items-center gap-1.5 text-xs text-error">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {errors.phone}
                          </p>
                        ) : (
                          <p className="text-xs text-ink-muted">e.g. +254 700 000 001</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="firm-lead-county">County</Label>
                        <select
                          id="firm-lead-county"
                          value={form.county}
                          onChange={e => setForm(f => ({ ...f, county: e.target.value }))}
                          className="flex min-h-[44px] w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                        >
                          {KENYAN_COUNTIES.map(c => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="firm-lead-area">Practice area</Label>
                        <select
                          id="firm-lead-area"
                          value={form.practiceArea}
                          onChange={e => setForm(f => ({ ...f, practiceArea: e.target.value as CaseType }))}
                          className="flex min-h-[44px] w-full rounded-md border border-hairline-strong bg-surface px-3 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                        >
                          {CASE_TYPES.map(t => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="firm-lead-summary">Matter summary</Label>
                      <Textarea
                        ref={summaryRef}
                        id="firm-lead-summary"
                        rows={4}
                        value={form.matterSummary}
                        onChange={e => setForm(f => ({ ...f, matterSummary: e.target.value }))}
                        onBlur={() => handleBlur('matterSummary')}
                        aria-invalid={!!errors.matterSummary}
                      />
                      {touched.matterSummary && errors.matterSummary && (
                        <p className="flex items-center gap-1.5 text-xs text-error">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          {errors.matterSummary}
                        </p>
                      )}
                    </div>

                    <Button type="submit" disabled={createLead.isPending} className="min-h-[44px] w-full sm:w-auto">
                      {createLead.isPending ? 'Submitting enquiry…' : 'Submit consultation enquiry'}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-hairline bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:px-8">
          <div className="flex items-center gap-2 text-ink-900">
            <Seal size={20} />
            <span className="font-serif text-sm font-medium">{firm.name}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" className="hover:text-ink-900 hover:underline">
              Lexis Pro Kenya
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

export default FirmWebsite;
