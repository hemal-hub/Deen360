import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_DHIKR_PRESETS } from '../data/ramadanData';
import type {
  ChatMessage,
  DeenAppState,
  DhikrPreset,
  ObligatoryPrayerKey,
  RamadanChecklistState,
  RamadanDayStatus,
  UserPreferences,
} from '../types';
import { getDateKey, incrementTasbihState } from '../utils/islamicMath';

const STORAGE_KEY = 'deen360_state_v1';

export const DEFAULT_CHECKLIST: RamadanChecklistState = {
  suhoor: false,
  quranJuz: false,
  taraweeh: false,
  sadaqah: false,
  iftarDua: false,
  tahajjud: false,
};

export function createDefaultState(): DeenAppState {
  const today = getDateKey(new Date());
  return {
    preferences: {
      hasCompletedOnboarding: true,
      displayName: '',
      theme: 'light',
      language: 'en',
      cityId: 'dhaka',
      customLocation: null,
      calculationMethod: 'karachi',
      asrMadhhab: 'hanafi',
      hijriOffsetDays: 0,
      arabicFontSize: 28,
      showTransliteration: true,
      showEnglishTranslation: true,
      showBengaliTranslation: true,
      use24HourTime: false,
      dailyQuranGoal: 10,
      dailyTasbihGoal: 100,
      hapticFeedback: true,
      tasbihSound: false,
      reducedMotion: false,
      highContrast: false,
    },
    prayersLoggedByDate: {},
    quranBookmarks: ['1:1', '2:255'],
    hadithBookmarks: ['bukhari-1'],
    lastReadQuran: { surahNumber: 1, ayahNumber: 1 },
    versesReadToday: { dateKey: today, count: 7 },
    tasbih: {
      activePresetId: 'subhanallah',
      countsByPreset: { subhanallah: 0 },
      cyclesByPreset: { subhanallah: 0 },
      todayTotal: 0,
      lifetimeTotal: 0,
      lastDateKey: today,
      customPresets: [],
    },
    ramadanFasts: {
      1: 'fasted',
      2: 'fasted',
      3: 'fasted',
    },
    ramadanChecklistByDate: {},
    chatMessages: [],
  };
}

function loadInitialState(): DeenAppState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DeenAppState>;
    const mergedPrefs = {
      ...fallback.preferences,
      ...(parsed.preferences ?? {}),
    };
    if (mergedPrefs.displayName?.trim() === 'Tariq Rahman') {
      mergedPrefs.displayName = '';
    }
    return {
      ...fallback,
      ...parsed,
      preferences: mergedPrefs,
      tasbih: {
        ...fallback.tasbih,
        ...(parsed.tasbih ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function useDeenStore() {
  const [state, setState] = useState<DeenAppState>(loadInitialState);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  // Apply theme, language, contrast, reduced motion classes to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'amoled', 'high-contrast', 'reduced-motion');

    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else if (state.preferences.theme === 'amoled') {
      root.classList.add('dark', 'amoled');
    }

    if (state.preferences.highContrast) {
      root.classList.add('high-contrast');
    }

    if (state.preferences.reducedMotion) {
      root.classList.add('reduced-motion');
    }

    root.lang = state.preferences.language;
  }, [
    state.preferences.theme,
    state.preferences.language,
    state.preferences.highContrast,
    state.preferences.reducedMotion,
  ]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const togglePrayerLogged = useCallback((dateKey: string, prayer: ObligatoryPrayerKey) => {
    setState((prev) => {
      const current = prev.prayersLoggedByDate[dateKey] ?? [];
      const exists = current.includes(prayer);
      const nextList = exists ? current.filter((p) => p !== prayer) : [...current, prayer];
      return {
        ...prev,
        prayersLoggedByDate: {
          ...prev.prayersLoggedByDate,
          [dateKey]: nextList,
        },
      };
    });
  }, []);

  const toggleQuranBookmark = useCallback((key: string) => {
    setState((prev) => {
      const exists = prev.quranBookmarks.includes(key);
      return {
        ...prev,
        quranBookmarks: exists
          ? prev.quranBookmarks.filter((k) => k !== key)
          : [key, ...prev.quranBookmarks],
      };
    });
  }, []);

  const setLastReadQuran = useCallback((surahNumber: number, ayahNumber: number) => {
    const today = getDateKey(new Date());
    setState((prev) => {
      const sameDay = prev.versesReadToday.dateKey === today;
      return {
        ...prev,
        lastReadQuran: { surahNumber, ayahNumber },
        versesReadToday: {
          dateKey: today,
          count: sameDay ? prev.versesReadToday.count + 1 : 1,
        },
      };
    });
  }, []);

  const toggleHadithBookmark = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.hadithBookmarks.includes(id);
      return {
        ...prev,
        hadithBookmarks: exists
          ? prev.hadithBookmarks.filter((item) => item !== id)
          : [id, ...prev.hadithBookmarks],
      };
    });
  }, []);

  const selectTasbihPreset = useCallback((presetId: string) => {
    setState((prev) => ({
      ...prev,
      tasbih: { ...prev.tasbih, activePresetId: presetId },
    }));
  }, []);

  const incrementTasbih = useCallback((): boolean => {
    let completed = false;
    const today = getDateKey(new Date());
    setState((prev) => {
      const allPresets = [...DEFAULT_DHIKR_PRESETS, ...prev.tasbih.customPresets];
      const active =
        allPresets.find((p) => p.id === prev.tasbih.activePresetId) ?? DEFAULT_DHIKR_PRESETS[0];
      const { nextState, completedCycle } = incrementTasbihState(prev.tasbih, active.target, today);
      completed = completedCycle;
      return { ...prev, tasbih: nextState };
    });
    return completed;
  }, []);

  const resetActiveTasbih = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tasbih: {
        ...prev.tasbih,
        countsByPreset: {
          ...prev.tasbih.countsByPreset,
          [prev.tasbih.activePresetId]: 0,
        },
      },
    }));
  }, []);

  const addCustomDhikr = useCallback((preset: Omit<DhikrPreset, 'id' | 'isCustom'>) => {
    const id = `custom-${Date.now()}`;
    const newPreset: DhikrPreset = { ...preset, id, isCustom: true };
    setState((prev) => ({
      ...prev,
      tasbih: {
        ...prev.tasbih,
        activePresetId: id,
        customPresets: [...prev.tasbih.customPresets, newPreset],
      },
    }));
  }, []);

  const cycleRamadanDay = useCallback((dayNumber: number) => {
    setState((prev) => {
      const current: RamadanDayStatus = prev.ramadanFasts[dayNumber] ?? 'upcoming';
      const next: RamadanDayStatus =
        current === 'upcoming' ? 'fasted' : current === 'fasted' ? 'missed' : 'upcoming';
      return {
        ...prev,
        ramadanFasts: {
          ...prev.ramadanFasts,
          [dayNumber]: next,
        },
      };
    });
  }, []);

  const toggleRamadanChecklist = useCallback(
    (dateKey: string, itemKey: keyof RamadanChecklistState) => {
      setState((prev) => {
        const current = prev.ramadanChecklistByDate[dateKey] ?? DEFAULT_CHECKLIST;
        return {
          ...prev,
          ramadanChecklistByDate: {
            ...prev.ramadanChecklistByDate,
            [dateKey]: {
              ...current,
              [itemKey]: !current[itemKey],
            },
          },
        };
      });
    },
    []
  );

  const appendChatMessages = useCallback((messages: ChatMessage[]) => {
    setState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, ...messages].slice(-40),
    }));
  }, []);

  const clearChatMessages = useCallback(() => {
    setState((prev) => ({ ...prev, chatMessages: [] }));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = createDefaultState();
    fresh.preferences.hasCompletedOnboarding = true;
    setState(fresh);
  }, []);

  return {
    state,
    updatePreferences,
    togglePrayerLogged,
    toggleQuranBookmark,
    setLastReadQuran,
    toggleHadithBookmark,
    selectTasbihPreset,
    incrementTasbih,
    resetActiveTasbih,
    addCustomDhikr,
    cycleRamadanDay,
    toggleRamadanChecklist,
    appendChatMessages,
    clearChatMessages,
    resetAllData,
  };
}
