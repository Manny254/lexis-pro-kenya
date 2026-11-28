import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useFirmPublicInfo } from '@/api/hooks';
import { CHAMBERS_INSIGHTS } from '@/components/public/ChambersData';
import { ArchMonogram, TricolourHairline } from '@/components/public/PublicPrimitives';

export const FirmInsightPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const firmQ = useFirmPublicInfo();
  const firmName = firmQ.data?.name ?? 'Chambers of Demo & Associates';

  const article = CHAMBERS_INSIGHTS.find(item => item.slug === slug);

  if (!article) {
    return (
      <div className="min-h-screen bg-paper text-ink-900">
        <header className="border-b border-hairline bg-paper">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link to="/chambers" className="flex items-center gap-3">
              <ArchMonogram initials="D&A" size="sm" />
              <span className="font-serif text-base font-medium">{firmName}</span>
            </Link>
            <Link
              to="/chambers"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ink-900 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to chambers</span>
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
          <h1 className="font-serif text-3xl font-medium text-ink-900">Guide not found</h1>
          <p className="mt-3 text-sm leading-6 text-ink-700">
            The client guide you requested could not be found. Return to the main chambers page to browse available notes.
          </p>
          <Link
            to="/chambers#insights"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-ink-900 px-5 text-sm font-medium text-paper"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Insights</span>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink-900">
      <header className="sticky top-0 z-40 border-b border-hairline bg-paper">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/chambers"
            className="flex min-h-[44px] min-w-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArchMonogram initials="D&A" size="sm" />
            <span className="truncate font-serif text-base font-medium text-ink-900">{firmName}</span>
          </Link>

          <Link
            to="/chambers#insights"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ink-700 hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to chambers</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 py-14 md:py-20">
        <article className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="space-y-4 border-b border-hairline-strong pb-8">
            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.1em] text-brass-text">
              <span>{article.category}</span>
              <span aria-hidden="true">·</span>
              <span className="text-ink-muted">{article.readTime}</span>
            </div>
            <h1 className="font-serif text-[34px] font-medium leading-[1.12] tracking-[-0.015em] text-ink-900 sm:text-[44px]">
              {article.title}
            </h1>
            <p className="text-lg leading-8 text-ink-700">{article.excerpt}</p>
          </div>

          <div className="space-y-10 py-10">
            {article.sections.map(section => (
              <section key={section.heading} className="space-y-4">
                <h2 className="font-serif text-2xl font-medium leading-8 text-ink-900">
                  {section.heading}
                </h2>
                {section.paragraphs.map(para => (
                  <p key={para} className="text-[17px] leading-[29px] text-ink-700">
                    {para}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <div className="rounded-card border border-hairline-strong bg-[#EFE6D2]/60 p-6 sm:p-8">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-brass-text">
              NEXT STEP
            </p>
            <h2 className="mt-2 font-serif text-2xl font-medium text-ink-900">
              Discuss your matter with chambers
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-700">
              This note is general process information only. To speak with counsel about your specific timeline and documents, request a consultation.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/chambers#consultation"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-ink-900 px-5 text-sm font-medium text-paper transition-colors duration-150 hover:bg-ink-700"
              >
                <span>Book a consultation</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/chambers#insights"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-hairline-strong bg-paper px-5 text-sm font-medium text-ink-900 transition-colors duration-150 hover:bg-surface"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>All insights</span>
              </Link>
            </div>
          </div>
        </article>
      </main>

      <footer className="bg-[#0B1524] text-[#F7F4EE]">
        <TricolourHairline />
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#F7F4EE]/75 sm:px-6 lg:px-8">
          <span>Illustrative demo site · synthetic data</span>
          <Link to="/" className="font-medium text-[#D2B27A] hover:underline">
            Powered by Lexis Pro
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default FirmInsightPage;
