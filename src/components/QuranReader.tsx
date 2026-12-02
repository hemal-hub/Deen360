import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  HardDrive,
  LayoutList,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Repeat1,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { useQuranAudio } from '../context/QuranAudioContext';
import { getText } from '../data/i18n';
import { QURAN_SURAHS } from '../data/quranData';
import { ALL_SURAH_META, JUZ_NAMES, QURAN_DATASET_META } from '../data/surahMeta';
import type { DeenAppState, QuranSurah, UserPreferences } from '../types';
import {
  calculateKhatamPlan,
  toArabicIndicDigits,
  toBengaliDigits,
} from '../utils/islamicMath';
import { getCachedSurah, listCachedSurahNumbers, saveCachedSurah } from '../utils/offlineDb';
import { QURAN_RECITERS } from '../utils/quranAudio';
import type { ReciterId } from '../utils/quranAudio';
import { IslamicLatticePattern } from './IslamicMotifs';

interface QuranReaderProps {
  state: DeenAppState;
  initialSurahNumber: number | null;
  onClearInitialSurah: () => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToggleBookmark: (key: string) => void;
  onRecordRead: (surahNumber: number, ayahNumber: number) => void;
  onToggleKhatamJuz: (juzNumber: number) => void;
  onToggleMemorizedSurah: (surahNumber: number) => void;
}

type DirectoryTab = 'surahs' | 'juz' | 'khatam';
type SurahFilter = 'all' | 'Makki' | 'Madani' | 'bookmarked' | 'offline';
type ReaderMode = 'cards' | 'book';

export function QuranReader({
  state,
  initialSurahNumber,
  onClearInitialSurah,
  onUpdatePreferences,
  onToggleBookmark,
  onRecordRead,
  onToggleKhatamJuz,
  onToggleMemorizedSurah,
}: QuranReaderProps) {
  const { preferences, quranBookmarks, lastReadQuran, khatamCompletedJuz, memorizedSurahs } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  // Global persistent background audio player (continues across tabs & lock screen)
  const audio = useQuranAudio();

  const [selectedSurahNum, setSelectedSurahNum] = useState<number | null>(initialSurahNumber);
  const [loadedSurah, setLoadedSurah] = useState<QuranSurah | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [surahError, setSurahError] = useState<string | null>(null);
  const [cachedSurahNums, setCachedSurahNums] = useState<number[]>([]);

  const [directoryTab, setDirectoryTab] = useState<DirectoryTab>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [khatamTargetDays, setKhatamTargetDays] = useState<number>(30);
  const [showDisplayControls, setShowDisplayControls] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Reader Mode: Verse Cards vs Mushaf Book Mode
  const [readerMode, setReaderMode] = useState<ReaderMode>('cards');
  const [bookPageIndex, setBookPageIndex] = useState<number>(0);
  const [selectedBookAyahIndex, setSelectedBookAyahIndex] = useState<number>(0);

  const ayahRefs = useRef<Record<number, HTMLElement | null>>({});

  // Load offline cached surah numbers from IndexedDB
  useEffect(() => {
    let active = true;
    listCachedSurahNumbers()
      .then((nums) => {
        if (active) setCachedSurahNums(nums);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const bundledSurahNumbers = useMemo(
    () => new Set(QURAN_SURAHS.filter((s) => !s.isExcerpt).map((s) => s.number)),
    []
  );

  const loadFullSurah = useCallback(async (surahNum: number) => {
    setSurahError(null);
    const bundled = QURAN_SURAHS.find((s) => s.number === surahNum) ?? null;

    // 1. Check IndexedDB full offline cache first
    const cached = await getCachedSurah(surahNum);
    if (cached && !cached.isExcerpt && cached.ayahs.length > 0) {
      setLoadedSurah(cached);
      setLoadingSurah(false);
      return;
    }

    // 2. If complete bundled Surah (e.g. Al-Fatihah, Ad-Duha, Al-Ikhlas...), show immediately
    if (bundled && !bundled.isExcerpt) {
      setLoadedSurah(bundled);
      setLoadingSurah(false);
      return;
    }

    // 3. Otherwise show bundled excerpt if available while fetching full Surah from verified server proxy
    if (bundled) {
      setLoadedSurah(bundled);
    } else {
      setLoadedSurah(null);
    }
    setLoadingSurah(true);

    try {
      const res = await fetch(`/api/quran/surah/${surahNum}`);
      const data = (await res.json()) as QuranSurah & { error?: string };
      if (!res.ok || !Array.isArray(data.ayahs) || data.ayahs.length === 0) {
        throw new Error(data.error || 'Unable to load Surah');
      }
      setLoadedSurah(data);
      if (!data.isExcerpt) {
        await saveCachedSurah(data);
        setCachedSurahNums((prev) => (prev.includes(surahNum) ? prev : [...prev, surahNum]));
      }
    } catch (err) {
      if (!bundled) {
        setSurahError(
          (err as Error)?.message ||
            'Unable to fetch this Surah right now. Please check your connection and retry.'
        );
      }
    } finally {
      setLoadingSurah(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSurahNum !== null) {
      setBookPageIndex(0);
      setSelectedBookAyahIndex(0);
      void loadFullSurah(selectedSurahNum);
    } else {
      setLoadedSurah(null);
      setSurahError(null);
      setLoadingSurah(false);
    }
  }, [selectedSurahNum, loadFullSurah]);

  useEffect(() => {
    if (initialSurahNumber !== null) {
      setSelectedSurahNum(initialSurahNumber);
      onClearInitialSurah();
    }
  }, [initialSurahNumber, onClearInitialSurah]);

  const isThisSurahActive =
    loadedSurah !== null && audio.activeSurah?.number === loadedSurah.number;
  const isPlayingThisSurah = isThisSurahActive && audio.isPlaying;
  const isBufferingThisSurah = isThisSurahActive && audio.isBuffering;
  const activeAyahIndexForSurah = isThisSurahActive ? audio.activeAyahIndex : 0;

  // Group ayahs into authentic Mushaf pages (by Mushaf page number when available, or 8-ayah book spreads)
  const mushafPages = useMemo(() => {
    if (!loadedSurah || loadedSurah.ayahs.length === 0) {
      return [] as Array<{
        pageLabel: string;
        isMushafPageNum: boolean;
        juzNumber: number;
        items: Array<{ ayah: QuranSurah['ayahs'][number]; globalIdx: number }>;
      }>;
    }

    const hasRealPages = loadedSurah.ayahs.every(
      (a) => typeof a.page === 'number' && Number.isFinite(a.page) && a.page > 0
    );

    if (hasRealPages) {
      const grouped = new Map<
        number,
        Array<{ ayah: QuranSurah['ayahs'][number]; globalIdx: number }>
      >();
      loadedSurah.ayahs.forEach((ayah, globalIdx) => {
        const pg = ayah.page as number;
        const list = grouped.get(pg) ?? [];
        list.push({ ayah, globalIdx });
        grouped.set(pg, list);
      });

      return Array.from(grouped.entries()).map(([pageNum, items]) => ({
        pageLabel: String(pageNum),
        isMushafPageNum: true,
        juzNumber: items[0]?.ayah.juz ?? 1,
        items,
      }));
    }

    const chunkSize = 8;
    const pages: Array<{
      pageLabel: string;
      isMushafPageNum: boolean;
      juzNumber: number;
      items: Array<{ ayah: QuranSurah['ayahs'][number]; globalIdx: number }>;
    }> = [];
    for (let i = 0; i < loadedSurah.ayahs.length; i += chunkSize) {
      const items = loadedSurah.ayahs.slice(i, i + chunkSize).map((ayah, offset) => ({
        ayah,
        globalIdx: i + offset,
      }));
      pages.push({
        pageLabel: String(pages.length + 1),
        isMushafPageNum: false,
        juzNumber: items[0]?.ayah.juz ?? 1,
        items,
      });
    }
    return pages;
  }, [loadedSurah]);

  // Keep active ayah visible in both Cards mode and Mushaf Book mode during playback
  useEffect(() => {
    if (!isThisSurahActive || (!audio.isPlaying && !audio.isBuffering)) return;
    if (readerMode === 'cards') {
      const node = ayahRefs.current[audio.activeAyahIndex];
      if (node) {
        node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else if (mushafPages.length > 0) {
      const pageIdx = mushafPages.findIndex((p) =>
        p.items.some((item) => item.globalIdx === audio.activeAyahIndex)
      );
      if (pageIdx >= 0) {
        setBookPageIndex(pageIdx);
      }
      setSelectedBookAyahIndex(audio.activeAyahIndex);
    }
  }, [isThisSurahActive, audio.isPlaying, audio.isBuffering, audio.activeAyahIndex, readerMode, mushafPages]);

  const handleTogglePlayPause = () => {
    if (!loadedSurah) return;
    const startIndex = readerMode === 'book' ? selectedBookAyahIndex : activeAyahIndexForSurah;
    audio.togglePlayPause(loadedSurah, startIndex);
  };

  const handleReciterChange = (nextReciter: ReciterId) => {
    audio.setReciter(nextReciter);
  };

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_SURAH_META.filter((surah) => {
      if (filter === 'Makki' && surah.revelationType !== 'Makki') return false;
      if (filter === 'Madani' && surah.revelationType !== 'Madani') return false;
      if (filter === 'bookmarked') {
        const hasBookmark = quranBookmarks.some((bk) => bk.startsWith(`${surah.number}:`));
        if (!hasBookmark) return false;
      }
      if (filter === 'offline') {
        const isOfflineReady =
          bundledSurahNumbers.has(surah.number) || cachedSurahNums.includes(surah.number);
        if (!isOfflineReady) return false;
      }
      if (!q) return true;
      return (
        surah.nameEn.toLowerCase().includes(q) ||
        surah.nameBn.toLowerCase().includes(q) ||
        surah.meaningEn.toLowerCase().includes(q) ||
        surah.meaningBn.toLowerCase().includes(q) ||
        surah.nameArabic.includes(q) ||
        String(surah.number) === q
      );
    });
  }, [searchQuery, filter, quranBookmarks, bundledSurahNumbers, cachedSurahNums]);

  const handleOpenSurahNumber = (surahNumber: number) => {
    audio.clearError();
    setSelectedSurahNum(surahNumber);
    onRecordRead(surahNumber, 1);
  };

  const handleCopyAyah = (
    surah: QuranSurah,
    ayahNumber: number,
    arabic: string,
    bn: string,
    en: string
  ) => {
    const key = `${surah.number}:${ayahNumber}`;
    const text = `${arabic}\n\n${bn}\n${en}\n— ${surah.nameEn} (${key})`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const khatamPlan = useMemo(
    () => calculateKhatamPlan(khatamCompletedJuz.length, khatamTargetDays),
    [khatamCompletedJuz.length, khatamTargetDays]
  );

  // --- IMMERSIVE SURAH READER VIEW ---
  if (selectedSurahNum !== null) {
    const meta = ALL_SURAH_META.find((m) => m.number === selectedSurahNum);
    const currentReciterInfo =
      QURAN_RECITERS.find((r) => r.id === audio.reciter) ?? QURAN_RECITERS[0];
    const isMemorized = memorizedSurahs.includes(selectedSurahNum);
    const isOfflineCached =
      bundledSurahNumbers.has(selectedSurahNum) || cachedSurahNums.includes(selectedSurahNum);

    const safeBookPageIndex = Math.min(bookPageIndex, Math.max(0, mushafPages.length - 1));
    const activeMushafPage = mushafPages[safeBookPageIndex] ?? null;
    const inspectedAyah =
      loadedSurah?.ayahs[selectedBookAyahIndex] ?? loadedSurah?.ayahs[0] ?? null;

    const repeatLabel =
      audio.repeatMode === 'surah'
        ? isBn
          ? 'সূরা রিপিট'
          : 'Repeat Surah'
        : audio.repeatMode === 'ayah'
          ? isBn
            ? 'আয়াত রিপিট'
            : 'Repeat Ayah'
          : isBn
            ? 'রিপিট বন্ধ'
            : 'Repeat Off';

    return (
      <div className="space-y-6" data-testid="quran-surah-reader">
        {/* Top Reader Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              // Keep background audio playing when returning to Surah directory
              setSelectedSurahNum(null);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-sm font-medium hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.quran.backToSurahs}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleMemorizedSurah(selectedSurahNum)}
              aria-pressed={isMemorized}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                isMemorized
                  ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                  : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isMemorized
                  ? isBn
                    ? 'মুখস্থ হয়েছে'
                    : 'Memorized'
                  : isBn
                    ? 'হিফজ চিহ্নিত'
                    : 'Mark Hifz'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTogglePlayPause}
              disabled={!loadedSurah}
              data-testid="quran-play-button"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#064E3B] hover:bg-[#053E2F] px-4 text-sm font-semibold text-white transition-colors disabled:opacity-50"
            >
              {isBufferingThisSurah ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlayingThisSurah ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>
                {isBufferingThisSurah
                  ? isBn
                    ? 'লোড হচ্ছে...'
                    : 'Loading...'
                  : isPlayingThisSurah
                    ? t.quran.pause
                    : t.quran.listen}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowDisplayControls((v) => !v)}
              aria-expanded={showDisplayControls}
              aria-label="Reading display settings"
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                showDisplayControls
                  ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                  : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Display Controls */}
        {showDisplayControls && (
          <div className="d360-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="quran-arabic-size" className="text-sm font-medium">
                {t.quran.arabicSize}:{' '}
                <span className="font-mono-tabular">{preferences.arabicFontSize}px</span>
              </label>
              <input
                id="quran-arabic-size"
                type="range"
                min={22}
                max={42}
                step={2}
                value={preferences.arabicFontSize}
                onChange={(e) => onUpdatePreferences({ arabicFontSize: Number(e.target.value) })}
                className="w-full sm:w-56 accent-[var(--d360-emerald)]"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--d360-border-subtle)]">
              <label htmlFor="quran-reciter-select" className="text-sm font-medium">
                {isBn ? 'ক্বারী নির্বাচন করুন' : 'Reciter (Qari)'}
              </label>
              <select
                id="quran-reciter-select"
                value={audio.reciter}
                onChange={(e) => handleReciterChange(e.target.value as ReciterId)}
                className="min-h-[42px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm"
              >
                {QURAN_RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {isBn ? r.nameBn : r.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--d360-border-subtle)]">
              {(
                [
                  ['showBengaliTranslation', t.quran.bengali],
                  ['showEnglishTranslation', t.quran.english],
                  ['showTransliteration', t.quran.transliteration],
                ] as const
              ).map(([prefKey, label]) => {
                const active = preferences[prefKey];
                return (
                  <button
                    key={prefKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdatePreferences({ [prefKey]: !active })}
                    className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold border transition-colors ${
                      active
                        ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                        : 'border-[var(--d360-border)] bg-transparent text-[var(--d360-text-secondary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Ceremonial Surah Banner */}
        {meta && (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064E3B] via-[#043629] to-[#071C18] px-6 py-8 text-center text-white">
            <IslamicLatticePattern className="absolute inset-0 text-[#D4AF37]/[0.07]" />
            <div className="relative z-10 space-y-2">
              <p className="font-quran text-3xl sm:text-4xl text-[#D4AF37]">{meta.nameArabic}</p>
              <h1 className="text-2xl font-bold tracking-tight">
                {isBn ? meta.nameBn : meta.nameEn}
              </h1>
              <p className="text-xs sm:text-sm text-[#C7DDD4]">
                {isBn ? meta.meaningBn : meta.meaningEn} · {meta.revelationType} ·{' '}
                {isBn ? toBengaliDigits(meta.totalAyahs) : meta.totalAyahs} {t.quran.ayahs} ·{' '}
                {isBn ? `পারা ${toBengaliDigits(meta.juzStart)}` : `Juz ${meta.juzStart}`}
              </p>
              {isOfflineCached && (
                <p className="inline-flex items-center gap-1.5 text-xs text-[#10B981]">
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>{isBn ? 'অফলাইনে সংরক্ষিত' : 'Cached offline on this device'}</span>
                </p>
              )}
              {readerMode === 'cards' && meta.number !== 1 && meta.number !== 9 && (
                <p className="pt-4 font-quran text-2xl text-white/95">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
              )}
            </div>
          </div>
        )}

        {/* Reader View Mode Switcher (Verse Cards vs Quran Book / Mushaf) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex w-full sm:w-auto items-center gap-1 rounded-xl bg-[var(--d360-surface-muted)] p-1"
            role="tablist"
            aria-label={isBn ? 'কুরআন পড়ার ধরন' : 'Quran reading mode'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={readerMode === 'cards'}
              data-testid="quran-cards-mode-btn"
              onClick={() => setReaderMode('cards')}
              className={`flex-1 sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-semibold transition-colors ${
                readerMode === 'cards'
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
              }`}
            >
              <LayoutList className="h-4 w-4" />
              <span>{isBn ? 'আয়াত কার্ড' : 'Verse Cards'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={readerMode === 'book'}
              data-testid="quran-book-mode-btn"
              onClick={() => setReaderMode('book')}
              className={`flex-1 sm:flex-none min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-semibold transition-colors ${
                readerMode === 'book'
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>{isBn ? 'কুরআন বই (মুসহাফ)' : 'Quran Book (Mushaf)'}</span>
            </button>
          </div>

          <p className="text-xs text-[var(--d360-text-muted)]">
            {isBn
              ? 'ব্যাকগ্রাউন্ড প্লে ও সূরা রিপিট সক্রিয়'
              : 'Background playback & Surah repeat supported'}
          </p>
        </div>

        {/* Audio Bar (Persistent Background Audio + 3-Mode Repeat) */}
        {loadedSurah && (
          <div className="d360-card rounded-2xl p-4 space-y-3" data-testid="quran-audio-bar">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Volume2 className="h-4 w-4 shrink-0 text-[var(--d360-emerald)]" />
                <div className="min-w-0 text-xs sm:text-sm">
                  <span className="font-semibold text-[var(--d360-text)]">
                    {isBn ? currentReciterInfo.nameBn : currentReciterInfo.nameEn}
                  </span>
                  <span className="text-[var(--d360-text-muted)]">
                    {' '}
                    · {isBn ? loadedSurah.nameBn : loadedSurah.nameEn}{' '}
                    {loadedSurah.number}:
                    {loadedSurah.ayahs[activeAyahIndexForSurah]?.numberInSurah ?? 1}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="quran-repeat-button"
                  aria-label={repeatLabel}
                  aria-pressed={audio.repeatMode !== 'off'}
                  onClick={audio.cycleRepeatMode}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors border ${
                    audio.repeatMode === 'surah'
                      ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                      : audio.repeatMode === 'ayah'
                        ? 'border-[var(--d360-gold)] bg-[var(--d360-gold-soft)] text-[var(--d360-gold)]'
                        : 'border-[var(--d360-border)] text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]'
                  }`}
                >
                  {audio.repeatMode === 'ayah' ? (
                    <Repeat1 className="h-4 w-4" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                  <span>{repeatLabel}</span>
                </button>

                <button
                  type="button"
                  aria-label="Previous Ayah"
                  disabled={activeAyahIndexForSurah === 0}
                  onClick={() =>
                    audio.playAyah(loadedSurah, Math.max(0, activeAyahIndexForSurah - 1))
                  }
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--d360-surface-muted)] disabled:opacity-40"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={isPlayingThisSurah ? 'Pause Recitation' : 'Play Recitation'}
                  onClick={handleTogglePlayPause}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]"
                >
                  {isBufferingThisSurah ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isPlayingThisSurah ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Next Ayah"
                  disabled={activeAyahIndexForSurah >= loadedSurah.ayahs.length - 1}
                  onClick={() =>
                    audio.playAyah(
                      loadedSurah,
                      Math.min(loadedSurah.ayahs.length - 1, activeAyahIndexForSurah + 1)
                    )
                  }
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--d360-surface-muted)] disabled:opacity-40"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--d360-surface-muted)]">
              <div
                className="h-full rounded-full bg-[var(--d360-emerald)] transition-all duration-150"
                style={{ width: `${Math.round(isThisSurahActive ? audio.audioProgress : 0)}%` }}
              />
            </div>

            {(isPlayingThisSurah || audio.repeatMode !== 'off') && (
              <p className="text-[11px] text-[var(--d360-text-muted)]">
                {isBn
                  ? 'অন্য ট্যাবে গেলেও বা স্ক্রিন লক থাকলেও তিলাওয়াত ব্যাকগ্রাউন্ডে চলতে থাকবে।'
                  : 'Recitation continues seamlessly in the background across tabs and lock screen.'}
              </p>
            )}

            {isThisSurahActive && audio.audioError && (
              <div
                role="alert"
                className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{audio.audioError}</span>
              </div>
            )}
          </div>
        )}

        {/* Skeleton Loader / Error State / Ayahs or Mushaf Book */}
        {loadingSurah && !loadedSurah ? (
          <div className="space-y-4" aria-busy="true">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="d360-card rounded-2xl p-6 space-y-4">
                <div className="d360-skeleton h-4 w-24 rounded" />
                <div className="d360-skeleton ml-auto h-8 w-4/5 rounded" />
                <div className="d360-skeleton h-4 w-full rounded" />
                <div className="d360-skeleton h-4 w-3/4 rounded" />
              </div>
            ))}
          </div>
        ) : surahError && !loadedSurah ? (
          <div className="d360-card rounded-2xl p-8 text-center space-y-4" role="alert">
            <AlertCircle className="mx-auto h-8 w-8 text-amber-600" />
            <p className="text-sm text-[var(--d360-text-secondary)]">{surahError}</p>
            <button
              type="button"
              onClick={() => void loadFullSurah(selectedSurahNum)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
            </button>
          </div>
        ) : loadedSurah ? (
          <>
            {loadingSurah && (
              <p className="flex items-center gap-2 text-xs text-[var(--d360-emerald)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {isBn
                  ? 'সম্পূর্ণ সূরা প্রামাণ্য ডেটাসেট থেকে লোড হচ্ছে...'
                  : 'Loading complete Surah from verified Quran dataset...'}
              </p>
            )}

            {readerMode === 'book' && activeMushafPage ? (
              <div className="space-y-4">
                {/* Authentic Mushaf Book Page */}
                <section
                  data-testid="quran-mushaf-page"
                  className="relative rounded-3xl border-2 border-[#064E3B]/35 dark:border-[#D4AF37]/40 bg-[#FCF8EE] dark:bg-[#0B1D17] p-3 sm:p-5 shadow-md"
                >
                  <div className="rounded-2xl border border-[#D4AF37]/55 p-4 sm:p-8 space-y-6">
                    {/* Mushaf Running Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3 text-xs font-semibold text-[#064E3B] dark:text-[#D4AF37]">
                      <span>
                        {isBn
                          ? `পারা ${toBengaliDigits(activeMushafPage.juzNumber)}`
                          : `Juz ${activeMushafPage.juzNumber}`}
                      </span>
                      <span className="font-quran text-lg sm:text-xl text-[#064E3B] dark:text-[#F6E3A6]">
                        {loadedSurah.nameArabic}
                      </span>
                      <span>
                        {activeMushafPage.isMushafPageNum
                          ? isBn
                            ? `পৃষ্ঠা ${toBengaliDigits(activeMushafPage.pageLabel)}`
                            : `Page ${activeMushafPage.pageLabel}`
                          : isBn
                            ? `পৃষ্ঠা ${toBengaliDigits(safeBookPageIndex + 1)} / ${toBengaliDigits(mushafPages.length)}`
                            : `Page ${safeBookPageIndex + 1} / ${mushafPages.length}`}
                      </span>
                    </div>

                    {/* Ornate Surah Cartouche & Bismillah on First Page */}
                    {safeBookPageIndex === 0 && (
                      <div className="text-center space-y-3">
                        <div className="inline-flex items-center gap-3 rounded-full border border-[#D4AF37]/60 bg-[#064E3B]/[0.07] dark:bg-[#D4AF37]/10 px-6 py-1.5">
                          <span className="text-[#D4AF37]">✦</span>
                          <span className="font-quran text-xl sm:text-2xl text-[#064E3B] dark:text-[#F6E3A6]">
                            {loadedSurah.nameArabic}
                          </span>
                          <span className="text-[#D4AF37]">✦</span>
                        </div>
                        {loadedSurah.number !== 1 && loadedSurah.number !== 9 && (
                          <p className="font-quran text-2xl sm:text-3xl text-[#1B1A15] dark:text-[#F4EFE0] pt-1">
                            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                          </p>
                        )}
                      </div>
                    )}

                    {/* Continuous Justified Uthmani RTL Mushaf Script */}
                    <div
                      dir="rtl"
                      className="font-quran text-justify leading-[2.45] text-[#191814] dark:text-[#F5F1E3] select-text"
                      style={{ fontSize: `${preferences.arabicFontSize}px` }}
                    >
                      {activeMushafPage.items.map(({ ayah, globalIdx }) => {
                        const isPlayingNow =
                          isThisSurahActive &&
                          (audio.isPlaying || audio.isBuffering) &&
                          globalIdx === audio.activeAyahIndex;
                        const isInspected = globalIdx === selectedBookAyahIndex;
                        return (
                          <span
                            key={`${loadedSurah.number}:${ayah.numberInSurah}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setSelectedBookAyahIndex(globalIdx);
                              onRecordRead(loadedSurah.number, ayah.numberInSurah);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedBookAyahIndex(globalIdx);
                                onRecordRead(loadedSurah.number, ayah.numberInSurah);
                              }
                            }}
                            className={`cursor-pointer rounded-md px-1 transition-colors ${
                              isPlayingNow
                                ? 'bg-[#064E3B]/18 dark:bg-[#10B981]/25 text-[#064E3B] dark:text-white'
                                : isInspected
                                  ? 'bg-[#D4AF37]/22 dark:bg-[#D4AF37]/20'
                                  : 'hover:bg-[#D4AF37]/12'
                            }`}
                          >
                            {ayah.arabic}{' '}
                            <span
                              className="inline-block mx-1 text-[#064E3B] dark:text-[#D4AF37] font-normal"
                              style={{ fontSize: `${Math.max(18, preferences.arabicFontSize - 6)}px` }}
                            >
                              ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
                            </span>{' '}
                          </span>
                        );
                      })}
                    </div>

                    {/* Mushaf Page Navigation Footer */}
                    <div className="flex items-center justify-between gap-2 border-t border-[#D4AF37]/40 pt-4">
                      <button
                        type="button"
                        disabled={safeBookPageIndex <= 0}
                        onClick={() => {
                          const prevPage = Math.max(0, safeBookPageIndex - 1);
                          setBookPageIndex(prevPage);
                          const firstItem = mushafPages[prevPage]?.items[0];
                          if (firstItem) setSelectedBookAyahIndex(firstItem.globalIdx);
                        }}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/30 dark:border-[#D4AF37]/40 px-3.5 text-xs sm:text-sm font-semibold text-[#064E3B] dark:text-[#F6E3A6] hover:bg-[#064E3B]/10 disabled:opacity-40 transition-colors"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>{isBn ? 'আগের পৃষ্ঠা' : 'Prev Page'}</span>
                      </button>

                      <span className="font-mono-tabular text-xs font-semibold text-[#5A5442] dark:text-[#C5BDA6]">
                        {isBn
                          ? `পৃষ্ঠা ${toBengaliDigits(safeBookPageIndex + 1)} / ${toBengaliDigits(mushafPages.length)}`
                          : `${safeBookPageIndex + 1} / ${mushafPages.length}`}
                      </span>

                      <button
                        type="button"
                        disabled={safeBookPageIndex >= mushafPages.length - 1}
                        onClick={() => {
                          const nextPage = Math.min(mushafPages.length - 1, safeBookPageIndex + 1);
                          setBookPageIndex(nextPage);
                          const firstItem = mushafPages[nextPage]?.items[0];
                          if (firstItem) setSelectedBookAyahIndex(firstItem.globalIdx);
                        }}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#064E3B]/30 dark:border-[#D4AF37]/40 px-3.5 text-xs sm:text-sm font-semibold text-[#064E3B] dark:text-[#F6E3A6] hover:bg-[#064E3B]/10 disabled:opacity-40 transition-colors"
                      >
                        <span>{isBn ? 'পরের পৃষ্ঠা' : 'Next Page'}</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Selected Ayah Translation & Quick Actions Dock */}
                {inspectedAyah && (
                  <div
                    data-testid="mushaf-selected-ayah"
                    className="d360-card rounded-2xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--d360-border-subtle)] pb-2.5">
                      <span className="text-xs font-semibold text-[var(--d360-emerald)]">
                        {isBn
                          ? `নির্বাচিত আয়াত — ${loadedSurah.nameBn} ${toBengaliDigits(loadedSurah.number)}:${toBengaliDigits(inspectedAyah.numberInSurah)}`
                          : `Selected Ayah — ${loadedSurah.nameEn} ${loadedSurah.number}:${inspectedAyah.numberInSurah}`}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              isThisSurahActive &&
                              audio.isPlaying &&
                              audio.activeAyahIndex === selectedBookAyahIndex
                            ) {
                              audio.togglePlayPause(loadedSurah, selectedBookAyahIndex);
                            } else {
                              audio.playAyah(loadedSurah, selectedBookAyahIndex);
                            }
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--d360-emerald-soft)] px-3 text-xs font-semibold text-[var(--d360-emerald)]"
                        >
                          {isThisSurahActive &&
                          audio.isPlaying &&
                          audio.activeAyahIndex === selectedBookAyahIndex ? (
                            <>
                              <Pause className="h-3.5 w-3.5" />
                              <span>{t.quran.pause}</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5" />
                              <span>{t.quran.listen}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyAyah(
                              loadedSurah,
                              inspectedAyah.numberInSurah,
                              inspectedAyah.arabic,
                              inspectedAyah.bengali,
                              inspectedAyah.english
                            )
                          }
                          aria-label="Copy selected Ayah"
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]"
                        >
                          {copiedKey === `${loadedSurah.number}:${inspectedAyah.numberInSurah}` ? (
                            <Check className="h-4 w-4 text-[var(--d360-emerald)]" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark(`${loadedSurah.number}:${inspectedAyah.numberInSurah}`)
                          }
                          aria-label="Bookmark selected Ayah"
                          className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg ${
                            quranBookmarks.includes(
                              `${loadedSurah.number}:${inspectedAyah.numberInSurah}`
                            )
                              ? 'text-[var(--d360-gold)] bg-[var(--d360-gold-soft)]'
                              : 'text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]'
                          }`}
                        >
                          {quranBookmarks.includes(
                            `${loadedSurah.number}:${inspectedAyah.numberInSurah}`
                          ) ? (
                            <BookmarkCheck className="h-4 w-4" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {inspectedAyah.bengali && (
                      <p className="font-bengali text-sm sm:text-base leading-relaxed text-[var(--d360-text)]">
                        {inspectedAyah.bengali}
                      </p>
                    )}
                    {preferences.showEnglishTranslation && inspectedAyah.english && (
                      <p className="text-xs sm:text-sm leading-relaxed text-[var(--d360-text-secondary)]">
                        {inspectedAyah.english}
                      </p>
                    )}
                    <p className="text-[11px] text-[var(--d360-text-muted)]">
                      {isBn
                        ? 'অনুবাদ দেখতে বা তিলাওয়াত শুনতে বইয়ের যেকোনো আয়াতে ট্যাপ করুন।'
                        : 'Tap any verse on the Mushaf page to inspect its translation or play its audio.'}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {loadedSurah.ayahs.map((ayah, idx) => {
                  const key = `${loadedSurah.number}:${ayah.numberInSurah}`;
                  const isBookmarked = quranBookmarks.includes(key);
                  const isCurrentPlaying =
                    isThisSurahActive &&
                    (audio.isPlaying || audio.isBuffering) &&
                    idx === audio.activeAyahIndex;

                  return (
                    <article
                      key={key}
                      ref={(el) => {
                        ayahRefs.current[idx] = el;
                      }}
                      className={`d360-card rounded-2xl p-5 sm:p-7 space-y-5 transition-colors ${
                        isCurrentPlaying
                          ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)]/35'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-[var(--d360-border-subtle)] pb-3">
                        <span className="font-mono-tabular text-xs font-semibold text-[var(--d360-gold)]">
                          {loadedSurah.number}:{ayah.numberInSurah}
                          {ayah.juz
                            ? ` · ${isBn ? `পারা ${toBengaliDigits(ayah.juz)}` : `Juz ${ayah.juz}`}`
                            : ''}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (isCurrentPlaying && audio.isPlaying) {
                                audio.togglePlayPause(loadedSurah, idx);
                              } else {
                                audio.playAyah(loadedSurah, idx);
                              }
                            }}
                            aria-label={
                              isCurrentPlaying && audio.isPlaying
                                ? `Pause Ayah ${key}`
                                : `Play Ayah ${key}`
                            }
                            className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg transition-colors ${
                              isCurrentPlaying
                                ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                                : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)] hover:bg-[var(--d360-surface-muted)]'
                            }`}
                          >
                            {isCurrentPlaying && audio.isBuffering ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : isCurrentPlaying && audio.isPlaying ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyAyah(
                                loadedSurah,
                                ayah.numberInSurah,
                                ayah.arabic,
                                ayah.bengali,
                                ayah.english
                              )
                            }
                            aria-label={`Copy Ayah ${key}`}
                            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)] hover:bg-[var(--d360-surface-muted)] transition-colors"
                          >
                            {copiedKey === key ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[var(--d360-emerald)]" />
                                <span>{t.quran.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">{t.quran.copy}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(key)}
                            aria-pressed={isBookmarked}
                            aria-label={
                              isBookmarked ? `Remove bookmark ${key}` : `Bookmark Ayah ${key}`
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
                            <span className="hidden sm:inline">
                              {isBookmarked ? t.quran.bookmarkedState : t.quran.bookmark}
                            </span>
                          </button>
                        </div>
                      </div>

                      <p
                        className="font-quran text-right leading-[2.25] text-[var(--d360-text)]"
                        style={{ fontSize: `${preferences.arabicFontSize}px` }}
                      >
                        {ayah.arabic}
                      </p>

                      {preferences.showTransliteration && ayah.transliteration && (
                        <p className="text-sm italic text-[var(--d360-text-muted)] leading-relaxed">
                          {ayah.transliteration}
                        </p>
                      )}

                      {preferences.showBengaliTranslation && ayah.bengali && (
                        <p className="font-bengali text-[15px] sm:text-base leading-relaxed text-[var(--d360-text)]">
                          {ayah.bengali}
                        </p>
                      )}

                      {preferences.showEnglishTranslation && ayah.english && (
                        <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--d360-text-secondary)]">
                          {ayah.english}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <footer className="rounded-xl border border-[var(--d360-border-subtle)] bg-[var(--d360-surface-muted)] px-4 py-3 text-xs text-[var(--d360-text-muted)]">
              <p>
                {loadedSurah.sourceAttribution ??
                  `${QURAN_DATASET_META.arabicSource} · ${QURAN_DATASET_META.englishSource} · ${QURAN_DATASET_META.bengaliSource}`}
              </p>
            </footer>
          </>
        ) : null}
      </div>
    );
  }

  // --- SURAH / JUZ / KHATAM DIRECTORY VIEW ---
  const lastReadMeta = lastReadQuran
    ? ALL_SURAH_META.find((s) => s.number === lastReadQuran.surahNumber)
    : null;

  return (
    <div className="space-y-6" data-testid="quran-directory">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.quran.title}</h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
            {isBn
              ? 'সম্পূর্ণ ১১৪ সূরা, ৩০ পারা, উসমানী আরবি, বাংলা ও ইংরেজি অনুবাদ এবং খতম ট্র্যাকার'
              : 'Complete 114 Surahs, 30 Juz, Tanzil Uthmani Arabic, English & Bengali translations, audio & Khatam tracker'}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl bg-[var(--d360-surface-muted)] p-1"
          role="tablist"
        >
          {(
            [
              ['surahs', isBn ? '১১৪ সূরা' : '114 Surahs'],
              ['juz', isBn ? '৩০ পারা' : '30 Juz'],
              ['khatam', isBn ? 'খতম ও হিফজ' : 'Khatam & Hifz'],
            ] as Array<[DirectoryTab, string]>
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={directoryTab === tabId}
              onClick={() => setDirectoryTab(tabId)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                directoryTab === tabId
                  ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                  : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Resume Last Read Card */}
      {lastReadMeta && lastReadQuran && (
        <button
          type="button"
          onClick={() => handleOpenSurahNumber(lastReadMeta.number)}
          className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#064E3B] to-[#071C18] p-5 text-left text-white flex items-center justify-between gap-4 hover:opacity-95 transition-opacity"
        >
          <IslamicLatticePattern className="absolute inset-0 text-[#D4AF37]/[0.06]" />
          <div className="relative z-10 space-y-1">
            <span className="text-xs font-medium text-[#D4AF37]">{t.quran.continueReading}</span>
            <p className="text-lg font-bold">
              {isBn ? lastReadMeta.nameBn : lastReadMeta.nameEn}
            </p>
            <p className="text-xs text-[#C7DDD4]">
              {isBn ? lastReadMeta.meaningBn : lastReadMeta.meaningEn} · {lastReadMeta.number}:
              {lastReadQuran.ayahNumber}
            </p>
          </div>
          <span className="relative z-10 font-quran text-2xl sm:text-3xl text-[#D4AF37] shrink-0">
            {lastReadMeta.nameArabic}
          </span>
        </button>
      )}

      {directoryTab === 'surahs' && (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--d360-text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.quran.searchPlaceholder}
                aria-label={t.quran.searchPlaceholder}
                className="w-full min-h-[46px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] pl-10 pr-4 text-sm text-[var(--d360-text)] placeholder:text-[var(--d360-text-muted)]"
              />
            </div>

            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[var(--d360-surface-muted)] overflow-x-auto"
              role="tablist"
              aria-label="Surah category filters"
            >
              {(
                [
                  ['all', t.quran.all],
                  ['Makki', t.quran.makki],
                  ['Madani', t.quran.madani],
                  ['bookmarked', t.quran.bookmarked],
                  ['offline', isBn ? 'অফলাইন' : 'Offline'],
                ] as Array<[SurahFilter, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filter === id}
                  onClick={() => setFilter(id)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    filter === id
                      ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                      : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredSurahs.length === 0 ? (
            <div className="d360-card rounded-2xl p-10 text-center text-sm text-[var(--d360-text-muted)]">
              {t.quran.emptySearch}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredSurahs.map((surah) => {
                const isOfflineReady =
                  bundledSurahNumbers.has(surah.number) || cachedSurahNums.includes(surah.number);
                const isHifz = memorizedSurahs.includes(surah.number);
                return (
                  <button
                    key={surah.number}
                    type="button"
                    onClick={() => handleOpenSurahNumber(surah.number)}
                    className="d360-card group min-h-[82px] rounded-2xl p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:border-[var(--d360-emerald)]/60 transition-all"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--d360-emerald-soft)] font-mono-tabular text-sm font-bold text-[var(--d360-emerald)]">
                        {isBn ? toBengaliDigits(surah.number) : surah.number}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-base truncate group-hover:text-[var(--d360-emerald)] transition-colors">
                          {isBn ? surah.nameBn : surah.nameEn}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--d360-text-muted)] truncate">
                          {isBn ? surah.meaningBn : surah.meaningEn} · {surah.revelationType} ·{' '}
                          {isBn ? toBengaliDigits(surah.totalAyahs) : surah.totalAyahs}{' '}
                          {t.quran.ayahs}
                          {isOfflineReady ? (isBn ? ' · অফলাইন' : ' · Offline') : ''}
                          {isHifz ? (isBn ? ' · হিফজ' : ' · Hifz') : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-quran text-xl sm:text-2xl text-[var(--d360-gold)] shrink-0">
                      {surah.nameArabic.replace('سُورَةُ ', '')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {directoryTab === 'juz' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {JUZ_NAMES.map((juz) => {
            const startSurah = ALL_SURAH_META.find((s) => s.number === juz.startSurah);
            const completed = khatamCompletedJuz.includes(juz.number);
            return (
              <div
                key={juz.number}
                className="d360-card rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono-tabular text-xs font-semibold text-[var(--d360-gold)]">
                      {isBn ? `পারা ${toBengaliDigits(juz.number)}` : `Juz ${juz.number}`}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[var(--d360-text)]">
                      {juz.nameEn}
                    </p>
                    {startSurah && (
                      <p className="mt-0.5 text-xs text-[var(--d360-text-muted)]">
                        {isBn ? startSurah.nameBn : startSurah.nameEn} ({juz.startSurah}:
                        {juz.startAyah})
                      </p>
                    )}
                  </div>
                  <span className="font-quran text-xl text-[var(--d360-emerald)]">
                    {juz.nameAr}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--d360-border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleOpenSurahNumber(juz.startSurah)}
                    className="text-xs font-semibold text-[var(--d360-emerald)] hover:underline"
                  >
                    {isBn ? 'পড়া শুরু করুন' : 'Open Juz'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleKhatamJuz(juz.number)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      completed
                        ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                        : 'border border-[var(--d360-border)] text-[var(--d360-text-secondary)]'
                    }`}
                  >
                    {completed ? (isBn ? 'সম্পন্ন' : 'Completed') : (isBn ? 'চিহ্নিত করুন' : 'Mark Done')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {directoryTab === 'khatam' && (
        <div className="space-y-6">
          <section className="d360-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--d360-text)]">
                  {isBn ? 'কুরআন খতম প্ল্যানার (৩০ পারা)' : 'Quran Khatam Planner (30 Juz)'}
                </h2>
                <p className="mt-1 text-xs text-[var(--d360-text-secondary)]">
                  {isBn
                    ? 'আপনার লক্ষ্য দিন নির্বাচন করুন এবং সম্পন্ন পারাগুলো চিহ্নিত করুন।'
                    : 'Choose your completion target and mark each Juz as you finish it.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {[15, 30, 60, 90].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setKhatamTargetDays(days)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      khatamTargetDays === days
                        ? 'bg-[var(--d360-emerald)] text-white'
                        : 'border border-[var(--d360-border)] text-[var(--d360-text-secondary)]'
                    }`}
                  >
                    {isBn ? `${toBengaliDigits(days)} দিন` : `${days}d`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[var(--d360-surface-muted)] p-3.5">
                <p className="text-xs text-[var(--d360-text-muted)]">
                  {isBn ? 'সম্পন্ন পারা' : 'Juz Completed'}
                </p>
                <p className="mt-1 font-mono-tabular text-xl font-bold text-[var(--d360-emerald)]">
                  {khatamCompletedJuz.length}/30
                </p>
              </div>
              <div className="rounded-xl bg-[var(--d360-surface-muted)] p-3.5">
                <p className="text-xs text-[var(--d360-text-muted)]">
                  {isBn ? 'দৈনিক লক্ষ্য (পৃষ্ঠা)' : 'Daily Target (Pages)'}
                </p>
                <p className="mt-1 font-mono-tabular text-xl font-bold text-[var(--d360-text)]">
                  {khatamPlan.pagesPerDay}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--d360-surface-muted)] p-3.5">
                <p className="text-xs text-[var(--d360-text-muted)]">
                  {isBn ? 'অগ্রগতি' : 'Progress'}
                </p>
                <p className="mt-1 font-mono-tabular text-xl font-bold text-[var(--d360-gold)]">
                  {khatamPlan.percentComplete}%
                </p>
              </div>
              <div className="rounded-xl bg-[var(--d360-surface-muted)] p-3.5">
                <p className="text-xs text-[var(--d360-text-muted)]">
                  {isBn ? 'মুখস্থ সূরা (হিফজ)' : 'Memorized Surahs'}
                </p>
                <p className="mt-1 font-mono-tabular text-xl font-bold text-[var(--d360-text)]">
                  {memorizedSurahs.length}/114
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-2">
              {Array.from({ length: 30 }, (_, idx) => idx + 1).map((juzNum) => {
                const done = khatamCompletedJuz.includes(juzNum);
                return (
                  <button
                    key={juzNum}
                    type="button"
                    onClick={() => onToggleKhatamJuz(juzNum)}
                    aria-pressed={done}
                    className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold transition-colors ${
                      done
                        ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald)] text-white'
                        : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:border-[var(--d360-emerald)]'
                    }`}
                  >
                    {isBn ? toBengaliDigits(juzNum) : juzNum}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="d360-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BookOpenCheck className="h-5 w-5 text-[var(--d360-emerald)] shrink-0" />
              <p className="text-xs text-[var(--d360-text-secondary)]">
                {isBn
                  ? `সূত্র: ${QURAN_DATASET_META.arabicSource} · ${QURAN_DATASET_META.bengaliSource} · মোট ${toBengaliDigits(QURAN_DATASET_META.totalAyahs)} আয়াত।`
                  : `Source: ${QURAN_DATASET_META.arabicSource} · ${QURAN_DATASET_META.englishSource} · ${QURAN_DATASET_META.totalAyahs} verified ayahs.`}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
