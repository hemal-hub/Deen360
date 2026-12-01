import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, Copy, Search } from 'lucide-react';
import { HADITH_COLLECTION } from '../data/hadithData';
import { getText } from '../data/i18n';
import type { DeenAppState, HadithItem } from '../types';

interface HadithReaderProps {
  state: DeenAppState;
  onToggleBookmark: (id: string) => void;
}

type CollectionFilter = 'all' | HadithItem['collection'] | 'bookmarked';

export function HadithReader({ state, onToggleBookmark }: HadithReaderProps) {
  const { preferences, hadithBookmarks } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState<CollectionFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const collections: Array<{ id: CollectionFilter; label: string }> = [
    { id: 'all', label: t.hadith.allCollections },
    { id: 'Bukhari', label: 'Bukhari' },
    { id: 'Muslim', label: 'Muslim' },
    { id: 'Tirmidhi', label: 'Tirmidhi' },
    { id: 'Abu Dawud', label: 'Abu Dawud' },
    { id: 'Riyad as-Salihin', label: 'Riyad as-Salihin' },
    { id: 'bookmarked', label: t.hadith.bookmarkedOnly },
  ];

  const filteredHadiths = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HADITH_COLLECTION.filter((item) => {
      if (collection === 'bookmarked' && !hadithBookmarks.includes(item.id)) return false;
      if (collection !== 'all' && collection !== 'bookmarked' && item.collection !== collection) {
        return false;
      }
      if (!q) return true;
      return (
        item.english.toLowerCase().includes(q) ||
        item.bengali.toLowerCase().includes(q) ||
        item.narratorEn.toLowerCase().includes(q) ||
        item.narratorBn.toLowerCase().includes(q) ||
        item.bookEn.toLowerCase().includes(q) ||
        item.collection.toLowerCase().includes(q)
      );
    });
  }, [query, collection, hadithBookmarks]);

  const handleCopy = (item: HadithItem) => {
    const text = `${item.arabic}\n\n${item.bengali}\n\n"${item.english}"\n— ${item.collection} ${item.referenceNumber} (${item.grade})`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6" data-testid="hadith-reader">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.hadith.title}</h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.hadith.subtitle}</p>
      </div>

      {/* Search & Collection Tabs */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--d360-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.hadith.searchPlaceholder}
            aria-label={t.hadith.searchPlaceholder}
            className="w-full min-h-[46px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] pl-10 pr-4 text-sm text-[var(--d360-text)] placeholder:text-[var(--d360-text-muted)]"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-[var(--d360-surface-muted)] overflow-x-auto"
          role="tablist"
          aria-label="Hadith collection filters"
        >
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              role="tab"
              aria-selected={collection === col.id}
              onClick={() => setCollection(col.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                collection === col.id
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
              }`}
            >
              {col.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hadith Cards */}
      {filteredHadiths.length === 0 ? (
        <div className="d360-card rounded-2xl p-10 text-center text-sm text-[var(--d360-text-muted)]">
          {t.hadith.emptySearch}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredHadiths.map((item) => {
            const isBookmarked = hadithBookmarks.includes(item.id);
            return (
              <article
                key={item.id}
                className="d360-card rounded-2xl p-5 sm:p-7 space-y-5"
              >
                {/* Clean Unboxed Metadata Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--d360-border-subtle)] pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--d360-text-muted)]">
                    <span className="font-semibold text-[var(--d360-emerald)]">
                      {item.grade}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[var(--d360-text)]">
                      {item.collection} {item.referenceNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{isBn ? item.bookBn : item.bookEn}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      aria-label={`Copy Hadith ${item.collection} ${item.referenceNumber}`}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)] transition-colors"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--d360-emerald)]" />
                          <span>{t.quran.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{t.quran.copy}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-pressed={isBookmarked}
                      aria-label={
                        isBookmarked
                          ? `Remove bookmark ${item.collection} ${item.referenceNumber}`
                          : `Bookmark ${item.collection} ${item.referenceNumber}`
                      }
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                        isBookmarked
                          ? 'text-[var(--d360-gold)] bg-[var(--d360-gold-soft)]'
                          : 'text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]'
                      }`}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                      <span>{isBookmarked ? t.quran.bookmarkedState : t.quran.bookmark}</span>
                    </button>
                  </div>
                </div>

                {/* Arabic Matn */}
                <p
                  className="font-arabic text-right leading-[2.15] text-[var(--d360-text)]"
                  style={{ fontSize: `${Math.max(22, preferences.arabicFontSize - 2)}px` }}
                >
                  {item.arabic}
                </p>

                {/* Bengali & English Translations */}
                <div className="space-y-3">
                  <p className="font-bengali text-[15px] sm:text-base leading-relaxed text-[var(--d360-text)]">
                    {item.bengali}
                  </p>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--d360-text-secondary)]">
                    “{item.english}”
                  </p>
                </div>

                {/* Narrator Attribution */}
                <p className="text-xs text-[var(--d360-text-muted)]">
                  {t.hadith.narrator}:{' '}
                  <span className="font-medium text-[var(--d360-text-secondary)]">
                    {isBn ? item.narratorBn : item.narratorEn}
                  </span>
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
