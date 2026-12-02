import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  HeartHandshake,
  ScrollText,
  User,
} from 'lucide-react';
import { HADITH_COLLECTION } from '../data/hadithData';
import { getText } from '../data/i18n';
import { MASNOON_DUAS } from '../data/islamicLibrary';
import { ALL_SURAH_META } from '../data/surahMeta';
import type { AppRoute, DeenAppState, UserPreferences } from '../types';
import { toBengaliDigits } from '../utils/islamicMath';

interface ProfileViewProps {
  state: DeenAppState;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onOpenSurah: (surahNumber: number) => void;
  onExportData: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProfileView({
  state,
  onUpdatePreferences,
  onOpenSurah,
  onExportData,
  onNavigate,
}: ProfileViewProps) {
  const {
    preferences,
    prayersLoggedByDate,
    quranBookmarks,
    hadithBookmarks,
    duaBookmarks,
    khatamCompletedJuz,
    tasbih,
  } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [nameDraft, setNameDraft] = useState(preferences.displayName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [bookmarkTab, setBookmarkTab] = useState<'quran' | 'hadith' | 'duas'>('quran');

  const totalPrayersLogged = Object.values(prayersLoggedByDate).reduce(
    (sum, list) => sum + list.length,
    0
  );

  const savedAyahItems = quranBookmarks
    .map((key) => {
      const [sNum, aNum] = key.split(':').map(Number);
      const surah = ALL_SURAH_META.find((s) => s.number === sNum);
      if (!surah || !aNum) return null;
      return { key, surah, ayahNumber: aNum };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const savedHadithItems = HADITH_COLLECTION.filter((h) => hadithBookmarks.includes(h.id));
  const savedDuaItems = MASNOON_DUAS.filter((d) => duaBookmarks.includes(d.id));

  const trimmedName = preferences.displayName.trim();
  const initials = trimmedName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const handleSaveName = () => {
    const cleaned = nameDraft.trim();
    onUpdatePreferences({ displayName: cleaned });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  const fmt = (n: number) => (isBn ? toBengaliDigits(n) : String(n));

  return (
    <div className="space-y-6" data-testid="profile-view">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.profile.title}</h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.profile.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onExportData}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-3.5 text-xs font-semibold hover:border-[var(--d360-emerald)]"
        >
          <Download className="h-3.5 w-3.5 text-[var(--d360-emerald)]" />
          <span>{isBn ? 'ব্যাকআপ ডাউনলোড' : 'Export Backup'}</span>
        </button>
      </div>

      {/* Identity & Editable Name Card */}
      <section className="d360-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#064E3B] to-[#071C18] text-xl font-bold text-white">
            {initials || <User className="h-7 w-7" />}
          </div>
          <div>
            <p className="text-lg font-bold">
              {trimmedName || (isBn ? 'আমার প্রোফাইল' : 'My Profile')}
            </p>
            <p className="text-xs text-[var(--d360-text-muted)]">
              {isBn ? 'ডিভাইস গেস্ট মোড' : 'Local Guest Mode'} ·{' '}
              {preferences.asrMadhhab === 'hanafi' ? t.settings.hanafi : 'Standard'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:w-80">
          <label htmlFor="profile-name-input" className="sr-only">
            {t.profile.editName}
          </label>
          <input
            id="profile-name-input"
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder={isBn ? 'আপনার নাম লিখুন (ঐচ্ছিক)' : 'Enter your name (optional)'}
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm placeholder:text-[var(--d360-text-muted)]"
          />
          <button
            type="button"
            onClick={handleSaveName}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] hover:bg-[#053E2F] px-4 text-xs font-semibold text-white transition-colors"
          >
            {savedNotice ? <Check className="h-4 w-4" /> : null}
            <span>{t.profile.save}</span>
          </button>
        </div>
      </section>

      {/* Real Spiritual Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="d360-card rounded-2xl p-5">
          <p className="text-xs text-[var(--d360-text-muted)]">{t.home.prayersLogged}</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-emerald)]">
            {fmt(totalPrayersLogged)}
          </p>
        </div>
        <div className="d360-card rounded-2xl p-5">
          <p className="text-xs text-[var(--d360-text-muted)]">{t.tasbih.lifetime}</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-gold)]">
            {fmt(tasbih.lifetimeTotal)}
          </p>
        </div>
        <div className="d360-card rounded-2xl p-5">
          <p className="text-xs text-[var(--d360-text-muted)]">
            {isBn ? 'খতম সম্পন্ন পারা' : 'Khatam Juz Done'}
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold">
            {fmt(khatamCompletedJuz.length)}/{fmt(30)}
          </p>
        </div>
        <div className="d360-card rounded-2xl p-5">
          <p className="text-xs text-[var(--d360-text-muted)]">
            {isBn ? 'মোট সংরক্ষিত বুকমার্ক' : 'Saved Bookmarks'}
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold">
            {fmt(savedAyahItems.length + savedHadithItems.length + savedDuaItems.length)}
          </p>
        </div>
      </section>

      {/* Saved Bookmarks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 overflow-x-auto">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--d360-surface-muted)]"
            role="tablist"
            aria-label="Saved bookmarks tabs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={bookmarkTab === 'quran'}
              onClick={() => setBookmarkTab('quran')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-4 text-xs font-semibold whitespace-nowrap transition-colors ${
                bookmarkTab === 'quran'
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {t.profile.savedAyahs} ({fmt(savedAyahItems.length)})
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bookmarkTab === 'hadith'}
              onClick={() => setBookmarkTab('hadith')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-4 text-xs font-semibold whitespace-nowrap transition-colors ${
                bookmarkTab === 'hadith'
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)]'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>
                {t.profile.savedHadiths} ({fmt(savedHadithItems.length)})
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bookmarkTab === 'duas'}
              onClick={() => setBookmarkTab('duas')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-4 text-xs font-semibold whitespace-nowrap transition-colors ${
                bookmarkTab === 'duas'
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)]'
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>
                {isBn ? 'সংরক্ষিত দোয়া' : 'Saved Duas'} ({fmt(savedDuaItems.length)})
              </span>
            </button>
          </div>
        </div>

        {bookmarkTab === 'quran' ? (
          savedAyahItems.length === 0 ? (
            <div className="d360-card rounded-2xl p-8 text-center text-sm text-[var(--d360-text-muted)]">
              {t.profile.noBookmarks}
            </div>
          ) : (
            <div className="space-y-3">
              {savedAyahItems.map(({ key, surah }) => (
                <div
                  key={key}
                  className="d360-card rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--d360-text)]">
                      {isBn ? surah.nameBn : surah.nameEn} · {key}
                    </p>
                    <p className="text-xs text-[var(--d360-text-muted)]">
                      {isBn ? surah.meaningBn : surah.meaningEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSurah(surah.number)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--d360-emerald)] hover:underline"
                  >
                    <span>{t.home.readSurah}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : bookmarkTab === 'hadith' ? (
          savedHadithItems.length === 0 ? (
            <div className="d360-card rounded-2xl p-8 text-center text-sm text-[var(--d360-text-muted)]">
              {t.profile.noBookmarks}
            </div>
          ) : (
            <div className="space-y-3">
              {savedHadithItems.map((h) => (
                <div key={h.id} className="d360-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--d360-text-muted)]">
                    <span className="font-semibold text-[var(--d360-emerald)]">
                      {h.grade} · {h.collection} {h.referenceNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('hadith')}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--d360-text)] hover:text-[var(--d360-emerald)]"
                    >
                      <span>{t.home.exploreHadith}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="font-quran text-xl text-right leading-[2]">{h.arabic}</p>
                  <p className="font-bengali text-sm text-[var(--d360-text)]">{h.bengali}</p>
                  <p className="text-xs text-[var(--d360-text-secondary)]">“{h.english}”</p>
                </div>
              ))}
            </div>
          )
        ) : savedDuaItems.length === 0 ? (
          <div className="d360-card rounded-2xl p-8 text-center text-sm text-[var(--d360-text-muted)]">
            {t.profile.noBookmarks}
          </div>
        ) : (
          <div className="space-y-3">
            {savedDuaItems.map((d) => (
              <div key={d.id} className="d360-card rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--d360-emerald)]">
                    {isBn ? d.titleBn : d.titleEn}
                  </span>
                  <span className="text-[var(--d360-gold)]">
                    {isBn ? d.sourceBn : d.sourceEn}
                  </span>
                </div>
                <p className="font-quran text-xl text-right leading-[2]">{d.arabic}</p>
                <p className="text-xs text-[var(--d360-text-secondary)]">
                  {isBn ? d.bengali : d.english}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
