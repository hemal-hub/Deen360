import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Loader2,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { getText } from '../data/i18n';
import { QURAN_SURAHS } from '../data/quranData';
import type { DeenAppState, QuranSurah, UserPreferences } from '../types';
import { toBengaliDigits } from '../utils/islamicMath';
import {
  getDirectQuranAudioUrl,
  getProxyQuranAudioUrl,
  QURAN_RECITERS,
} from '../utils/quranAudio';
import type { ReciterId } from '../utils/quranAudio';
import { IslamicLatticePattern } from './IslamicMotifs';

interface QuranReaderProps {
  state: DeenAppState;
  initialSurahNumber: number | null;
  onClearInitialSurah: () => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onToggleBookmark: (key: string) => void;
  onRecordRead: (surahNumber: number, ayahNumber: number) => void;
}

type SurahFilter = 'all' | 'Makki' | 'Madani' | 'bookmarked';

export function QuranReader({
  state,
  initialSurahNumber,
  onClearInitialSurah,
  onUpdatePreferences,
  onToggleBookmark,
  onRecordRead,
}: QuranReaderProps) {
  const { preferences, quranBookmarks, lastReadQuran } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [selectedSurahNum, setSelectedSurahNum] = useState<number | null>(initialSurahNumber);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [showDisplayControls, setShowDisplayControls] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Real HTML5 Audio Recitation State
  const [reciter, setReciter] = useState<ReciterId>('alafasy');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [activeAyahIndex, setActiveAyahIndex] = useState<number>(0);
  const [audioProgress, setAudioProgress] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRequestIdRef = useRef<number>(0);
  const ayahRefs = useRef<Record<number, HTMLElement | null>>({});

  const activeSurah: QuranSurah | null = useMemo(
    () => QURAN_SURAHS.find((s) => s.number === selectedSurahNum) ?? null,
    [selectedSurahNum]
  );

  const stopAudio = useCallback(() => {
    playRequestIdRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.oncanplay = null;
      audio.ontimeupdate = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setAudioProgress(0);
  }, []);

  useEffect(() => {
    if (initialSurahNumber !== null) {
      stopAudio();
      setSelectedSurahNum(initialSurahNumber);
      setActiveAyahIndex(0);
      setAudioError(null);
      onClearInitialSurah();
    }
  }, [initialSurahNumber, onClearInitialSurah, stopAudio]);

  // Cleanup audio on unmount or Surah exit
  useEffect(() => {
    return () => {
      playRequestIdRef.current += 1;
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const playAyahAt = useCallback(
    (surah: QuranSurah, index: number, reciterId: ReciterId = reciter, useFallback = false) => {
      const ayah = surah.ayahs[index];
      if (!ayah) {
        stopAudio();
        return;
      }

      const requestId = ++playRequestIdRef.current;
      setAudioError(null);
      setActiveAyahIndex(index);
      setIsBuffering(true);
      setAudioProgress(0);
      onRecordRead(surah.number, ayah.numberInSurah);

      // Scroll active ayah card gently into view
      const node = ayahRefs.current[index];
      if (node) {
        node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.setAttribute('playsinline', 'true');
      }
      const audio = audioRef.current;

      // Primary: Direct HTTPS CDN (native 206 streaming on Android/iOS); Fallback: Same-origin proxy
      const primaryUrl = getDirectQuranAudioUrl(reciterId, surah.number, ayah.numberInSurah);
      const fallbackUrl = getProxyQuranAudioUrl(reciterId, surah.number, ayah.numberInSurah);
      const url = useFallback ? fallbackUrl : primaryUrl;

      audio.oncanplay = null;
      audio.ontimeupdate = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = url;
      audio.preload = 'auto';

      audio.onplaying = () => {
        if (playRequestIdRef.current !== requestId) return;
        setIsPlaying(true);
        setIsBuffering(false);
        setAudioError(null);
      };

      audio.oncanplay = () => {
        if (playRequestIdRef.current !== requestId) return;
        setIsBuffering(false);
      };

      audio.ontimeupdate = () => {
        if (playRequestIdRef.current !== requestId) return;
        if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
          setAudioProgress(Math.min(1, audio.currentTime / audio.duration));
        }
      };

      audio.onended = () => {
        if (playRequestIdRef.current !== requestId) return;
        if (index + 1 < surah.ayahs.length) {
          playAyahAt(surah, index + 1, reciterId, useFallback);
        } else {
          setIsPlaying(false);
          setIsBuffering(false);
          setAudioProgress(0);
        }
      };

      audio.onerror = () => {
        if (playRequestIdRef.current !== requestId) return;
        if (!useFallback) {
          playAyahAt(surah, index, reciterId, true);
          return;
        }
        setIsBuffering(false);
        setIsPlaying(false);
        setAudioError(
          isBn
            ? 'তিলাওয়াত অডিও লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
            : 'Unable to load recitation audio. Please check your connection and try again.'
        );
      };

      // Invoke play() synchronously within the user gesture handler for Android Chrome / iOS Safari
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (playRequestIdRef.current !== requestId) return;
            setIsPlaying(true);
            setIsBuffering(false);
          })
          .catch((err: unknown) => {
            if (playRequestIdRef.current !== requestId) return;
            const errName = err instanceof DOMException ? err.name : (err as Error)?.name ?? '';
            // Ignore AbortError caused by quickly switching ayahs
            if (errName === 'AbortError') return;

            if (!useFallback && errName !== 'NotAllowedError') {
              playAyahAt(surah, index, reciterId, true);
              return;
            }

            setIsBuffering(false);
            setIsPlaying(false);
            if (errName === 'NotAllowedError') {
              setAudioError(
                isBn
                  ? 'অডিও চালু করতে প্লে বাটনে আবার ট্যাপ করুন।'
                  : 'Please tap Play once more to start audio playback.'
              );
            } else {
              setAudioError(
                isBn
                  ? 'অডিও চালু করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
                  : 'Could not start audio playback. Please check your connection and try again.'
              );
            }
          });
      }
    },
    [isBn, onRecordRead, reciter, stopAudio]
  );

  const handleTogglePlayPause = () => {
    if (!activeSurah) return;
    const audio = audioRef.current;

    if (isPlaying && audio) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    if (audio && audio.src && !audio.ended && audio.currentTime > 0 && !audioError) {
      const p = audio.play();
      if (p !== undefined) {
        p.then(() => setIsPlaying(true)).catch(() =>
          playAyahAt(activeSurah, activeAyahIndex, reciter)
        );
      }
      return;
    }

    playAyahAt(activeSurah, activeAyahIndex, reciter);
  };

  const handleReciterChange = (nextReciter: ReciterId) => {
    setReciter(nextReciter);
    if (isPlaying && activeSurah) {
      playAyahAt(activeSurah, activeAyahIndex, nextReciter);
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QURAN_SURAHS.filter((surah) => {
      if (filter === 'Makki' && surah.revelationType !== 'Makki') return false;
      if (filter === 'Madani' && surah.revelationType !== 'Madani') return false;
      if (filter === 'bookmarked') {
        const hasBookmark = quranBookmarks.some((bk) => bk.startsWith(`${surah.number}:`));
        if (!hasBookmark) return false;
      }
      if (!q) return true;
      return (
        surah.nameEn.toLowerCase().includes(q) ||
        surah.nameBn.toLowerCase().includes(q) ||
        surah.meaningEn.toLowerCase().includes(q) ||
        surah.meaningBn.toLowerCase().includes(q) ||
        String(surah.number) === q
      );
    });
  }, [searchQuery, filter, quranBookmarks]);

  const handleOpenSurah = (surah: QuranSurah) => {
    stopAudio();
    setAudioError(null);
    setSelectedSurahNum(surah.number);
    setActiveAyahIndex(0);
    onRecordRead(surah.number, surah.ayahs[0]?.numberInSurah ?? 1);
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

  // --- IMMERSIVE SURAH READER VIEW ---
  if (activeSurah) {
    const currentReciterInfo =
      QURAN_RECITERS.find((r) => r.id === reciter) ?? QURAN_RECITERS[0];

    return (
      <div className="space-y-6" data-testid="quran-surah-reader">
        {/* Top Reader Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              setAudioError(null);
              setSelectedSurahNum(null);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-sm font-medium hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.quran.backToSurahs}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlayPause}
              data-testid="quran-play-button"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-4 text-sm font-semibold text-white transition-colors"
            >
              {isBuffering ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>
                {isBuffering
                  ? isBn
                    ? 'লোড হচ্ছে...'
                    : 'Loading...'
                  : isPlaying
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

        {/* Collapsible Typography & Translation Controls */}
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
                max={40}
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
                value={reciter}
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

        {/* Ceremonial Surah Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#044936] via-[#033225] to-[#021C14] px-6 py-8 text-center text-white">
          <IslamicLatticePattern className="absolute inset-0 text-[#E5C16F]/[0.07]" />
          <div className="relative z-10 space-y-2">
            <p className="font-arabic text-3xl sm:text-4xl text-[#E8C574]">
              {activeSurah.nameArabic}
            </p>
            <h1 className="text-2xl font-bold tracking-tight">
              {isBn ? activeSurah.nameBn : activeSurah.nameEn}
            </h1>
            <p className="text-xs sm:text-sm text-[#C7DDD4]">
              {isBn ? activeSurah.meaningBn : activeSurah.meaningEn} ·{' '}
              {activeSurah.revelationType} ·{' '}
              {isBn ? toBengaliDigits(activeSurah.totalAyahs) : activeSurah.totalAyahs}{' '}
              {t.quran.ayahs}
            </p>
            {activeSurah.isExcerpt && (
              <p className="pt-1 text-xs text-[#E8C574]">{t.quran.excerptNote}</p>
            )}
            {activeSurah.number !== 1 && (
              <p className="pt-4 font-arabic text-2xl text-white/95">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
            )}
          </div>
        </div>

        {/* Dedicated Audio Recitation Player Bar */}
        <div
          className="d360-card rounded-2xl p-4 space-y-3"
          data-testid="quran-audio-bar"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Volume2 className="h-4 w-4 shrink-0 text-[var(--d360-emerald)]" />
              <div className="min-w-0 text-xs sm:text-sm">
                <span className="font-semibold text-[var(--d360-text)]">
                  {isBn ? currentReciterInfo.nameBn : currentReciterInfo.nameEn}
                </span>
                <span className="text-[var(--d360-text-muted)]">
                  {' '}
                  · {isBn ? activeSurah.nameBn : activeSurah.nameEn}{' '}
                  {activeSurah.number}:{activeSurah.ayahs[activeAyahIndex]?.numberInSurah}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous Ayah"
                disabled={activeAyahIndex === 0}
                onClick={() => void playAyahAt(activeSurah, Math.max(0, activeAyahIndex - 1))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--d360-surface-muted)] disabled:opacity-40"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Pause Recitation' : 'Play Recitation'}
                onClick={handleTogglePlayPause}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]"
              >
                {isBuffering ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                aria-label="Next Ayah"
                disabled={activeAyahIndex >= activeSurah.ayahs.length - 1}
                onClick={() =>
                  void playAyahAt(
                    activeSurah,
                    Math.min(activeSurah.ayahs.length - 1, activeAyahIndex + 1)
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
              style={{ width: `${Math.round(audioProgress * 100)}%` }}
            />
          </div>

          {audioError && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{audioError}</span>
            </div>
          )}
        </div>

        {/* Ayahs List */}
        <div className="space-y-4">
          {activeSurah.ayahs.map((ayah, idx) => {
            const key = `${activeSurah.number}:${ayah.numberInSurah}`;
            const isBookmarked = quranBookmarks.includes(key);
            const isCurrentPlaying = (isPlaying || isBuffering) && idx === activeAyahIndex;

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
                {/* Ayah Meta Header */}
                <div className="flex items-center justify-between gap-3 border-b border-[var(--d360-border-subtle)] pb-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[var(--d360-gold)]">
                    {activeSurah.number}:{ayah.numberInSurah}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isCurrentPlaying && isPlaying) {
                          handleTogglePlayPause();
                        } else {
                          void playAyahAt(activeSurah, idx);
                        }
                      }}
                      aria-label={
                        isCurrentPlaying && isPlaying
                          ? `Pause Ayah ${key}`
                          : `Play Ayah ${key}`
                      }
                      className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg transition-colors ${
                        isCurrentPlaying
                          ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                          : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)] hover:bg-[var(--d360-surface-muted)]'
                      }`}
                    >
                      {isCurrentPlaying && isBuffering ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isCurrentPlaying && isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyAyah(
                          activeSurah,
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
                      aria-label={isBookmarked ? `Remove bookmark ${key}` : `Bookmark Ayah ${key}`}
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

                {/* Arabic Script */}
                <p
                  className="font-arabic text-right leading-[2.2] text-[var(--d360-text)]"
                  style={{ fontSize: `${preferences.arabicFontSize}px` }}
                >
                  {ayah.arabic}
                </p>

                {/* Transliteration */}
                {preferences.showTransliteration && (
                  <p className="text-sm italic text-[var(--d360-text-muted)] leading-relaxed">
                    {ayah.transliteration}
                  </p>
                )}

                {/* Bengali Translation */}
                {preferences.showBengaliTranslation && (
                  <p className="font-bengali text-[15px] sm:text-base leading-relaxed text-[var(--d360-text)]">
                    {ayah.bengali}
                  </p>
                )}

                {/* English Translation */}
                {preferences.showEnglishTranslation && (
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--d360-text-secondary)]">
                    {ayah.english}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // --- SURAH DIRECTORY VIEW ---
  const lastReadSurah = lastReadQuran
    ? QURAN_SURAHS.find((s) => s.number === lastReadQuran.surahNumber)
    : null;

  return (
    <div className="space-y-6" data-testid="quran-directory">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.quran.title}</h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.quran.subtitle}</p>
      </div>

      {/* Resume Last Read Card */}
      {lastReadSurah && lastReadQuran && (
        <button
          type="button"
          onClick={() => handleOpenSurah(lastReadSurah)}
          className="w-full relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#044F3A] to-[#033225] p-5 text-left text-white flex items-center justify-between gap-4 hover:opacity-95 transition-opacity"
        >
          <IslamicLatticePattern className="absolute inset-0 text-[#E8C574]/[0.06]" />
          <div className="relative z-10 space-y-1">
            <span className="text-xs font-medium text-[#E8C574]">{t.quran.continueReading}</span>
            <p className="text-lg font-bold">
              {isBn ? lastReadSurah.nameBn : lastReadSurah.nameEn}
            </p>
            <p className="text-xs text-[#C7DDD4]">
              {isBn ? lastReadSurah.meaningBn : lastReadSurah.meaningEn} ·{' '}
              {lastReadSurah.number}:{lastReadQuran.ayahNumber}
            </p>
          </div>
          <span className="relative z-10 font-arabic text-2xl sm:text-3xl text-[#E8C574] shrink-0">
            {lastReadSurah.nameArabic}
          </span>
        </button>
      )}

      {/* Search & Filter Controls */}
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

      {/* Surah Grid */}
      {filteredSurahs.length === 0 ? (
        <div className="d360-card rounded-2xl p-10 text-center text-sm text-[var(--d360-text-muted)]">
          {t.quran.emptySearch}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredSurahs.map((surah) => (
            <button
              key={surah.number}
              type="button"
              onClick={() => handleOpenSurah(surah)}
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
                  </p>
                </div>
              </div>
              <span className="font-arabic text-xl sm:text-2xl text-[var(--d360-gold)] shrink-0">
                {surah.nameArabic.replace('سُورَةُ ', '')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
