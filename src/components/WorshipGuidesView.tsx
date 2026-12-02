import React, { useState } from 'react';
import { ArrowLeft, BookOpenCheck, Info } from 'lucide-react';
import { WORSHIP_GUIDES, type WorshipGuideSection } from '../data/islamicLibrary';
import type { Language } from '../types';

interface WorshipGuidesViewProps {
  language: Language;
  onBack: () => void;
}

export const WorshipGuidesView: React.FC<WorshipGuidesViewProps> = ({ language, onBack }) => {
  const isBn = language === 'bn';
  const [activeId, setActiveId] = useState<WorshipGuideSection['id']>('wudu');

  const activeGuide = WORSHIP_GUIDES.find((g) => g.id === activeId) ?? WORSHIP_GUIDES[0];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--d360-emerald)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {isBn ? 'ইসলামিক টুলস' : 'Back to Tools'}
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--d360-text)] sm:text-3xl">
          {isBn ? 'প্রামাণ্য ইবাদত নির্দেশিকা' : 'Authentic Worship Guides'}
        </h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
          {isBn
            ? 'অযু, নামাজ এবং হজ-উমরাহর ধারাবাহিক নিয়মাবলি কুরআন ও সহীহ হাদিসের রেফারেন্সসহ।'
            : 'Step-by-step educational guides for Wudu, Salah, and Umrah & Hajj with verified Quran and Sunnah references.'}
        </p>
      </div>

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-2">
        {WORSHIP_GUIDES.map((guide) => (
          <button
            key={guide.id}
            type="button"
            onClick={() => setActiveId(guide.id)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeId === guide.id
                ? 'bg-[var(--d360-emerald)] text-white'
                : 'border border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
            }`}
          >
            {isBn ? guide.titleBn : guide.titleEn}
          </button>
        ))}
      </div>

      {/* Scholarly Context Note */}
      <section className="d360-card rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--d360-gold)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--d360-text)]">
              {isBn ? activeGuide.titleBn : activeGuide.titleEn}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--d360-text-secondary)]">
              {isBn ? activeGuide.scholarlyNoteBn : activeGuide.scholarlyNoteEn}
            </p>
          </div>
        </div>
      </section>

      {/* Steps */}
      <ol className="space-y-4">
        {activeGuide.steps.map((step) => (
          <li key={step.step} className="d360-card rounded-2xl p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--d360-emerald-soft)] font-mono-tabular text-sm font-bold text-[var(--d360-emerald)]">
                {step.step}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-[var(--d360-text)]">
                  {isBn ? step.titleBn : step.titleEn}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--d360-text-secondary)]">
                  {isBn ? step.detailBn : step.detailEn}
                </p>
                {step.arabic && (
                  <p className="font-quran mt-3 rounded-xl bg-[var(--d360-surface-muted)] px-4 py-3 text-right text-2xl leading-loose text-[var(--d360-text)]">
                    {step.arabic}
                  </p>
                )}
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--d360-gold)]">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  {isBn ? step.sourceBn : step.sourceEn}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
