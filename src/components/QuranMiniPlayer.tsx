import { Loader2, Pause, Play, Repeat, Repeat1, SkipForward, Volume2, X } from 'lucide-react';
import { useQuranAudio } from '../context/QuranAudioContext';
import type { Language } from '../types';
import { toBengaliDigits } from '../utils/islamicMath';

interface QuranMiniPlayerProps {
  language: Language;
  hidden: boolean;
  onOpenSurah: (surahNumber: number) => void;
}

export function QuranMiniPlayer({ language, hidden, onOpenSurah }: QuranMiniPlayerProps) {
  const {
    activeSurah,
    activeAyahIndex,
    repeatMode,
    isPlaying,
    isBuffering,
    audioProgress,
    togglePlayPause,
    playNext,
    cycleRepeatMode,
    stop,
  } = useQuranAudio();

  if (hidden || !activeSurah) return null;

  const isBn = language === 'bn';
  const currentAyahNum = activeSurah.ayahs[activeAyahIndex]?.numberInSurah ?? 1;

  return (
    <div
      data-testid="quran-mini-player"
      className="fixed bottom-[4.75rem] lg:bottom-5 left-3 right-3 lg:left-72 lg:right-6 z-40 mx-auto max-w-2xl"
    >
      <div className="d360-card rounded-2xl border border-[var(--d360-emerald)]/35 shadow-xl overflow-hidden backdrop-blur-md">
        <div className="h-1 w-full bg-[var(--d360-surface-muted)]">
          <div
            className="h-full bg-[var(--d360-emerald)] transition-[width] duration-200"
            style={{ width: `${audioProgress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => onOpenSurah(activeSurah.number)}
            className="flex items-center gap-2.5 min-w-0 text-left group"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]">
              <Volume2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold truncate group-hover:text-[var(--d360-emerald)]">
                {isBn ? activeSurah.nameBn : activeSurah.nameEn}
              </p>
              <p className="text-[11px] text-[var(--d360-text-muted)] truncate">
                {isBn
                  ? `আয়াত ${toBengaliDigits(currentAyahNum)}/${toBengaliDigits(activeSurah.totalAyahs)}`
                  : `Ayah ${currentAyahNum}/${activeSurah.totalAyahs}`}
                {repeatMode === 'surah'
                  ? isBn
                    ? ' · সূরা রিপিট'
                    : ' · Repeat Surah'
                  : repeatMode === 'ayah'
                    ? isBn
                      ? ' · আয়াত রিপিট'
                      : ' · Repeat Ayah'
                    : ''}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={isBn ? 'রিপিট মোড পরিবর্তন' : 'Cycle repeat mode'}
              className={`h-9 w-9 flex items-center justify-center rounded-xl transition-colors ${
                repeatMode !== 'off'
                  ? 'bg-[var(--d360-gold-soft)] text-[var(--d360-gold)]'
                  : 'text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]'
              }`}
            >
              {repeatMode === 'ayah' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="h-9 w-9 flex items-center justify-center rounded-xl bg-[#064E3B] text-white hover:bg-[#053E2F]"
            >
              {isBuffering ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={playNext}
              aria-label="Next Ayah"
              className="h-9 w-9 flex items-center justify-center rounded-xl text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={stop}
              aria-label="Stop playback"
              className="h-9 w-9 flex items-center justify-center rounded-xl text-[var(--d360-text-muted)] hover:text-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
