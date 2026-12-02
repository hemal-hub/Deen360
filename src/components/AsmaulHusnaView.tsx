import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { ASMAUL_HUSNA } from '../data/islamicLibrary';
import type { Language } from '../types';

interface AsmaulHusnaViewProps {
  language: Language;
  onBack: () => void;
}

export const AsmaulHusnaView: React.FC<AsmaulHusnaViewProps> = ({ language, onBack }) => {
  const isBn = language === 'bn';
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ASMAUL_HUSNA;
    return ASMAUL_HUSNA.filter(
      (item) =>
        String(item.number) === q ||
        item.transliteration.toLowerCase().includes(q) ||
        item.meaningEn.toLowerCase().includes(q) ||
        item.meaningBn.toLowerCase().includes(q) ||
        item.arabic.includes(q)
    );
  }, [query]);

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
          {isBn ? 'আসমাউল হুসনা — আল্লাহর ৯৯ নাম' : 'Asmaul Husna — 99 Names of Allah'}
        </h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
          {isBn
            ? '“আর আল্লাহর জন্যই রয়েছে সুন্দরতম নামসমূহ, সুতরাং তোমরা তাঁকে সেসব নামেই ডাকো।” (সূরা আল-আ‘রাফ ৭:১৮০)'
            : '“And to Allah belong the best names, so invoke Him by them.” (Quran 7:180)'}
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--d360-text-muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            isBn ? 'নাম, নম্বর বা বাংলা/ইংরেজি অর্থ দিয়ে খুঁজুন...' : 'Search by number, name, or meaning...'
          }
          className="w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--d360-text)]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="d360-card rounded-2xl p-8 text-center text-sm text-[var(--d360-text-secondary)]">
          {isBn ? 'কোনো নাম খুঁজে পাওয়া যায়নি।' : 'No matching names found.'}
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.number}
              className="d360-card flex flex-col justify-between rounded-2xl p-4 transition-colors hover:border-[var(--d360-emerald)]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-[var(--d360-gold)]">
                  #{String(item.number).padStart(2, '0')}
                </span>
                <p className="font-arabic text-3xl font-bold text-[var(--d360-emerald)]">
                  {item.arabic}
                </p>
              </div>
              <div className="mt-3 border-t border-[var(--d360-border-subtle)] pt-3">
                <h2 className="text-base font-semibold text-[var(--d360-text)]">
                  {item.transliteration}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--d360-text-secondary)]">
                  {isBn ? item.meaningBn : item.meaningEn}
                </p>
                <p className="mt-0.5 text-xs text-[var(--d360-text-muted)]">
                  {isBn ? item.meaningEn : item.meaningBn}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
