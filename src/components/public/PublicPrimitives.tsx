import React, { useEffect, useRef, useState } from 'react';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export const Reveal: React.FC<RevealProps> = ({ children, className = '', delayMs = 0 }) => {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const checkInOrAboveViewport = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        setVisible(true);
        observer.disconnect();
        return true;
      }
      return false;
    };

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.15 },
    );

    if (!checkInOrAboveViewport()) {
      observer.observe(el);
    }

    const onHash = () => {
      window.setTimeout(checkInOrAboveViewport, 60);
    };
    window.addEventListener('hashchange', onHash);

    return () => {
      window.removeEventListener('hashchange', onHash);
      observer.disconnect();
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={className}
      style={
        reduced
          ? undefined
          : {
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(8px)',
              transitionProperty: 'opacity, transform',
              transitionDuration: '400ms',
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: `${delayMs}ms`,
            }
      }
    >
      {children}
    </div>
  );
};

const PAPER_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

export const PaperGrain: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 opacity-[0.03] ${className}`}
    style={{ backgroundImage: PAPER_GRAIN_URI, backgroundRepeat: 'repeat' }}
  />
);

export const TricolourHairline: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full ${className}`} aria-hidden="true">
    <div className="h-px w-full bg-[#000000]" />
    <div className="h-px w-full bg-[#BB0000]" />
    <div className="h-px w-full bg-[#006600]" />
  </div>
);

export const ArchMonogram: React.FC<{
  initials?: string;
  size?: 'sm' | 'lg';
  tone?: 'paper' | 'night';
  className?: string;
}> = ({ initials = 'D&A', size = 'sm', tone = 'paper', className = '' }) => {
  const stroke = tone === 'night' ? '#D2B27A' : '#B08D4C';
  const text = tone === 'night' ? '#F7F4EE' : '#0F1B2D';
  const bg = tone === 'night' ? '#0F1B2D' : '#EFE6D2';
  const dims = size === 'sm' ? 'h-9 w-8 text-[11px]' : 'h-20 w-16 text-lg';

  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center rounded-t-[999px] rounded-b-[4px] border ${dims} ${className}`}
      style={{ borderColor: stroke, backgroundColor: bg }}
    >
      <span
        className="font-serif font-medium tracking-tight"
        style={{ color: text }}
      >
        {initials}
      </span>
    </div>
  );
};

export const RibbonedBriefSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 260 320"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Outer dossier folios */}
    <rect x="44" y="42" width="172" height="236" rx="3" stroke="#B08D4C" strokeWidth="1.25" />
    <rect x="52" y="34" width="172" height="236" rx="3" fill="#EFE6D2" stroke="#B08D4C" strokeWidth="1.25" />
    <rect x="60" y="26" width="172" height="236" rx="3" fill="#F7F4EE" stroke="#B08D4C" strokeWidth="1.25" />

    {/* Typed brief header lines */}
    <line x1="84" y1="62" x2="152" y2="62" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="84" y1="74" x2="206" y2="74" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.65" />
    <line x1="84" y1="88" x2="188" y2="88" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.65" />

    {/* Pink-tape / red-tape style legal ribbon drawn cleanly in brass */}
    <line x1="60" y1="138" x2="232" y2="138" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="60" y1="146" x2="232" y2="146" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="146" y1="26" x2="146" y2="262" stroke="#B08D4C" strokeWidth="1.25" />

    {/* Ribbon tie knot and wax seal at intersection */}
    <circle cx="146" cy="142" r="21" fill="#EFE6D2" stroke="#B08D4C" strokeWidth="1.25" />
    <circle cx="146" cy="142" r="15.5" stroke="#B08D4C" strokeWidth="1.25" strokeDasharray="2 2" />
    <path d="M146 131V153M138 137H154M138 137L135 145C135 146.8 136.6 147.8 138 147.8C139.4 147.8 141 146.8 141 145L138 137ZM154 137L151 145C151 146.8 152.6 147.8 154 147.8C155.4 147.8 157 146.8 157 145L154 137ZM141 153H151" stroke="#7A5B22" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />

    {/* Ribbon tails */}
    <path d="M132 158L116 184L126 182L136 162" stroke="#B08D4C" strokeWidth="1.25" strokeLinejoin="round" />
    <path d="M160 158L176 184L166 182L156 162" stroke="#B08D4C" strokeWidth="1.25" strokeLinejoin="round" />

    {/* Lower brief docket rules */}
    <line x1="84" y1="208" x2="206" y2="208" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.65" />
    <line x1="84" y1="222" x2="174" y2="222" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.65" />
    <line x1="84" y1="236" x2="140" y2="236" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.65" />
  </svg>
);

export const DiaryLedgerSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 280 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Open chambers court diary */}
    <rect x="20" y="18" width="240" height="164" rx="4" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="140" y1="18" x2="140" y2="182" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="36" y1="46" x2="124" y2="46" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="156" y1="46" x2="244" y2="46" stroke="#B08D4C" strokeWidth="1.25" />
    <line x1="36" y1="74" x2="124" y2="74" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.55" />
    <line x1="36" y1="102" x2="124" y2="102" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.55" />
    <line x1="36" y1="130" x2="108" y2="130" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.55" />
    <line x1="156" y1="74" x2="244" y2="74" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.55" />
    <line x1="156" y1="102" x2="244" y2="102" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.55" />
    <line x1="156" y1="130" x2="220" y2="130" stroke="#B08D4C" strokeWidth="1.25" strokeOpacity="0.55" />
    {/* Brass bookmark ribbon */}
    <path d="M188 18V166L196 156L204 166V18" stroke="#B08D4C" strokeWidth="1.25" fill="#EFE6D2" />
  </svg>
);

export const EditorialNightPlate: React.FC<{
  slotLabel: string;
  caption: string;
  variant: 'desk' | 'dusk';
  className?: string;
}> = ({ slotLabel, caption, variant, className = '' }) => (
  <figure className={`overflow-hidden rounded-card border border-[#B08D4C]/35 bg-[#0B1524] p-6 text-[#F7F4EE] ${className}`}>
    <div className="flex items-center justify-between gap-3 border-b border-[#B08D4C]/25 pb-3">
      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D2B27A]">
        {slotLabel}
      </span>
      <span className="h-2 w-2 rounded-full border border-[#B08D4C]" aria-hidden="true" />
    </div>

    <div className="my-5 flex items-center justify-center py-2">
      {variant === 'desk' ? (
        <svg viewBox="0 0 320 120" fill="none" className="h-24 w-full max-w-[300px]" aria-hidden="true">
          <line x1="16" y1="98" x2="304" y2="98" stroke="#D2B27A" strokeWidth="1.25" />
          <rect x="44" y="42" width="112" height="56" rx="2" stroke="#D2B27A" strokeWidth="1.25" />
          <line x1="60" y1="58" x2="128" y2="58" stroke="#D2B27A" strokeWidth="1.25" strokeOpacity="0.6" />
          <line x1="60" y1="72" x2="140" y2="72" stroke="#D2B27A" strokeWidth="1.25" strokeOpacity="0.6" />
          <circle cx="222" cy="64" r="20" stroke="#D2B27A" strokeWidth="1.25" />
          <circle cx="222" cy="64" r="12" stroke="#D2B27A" strokeWidth="1.25" strokeDasharray="2 2" />
          <line x1="258" y1="30" x2="274" y2="98" stroke="#D2B27A" strokeWidth="1.25" />
        </svg>
      ) : (
        <svg viewBox="0 0 320 120" fill="none" className="h-24 w-full max-w-[300px]" aria-hidden="true">
          {/* Abstract Nairobi dusk skyline + court portico */}
          <line x1="12" y1="98" x2="308" y2="98" stroke="#D2B27A" strokeWidth="1.25" />
          <rect x="34" y="54" width="38" height="44" stroke="#D2B27A" strokeWidth="1.25" />
          <rect x="86" y="34" width="46" height="64" stroke="#D2B27A" strokeWidth="1.25" />
          <path d="M148 98V48L178 30L208 48V98" stroke="#D2B27A" strokeWidth="1.25" />
          <line x1="160" y1="62" x2="160" y2="98" stroke="#D2B27A" strokeWidth="1.25" />
          <line x1="178" y1="62" x2="178" y2="98" stroke="#D2B27A" strokeWidth="1.25" />
          <line x1="196" y1="62" x2="196" y2="98" stroke="#D2B27A" strokeWidth="1.25" />
          <rect x="224" y="44" width="34" height="54" stroke="#D2B27A" strokeWidth="1.25" />
          <circle cx="278" cy="34" r="10" stroke="#D2B27A" strokeWidth="1.25" />
        </svg>
      )}
    </div>

    <figcaption className="text-[13px] leading-5 text-[#F7F4EE]/80">{caption}</figcaption>
  </figure>
);

export const NairobiVectorMapSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 440 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Abstract street plan showing chambers near Milimani and Upper Hill, Nairobi"
    className={`w-full rounded-card border border-hairline bg-[#EFE6D2]/60 ${className}`}
  >
    {/* Subtle grid lines */}
    <path
      d="M0 54H440M0 112H440M0 168H440M84 0V220M184 0V220M286 0V220M376 0V220"
      stroke="#CFC6B4"
      strokeWidth="1"
    />
    {/* Primary avenues in brass */}
    <path d="M16 184C110 156 176 132 254 114C320 98 378 86 432 76" stroke="#B08D4C" strokeWidth="1.75" />
    <path d="M52 24C138 66 218 110 318 196" stroke="#B08D4C" strokeWidth="1.25" />
    <path d="M214 14L244 206" stroke="#B08D4C" strokeWidth="1.25" strokeDasharray="3 3" />

    {/* Court landmark */}
    <rect x="132" y="70" width="44" height="24" rx="2" fill="#F7F4EE" stroke="#B08D4C" strokeWidth="1.25" />
    <text x="154" y="85" textAnchor="middle" fill="#0F1B2D" fontSize="8" fontFamily="Geist Mono, monospace">
      MILIMANI
    </text>

    {/* Single chambers pin */}
    <circle cx="258" cy="113" r="14" stroke="#B08D4C" strokeWidth="1.25" strokeDasharray="2 2" />
    <circle cx="258" cy="113" r="5" fill="#0F1B2D" stroke="#F7F4EE" strokeWidth="1.5" />
    <rect x="274" y="98" width="128" height="26" rx="3" fill="#0F1B2D" />
    <text x="284" y="114" fill="#F7F4EE" fontSize="9.5" fontFamily="Geist, sans-serif">
      Demo Plaza · Chambers
    </text>

    {/* Street captions */}
    <text x="24" y="172" fill="#5F6A79" fontSize="8.5" fontFamily="Geist Mono, monospace">
      NGONG RD
    </text>
    <text x="328" y="66" fill="#5F6A79" fontSize="8.5" fontFamily="Geist Mono, monospace">
      UPPER HILL RD
    </text>
  </svg>
);
