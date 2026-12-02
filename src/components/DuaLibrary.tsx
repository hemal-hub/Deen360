import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Check, Copy, Search } from 'lucide-react';
import { MASNOON_DUAS } from '../data/islamicLibrary';
import type { DuaItem, Language } from '../types';

interface DuaLibraryProps {
  language: Language;
  bookmarks: string[];
  arabicFontSize: number;
  onToggleBookmark: (id: string) => void;
  onBack: () => void;
}

const CATEGORIES: Array<{ id: 'all' | 'saved' | DuaItem['category']; en: string; bn: string }> = [
  { id: 'all', en: 'All Duas', bn: 'সব দোয়া' },
  { id: 'morning_evening', en: 'Morning & Evening', bn: 'সকাল ও সন্ধ্যা' },
  { id: 'prayer', en: 'Prayer & Masjid', bn: 'নামাজ ও মসজিদ' },
  { id: 'forgiveness', en: 'Forgiveness', bn: 'ক্ষমা ও তাওবা' },
  { id: 'protection', en: 'Protection', bn: 'সুরক্ষা' },
  { id: 'distress', en: 'Relief from Distress', bn: 'বিপদ ও দুশ্চিন্তা' },
  { id: 'daily', en: 'Daily & Family', bn: 'দৈনন্দিন ও পরিবার' },
  { id: 'saved', en: 'Saved', bn: 'সংরক্ষিত' },
];

export const DuaLibrary: React.FC<DuaLibraryProps> = ({
  language,
  bookmarks,
  arabicFontSize,
  onToggleBookmark,
  onBack,
}) => {
  const isBn = language === 'bn';
  const [category, setCategory] = useState<'all' | 'saved' | DuaItem['category']>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MASNOON_DUAS.filter((dua) => {
      if (category === 'saved' && !bookmarks.includes(dua.id)) return false;
      if (category !== 'all' && category !== 'saved' && dua.category !== category) return false;
      if (!q) return true;
      return (
        dua.titleEn.toLowerCase().includes(q) ||
        dua.titleBn.toLowerCase().includes(q) ||
        dua.english.toLowerCase().includes(q) ||
        dua.bengali.toLowerCase().includes(q) ||
        dua.sourceEn.toLowerCase().includes(q) ||
        dua.sourceBn.toLowerCase().includes(q)
      );
    });
  }, [category, query, bookmarks]);

  const handleCopy = async (dua: DuaItem) => {
    const text = `${dua.arabic}\n\n${dua.transliteration}\n\n${isBn ? dua.bengali : dua.english}\n— ${
      isBn ? dua.sourceBn : dua.sourceEn
    }`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(dua.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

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
          {isBn ? 'মাসনূন ও কুরআনিক দোয়া সম্ভার' : 'Authentic Masnoon & Quranic Duas'}
        </h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
          {isBn
            ? 'আল-কুরআন এবং সহীহ হাদিস গ্রন্থসমূহ থেকে সংকলিত প্রামাণ্য দৈনন্দিন দোয়া ও জিকির।'
            : 'Verified daily supplications from the Holy Quran and authentic Hadith collections with exact source citations.'}
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--d360-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isBn ? 'দোয়ার বিষয়, অর্থ বা রেফারেন্স লিখুন...' : 'Search by topic, translation, or source...'
            }
            className="w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--d360-text)]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                category === cat.id
                  ? 'bg-[var(--d360-emerald)] text-white'
                  : 'border border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
              }`}
            >
              {isBn ? cat.bn : cat.en}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="d360-card rounded-2xl p-8 text-center">
          <p className="text-sm text-[var(--d360-text-secondary)]">
            {isBn ? 'এই ফিল্টারে কোনো দোয়া পাওয়া যায়নি।' : 'No Duas matched your filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((dua) => {
            const isSaved = bookmarks.includes(dua.id);
            return (
              <article key={dua.id} className="d360-card rounded-2xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3 border-b border-[var(--d360-border-subtle)] pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--d360-text)]">
                      {isBn ? dua.titleBn : dua.titleEn}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[var(--d360-gold)]">
                      {isBn ? dua.sourceBn : dua.sourceEn} · {dua.grade}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(dua)}
                      aria-label={isBn ? 'দোয়া কপি করুন' : 'Copy Dua'}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--d360-border)] text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)]"
                    >
                      {copiedId === dua.id ? (
                        <Check className="h-4 w-4 text-[var(--d360-emerald)]" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(dua.id)}
                      aria-label={isBn ? 'সংরক্ষণ করুন' : 'Bookmark Dua'}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                        isSaved
                          ? 'border-[var(--d360-gold)] bg-[var(--d360-gold-soft)] text-[var(--d360-gold)]'
                          : 'border-[var(--d360-border)] text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)]'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <p
                  className="font-quran mt-4 text-right leading-[2.15] text-[var(--d360-text)]"
                  style={{ fontSize: `${Math.max(22, Math.min(36, arabicFontSize))}px` }}
                >
                  {dua.arabic}
                </p>

                <p className="mt-3 text-sm italic text-[var(--d360-text-muted)]">
                  {dua.transliteration}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-[var(--d360-text)]">
                  {isBn ? dua.bengali : dua.english}
                </p>

                <p className="mt-2 text-xs leading-relaxed text-[var(--d360-text-secondary)]">
                  {isBn ? dua.english : dua.bengali}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
