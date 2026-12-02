import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type { Language, QuranSurah } from '../types';
import {
  getDirectQuranAudioUrl,
  getProxyQuranAudioUrl,
  QURAN_RECITERS,
} from '../utils/quranAudio';
import type { ReciterId } from '../utils/quranAudio';

export type QuranRepeatMode = 'off' | 'surah' | 'ayah';

interface QuranAudioContextValue {
  activeSurah: QuranSurah | null;
  activeAyahIndex: number;
  reciter: ReciterId;
  repeatMode: QuranRepeatMode;
  isPlaying: boolean;
  isBuffering: boolean;
  audioProgress: number;
  audioError: string | null;
  playAyah: (surah: QuranSurah, index: number, reciterOverride?: ReciterId) => void;
  togglePlayPause: (fallbackSurah?: QuranSurah | null, fallbackIndex?: number) => void;
  playNext: () => void;
  playPrev: () => void;
  stop: () => void;
  setReciter: (nextReciter: ReciterId) => void;
  cycleRepeatMode: () => void;
  clearError: () => void;
}

const QuranAudioContext = createContext<QuranAudioContextValue | null>(null);

interface QuranAudioProviderProps {
  language: Language;
  onRecordRead: (surahNumber: number, ayahNumber: number) => void;
  children: ReactNode;
}

export function QuranAudioProvider({
  language,
  onRecordRead,
  children,
}: QuranAudioProviderProps) {
  const isBn = language === 'bn';
  const [activeSurah, setActiveSurah] = useState<QuranSurah | null>(null);
  const [activeAyahIndex, setActiveAyahIndex] = useState<number>(0);
  const [reciter, setReciterState] = useState<ReciterId>('alafasy');
  const [repeatMode, setRepeatMode] = useState<QuranRepeatMode>('off');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prefetchRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef<number>(0);
  const activeSurahRef = useRef<QuranSurah | null>(null);
  const activeIndexRef = useRef<number>(0);
  const reciterRef = useRef<ReciterId>('alafasy');
  const repeatModeRef = useRef<QuranRepeatMode>('off');
  const isBnRef = useRef<boolean>(isBn);

  useEffect(() => {
    isBnRef.current = isBn;
  }, [isBn]);

  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);

  useEffect(() => {
    reciterRef.current = reciter;
  }, [reciter]);

  const updateMediaSession = useCallback(
    (surah: QuranSurah | null, index: number, playing: boolean) => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      if (!surah) {
        navigator.mediaSession.playbackState = 'none';
        return;
      }
      const ayah = surah.ayahs[index];
      const reciterInfo =
        QURAN_RECITERS.find((r) => r.id === reciterRef.current) ?? QURAN_RECITERS[0];
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: isBnRef.current
            ? `সূরা ${surah.nameBn} — আয়াত ${ayah?.numberInSurah ?? 1}`
            : `Surah ${surah.nameEn} — Ayah ${ayah?.numberInSurah ?? 1}`,
          artist: isBnRef.current ? reciterInfo.nameBn : reciterInfo.nameEn,
          album: 'Deen360 Al-Quran',
          artwork: [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch {
        // Ignore browsers with partial MediaMetadata support
      }
    },
    []
  );

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.onplaying = null;
      audio.ontimeupdate = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setAudioProgress(0);
    setActiveSurah(null);
    activeSurahRef.current = null;
    updateMediaSession(null, 0, false);
  }, [updateMediaSession]);

  const playInternal = useCallback(
    (surah: QuranSurah, index: number, reciterId: ReciterId, useFallback = false) => {
      const ayah = surah.ayahs[index];
      if (!ayah) {
        stop();
        return;
      }

      const reqId = ++requestIdRef.current;
      activeSurahRef.current = surah;
      activeIndexRef.current = index;
      setActiveSurah(surah);
      setActiveAyahIndex(index);
      setAudioError(null);
      setIsBuffering(true);
      setAudioProgress(0);
      onRecordRead(surah.number, ayah.numberInSurah);

      if (!audioRef.current) {
        const el = new Audio();
        el.setAttribute('playsinline', 'true');
        el.preload = 'auto';
        audioRef.current = el;
      }
      const audio = audioRef.current;

      const primaryUrl = getDirectQuranAudioUrl(reciterId, surah.number, ayah.numberInSurah);
      const fallbackUrl = getProxyQuranAudioUrl(reciterId, surah.number, ayah.numberInSurah);
      const url = useFallback ? fallbackUrl : primaryUrl;

      audio.onplaying = null;
      audio.ontimeupdate = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = url;
      audio.load();

      // Quietly pre-warm next ayah URL for smooth gapless background continuation
      const nextAyah =
        surah.ayahs[index + 1] ?? (repeatModeRef.current === 'surah' ? surah.ayahs[0] : null);
      if (nextAyah) {
        if (!prefetchRef.current) {
          prefetchRef.current = new Audio();
          prefetchRef.current.preload = 'auto';
        }
        prefetchRef.current.src = getDirectQuranAudioUrl(
          reciterId,
          surah.number,
          nextAyah.numberInSurah
        );
      }

      audio.onplaying = () => {
        if (requestIdRef.current !== reqId) return;
        setIsPlaying(true);
        setIsBuffering(false);
        updateMediaSession(surah, index, true);
      };

      audio.ontimeupdate = () => {
        if (requestIdRef.current !== reqId) return;
        if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
          setAudioProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
        }
      };

      audio.onended = () => {
        if (requestIdRef.current !== reqId) return;
        const mode = repeatModeRef.current;
        if (mode === 'ayah') {
          playInternal(surah, index, reciterRef.current, false);
          return;
        }
        if (index + 1 < surah.ayahs.length) {
          playInternal(surah, index + 1, reciterRef.current, false);
          return;
        }
        if (mode === 'surah') {
          playInternal(surah, 0, reciterRef.current, false);
          return;
        }
        setIsPlaying(false);
        setIsBuffering(false);
        setAudioProgress(0);
        updateMediaSession(surah, index, false);
      };

      audio.onerror = () => {
        if (requestIdRef.current !== reqId) return;
        if (!useFallback) {
          playInternal(surah, index, reciterId, true);
          return;
        }
        setIsPlaying(false);
        setIsBuffering(false);
        setAudioError(
          isBnRef.current
            ? 'তিলাওয়াত অডিও লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
            : 'Unable to load recitation audio. Please check your connection and try again.'
        );
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (requestIdRef.current !== reqId) return;
            setIsPlaying(true);
            setIsBuffering(false);
            updateMediaSession(surah, index, true);
          })
          .catch((err: unknown) => {
            if (requestIdRef.current !== reqId) return;
            const errName = err instanceof DOMException ? err.name : (err as Error)?.name ?? '';
            if (errName === 'AbortError') return;
            if (!useFallback && errName !== 'NotAllowedError') {
              playInternal(surah, index, reciterId, true);
              return;
            }
            setIsPlaying(false);
            setIsBuffering(false);
            setAudioError(
              errName === 'NotAllowedError'
                ? isBnRef.current
                  ? 'অডিও চালু করতে প্লে বাটনে আবার ট্যাপ করুন।'
                  : 'Please tap Play once more to start audio playback.'
                : isBnRef.current
                  ? 'অডিও চালু করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
                  : 'Could not start audio playback. Please check your connection and try again.'
            );
          });
      }
    },
    [onRecordRead, stop, updateMediaSession]
  );

  const playAyah = useCallback(
    (surah: QuranSurah, index: number, reciterOverride?: ReciterId) => {
      const targetReciter = reciterOverride ?? reciterRef.current;
      playInternal(surah, index, targetReciter, false);
    },
    [playInternal]
  );

  const togglePlayPause = useCallback(
    (fallbackSurah?: QuranSurah | null, fallbackIndex = 0) => {
      const audio = audioRef.current;
      const currentSurah = activeSurahRef.current;

      if (
        fallbackSurah &&
        (!currentSurah || currentSurah.number !== fallbackSurah.number)
      ) {
        playInternal(fallbackSurah, fallbackIndex, reciterRef.current, false);
        return;
      }

      if (!currentSurah) {
        if (fallbackSurah) {
          playInternal(fallbackSurah, fallbackIndex, reciterRef.current, false);
        }
        return;
      }

      if (isPlaying && audio) {
        audio.pause();
        setIsPlaying(false);
        updateMediaSession(currentSurah, activeIndexRef.current, false);
        return;
      }

      if (audio && audio.src && !audio.ended && audio.currentTime > 0 && !audioError) {
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            updateMediaSession(currentSurah, activeIndexRef.current, true);
          })
          .catch(() =>
            playInternal(currentSurah, activeIndexRef.current, reciterRef.current, false)
          );
        return;
      }

      playInternal(currentSurah, activeIndexRef.current, reciterRef.current, false);
    },
    [audioError, isPlaying, playInternal, updateMediaSession]
  );

  const playNext = useCallback(() => {
    const surah = activeSurahRef.current;
    if (!surah) return;
    const nextIdx = activeIndexRef.current + 1;
    if (nextIdx < surah.ayahs.length) {
      playInternal(surah, nextIdx, reciterRef.current, false);
    } else if (repeatModeRef.current === 'surah') {
      playInternal(surah, 0, reciterRef.current, false);
    }
  }, [playInternal]);

  const playPrev = useCallback(() => {
    const surah = activeSurahRef.current;
    if (!surah) return;
    const prevIdx = Math.max(0, activeIndexRef.current - 1);
    playInternal(surah, prevIdx, reciterRef.current, false);
  }, [playInternal]);

  const setReciter = useCallback(
    (nextReciter: ReciterId) => {
      setReciterState(nextReciter);
      reciterRef.current = nextReciter;
      if (isPlaying && activeSurahRef.current) {
        playInternal(activeSurahRef.current, activeIndexRef.current, nextReciter, false);
      }
    },
    [isPlaying, playInternal]
  );

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'surah';
      if (prev === 'surah') return 'ayah';
      return 'off';
    });
  }, []);

  const clearError = useCallback(() => setAudioError(null), []);

  // Wire OS Lock-Screen & Background Notification Controls (Media Session API)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => togglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => togglePlayPause());
      navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => playNext());
      navigator.mediaSession.setActionHandler('stop', () => stop());
    } catch {
      // Some browsers omit specific handlers
    }
  }, [playNext, playPrev, stop, togglePlayPause]);

  // Cleanup only when the entire application unmounts
  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      audioRef.current?.pause();
    };
  }, []);

  return (
    <QuranAudioContext.Provider
      value={{
        activeSurah,
        activeAyahIndex,
        reciter,
        repeatMode,
        isPlaying,
        isBuffering,
        audioProgress,
        audioError,
        playAyah,
        togglePlayPause,
        playNext,
        playPrev,
        stop,
        setReciter,
        cycleRepeatMode,
        clearError,
      }}
    >
      {children}
    </QuranAudioContext.Provider>
  );
}

export function useQuranAudio(): QuranAudioContextValue {
  const ctx = useContext(QuranAudioContext);
  if (!ctx) {
    throw new Error('useQuranAudio must be used inside QuranAudioProvider');
  }
  return ctx;
}
