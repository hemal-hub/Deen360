/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CITY_PRESETS } from './data/i18n';
import { useDeenStore } from './store/useDeenStore';
import type { AppRoute, ThemeMode } from './types';
import {
  calculatePrayerTimes,
  findNearestCity,
  getDateKey,
  getNextPrayerInfo,
  gregorianToHijri,
} from './utils/islamicMath';
import { QuranAudioProvider } from './context/QuranAudioContext';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeDashboard } from './components/HomeDashboard';
import { OnboardingFlow } from './components/OnboardingFlow';
import { QuranMiniPlayer } from './components/QuranMiniPlayer';
import { SplashScreen } from './components/SplashScreen';

// Route-level code splitting for fast initial bundle load
const QuranReader = lazy(() =>
  import('./components/QuranReader').then((m) => ({ default: m.QuranReader }))
);
const HadithReader = lazy(() =>
  import('./components/HadithReader').then((m) => ({ default: m.HadithReader }))
);
const AiScholarChat = lazy(() =>
  import('./components/AiScholarChat').then((m) => ({ default: m.AiScholarChat }))
);
const ToolsHub = lazy(() =>
  import('./components/ToolsHub').then((m) => ({ default: m.ToolsHub }))
);
const QiblaCompass = lazy(() =>
  import('./components/QiblaCompass').then((m) => ({ default: m.QiblaCompass }))
);
const DigitalTasbih = lazy(() =>
  import('./components/DigitalTasbih').then((m) => ({ default: m.DigitalTasbih }))
);
const RamadanDashboard = lazy(() =>
  import('./components/RamadanDashboard').then((m) => ({ default: m.RamadanDashboard }))
);
const IslamicCalendar = lazy(() =>
  import('./components/IslamicCalendar').then((m) => ({ default: m.IslamicCalendar }))
);
const ZakatCalculator = lazy(() =>
  import('./components/ZakatCalculator').then((m) => ({ default: m.ZakatCalculator }))
);
const DuaLibrary = lazy(() =>
  import('./components/DuaLibrary').then((m) => ({ default: m.DuaLibrary }))
);
const AsmaulHusnaView = lazy(() =>
  import('./components/AsmaulHusnaView').then((m) => ({ default: m.AsmaulHusnaView }))
);
const WorshipGuidesView = lazy(() =>
  import('./components/WorshipGuidesView').then((m) => ({ default: m.WorshipGuidesView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

const ROUTE_TITLES: Record<AppRoute, { en: string; bn: string; private?: boolean }> = {
  home: { en: 'Deen360 — Islamic Prayer, Quran, Hadith & Spiritual Companion', bn: 'Deen360 — নামাজ, আল-কুরআন, হাদিস ও ইসলামিক সহায়ক' },
  quran: { en: 'Al-Quran (114 Surahs & 30 Juz) — Deen360', bn: 'আল-কুরআন (১১৪ সূরা ও ৩০ পারা) — Deen360' },
  hadith: { en: 'Authentic Hadith Library — Deen360', bn: 'সহীহ হাদিস সংগ্রহ — Deen360' },
  ai: { en: 'Deen AI Scholar Assistant — Deen360', bn: 'দ্বীন AI ইসলামিক সহায়ক — Deen360', private: true },
  tools: { en: 'Islamic Companion Tools — Deen360', bn: 'ইসলামিক টুলস — Deen360' },
  qibla: { en: 'Qibla Compass — Deen360', bn: 'কিবলা কম্পাস — Deen360' },
  tasbih: { en: 'Digital Tasbih — Deen360', bn: 'ডিজিটাল তাসবিহ — Deen360' },
  ramadan: { en: 'Ramadan Sanctuary — Deen360', bn: 'রমজান ড্যাশবোর্ড — Deen360' },
  calendar: { en: 'Hijri Calendar & Monthly Prayer Timetable — Deen360', bn: 'হিজরি ক্যালেন্ডার ও মাসিক নামাজের সময়সূচি — Deen360' },
  zakat: { en: 'Zakat & Fitra Calculator — Deen360', bn: 'যাকাত ও ফিতরা ক্যালকুলেটর — Deen360' },
  duas: { en: 'Authentic Masnoon Duas — Deen360', bn: 'মাসনূন দোয়া সম্ভার — Deen360' },
  asmaul: { en: 'Asmaul Husna (99 Names of Allah) — Deen360', bn: 'আসমাউল হুসনা (৯৯ নাম) — Deen360' },
  guides: { en: 'Wudu, Salah & Hajj Worship Guides — Deen360', bn: 'অযু, নামাজ ও হজ নির্দেশিকা — Deen360' },
  profile: { en: 'Spiritual Profile — Deen360', bn: 'ব্যক্তিগত প্রোফাইল — Deen360', private: true },
  settings: { en: 'Settings & Preferences — Deen360', bn: 'সেটিংস — Deen360', private: true },
  admin: { en: 'Admin & Verification Console — Deen360', bn: 'অ্যাডমিন কনসোল — Deen360', private: true },
};

function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function getInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  if (window.location.pathname === '/admin') return 'admin';
  const param = new URLSearchParams(window.location.search).get('route') as AppRoute | null;
  if (param && param in ROUTE_TITLES) return param;
  return 'home';
}

function RouteSkeleton() {
  return (
    <div className="space-y-4 py-4" aria-busy="true">
      <div className="d360-skeleton h-8 w-56 rounded-xl" />
      <div className="d360-skeleton h-4 w-80 max-w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 pt-2">
        <div className="d360-skeleton h-32 rounded-2xl" />
        <div className="d360-skeleton h-32 rounded-2xl" />
      </div>
    </div>
  );
}

export default function App() {
  const store = useDeenStore();
  const { state, updatePreferences } = store;
  const { preferences } = state;

  const autostart = useMemo(() => isAutostartRequested(), []);
  const [showSplash, setShowSplash] = useState<boolean>(() => !autostart);
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() => getInitialRoute());
  const [pendingSurahNumber, setPendingSurahNumber] = useState<number | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (autostart && !preferences.hasCompletedOnboarding) {
      updatePreferences({ hasCompletedOnboarding: true });
    }
  }, [autostart, preferences.hasCompletedOnboarding, updatePreferences]);

  // Dynamic per-route document title & robots meta for SEO hygiene
  useEffect(() => {
    const info = ROUTE_TITLES[activeRoute];
    document.title = preferences.language === 'bn' ? info.bn : info.en;
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute('content', info.private ? 'noindex, nofollow' : 'index, follow');
    }
  }, [activeRoute, preferences.language]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Automatically resolve the user's nearest district once if geolocation permission is already granted
  useEffect(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) return;
    if (window.localStorage.getItem('deen360_auto_geo_v1') === '1') return;
    const checkAndLocate = async () => {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          if (perm.state !== 'granted') return;
        } else {
          return;
        }
        window.localStorage.setItem('deen360_auto_geo_v1', '1');
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = Number(pos.coords.latitude.toFixed(4));
            const lng = Number(pos.coords.longitude.toFixed(4));
            const nearest = findNearestCity(lat, lng, CITY_PRESETS, 90);
            if (nearest) {
              updatePreferences({
                cityId: nearest.city.id,
                customLocation: null,
                calculationMethod: nearest.city.defaultMethod,
              });
            }
          },
          () => {},
          { timeout: 6000 }
        );
      } catch {
        // Ignore browsers without Permissions API
      }
    };
    void checkAndLocate();
  }, [updatePreferences]);

  const activeCoords = useMemo(() => {
    if (preferences.customLocation) {
      return {
        lat: preferences.customLocation.lat,
        lng: preferences.customLocation.lng,
        utcOffsetHours: preferences.customLocation.utcOffsetHours,
      };
    }
    const city = CITY_PRESETS.find((c) => c.id === preferences.cityId) ?? CITY_PRESETS[0];
    return { lat: city.lat, lng: city.lng, utcOffsetHours: city.utcOffsetHours };
  }, [preferences.cityId, preferences.customLocation]);

  const todayKey = useMemo(() => getDateKey(now), [now]);

  const prayerSchedule = useMemo(
    () =>
      calculatePrayerTimes(
        now,
        activeCoords.lat,
        activeCoords.lng,
        activeCoords.utcOffsetHours,
        preferences.calculationMethod,
        preferences.asrMadhhab,
        preferences.prayerOffsets
      ),
    [
      todayKey,
      activeCoords.lat,
      activeCoords.lng,
      activeCoords.utcOffsetHours,
      preferences.calculationMethod,
      preferences.asrMadhhab,
      preferences.prayerOffsets,
    ]
  );

  const nowSecondsFromMidnight =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const nextPrayerInfo = useMemo(
    () => getNextPrayerInfo(prayerSchedule, nowSecondsFromMidnight),
    [prayerSchedule, nowSecondsFromMidnight]
  );

  const hijriDate = useMemo(
    () => gregorianToHijri(now, preferences.hijriOffsetDays),
    [todayKey, preferences.hijriOffsetDays]
  );

  const handleCycleTheme = useCallback(() => {
    const order: ThemeMode[] = ['light', 'dark', 'amoled'];
    const idx = order.indexOf(preferences.theme);
    updatePreferences({ theme: order[(idx + 1) % order.length] });
  }, [preferences.theme, updatePreferences]);

  const handleToggleLanguage = useCallback(() => {
    updatePreferences({ language: preferences.language === 'en' ? 'bn' : 'en' });
  }, [preferences.language, updatePreferences]);

  const handleNavigate = useCallback((route: AppRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenSurah = useCallback((surahNumber: number) => {
    setPendingSurahNumber(surahNumber);
    setActiveRoute('quran');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleClearPendingSurah = useCallback(() => {
    setPendingSurahNumber(null);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  if (showSplash) {
    return (
      <SplashScreen language={preferences.language} onComplete={handleSplashComplete} />
    );
  }

  if (!preferences.hasCompletedOnboarding && !autostart) {
    return (
      <OnboardingFlow
        preferences={preferences}
        onUpdatePreferences={updatePreferences}
        onFinish={() => updatePreferences({ hasCompletedOnboarding: true })}
      />
    );
  }

  return (
    <QuranAudioProvider
      language={preferences.language}
      onRecordRead={store.setLastReadQuran}
    >
      <AppShell
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        language={preferences.language}
        theme={preferences.theme}
        onCycleTheme={handleCycleTheme}
        onToggleLanguage={handleToggleLanguage}
        displayName={preferences.displayName}
      >
        <ErrorBoundary language={preferences.language} resetKey={activeRoute}>
          <Suspense fallback={<RouteSkeleton />}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRoute}
                initial={preferences.reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={preferences.reducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeRoute === 'home' && (
                  <HomeDashboard
                    state={state}
                    schedule={prayerSchedule}
                    nextPrayer={nextPrayerInfo}
                    hijriDate={hijriDate}
                    todayKey={todayKey}
                    nowDate={now}
                    onTogglePrayer={(prayer) => store.togglePrayerLogged(todayKey, prayer)}
                    onUpdatePreferences={updatePreferences}
                    onNavigate={handleNavigate}
                    onOpenSurah={handleOpenSurah}
                  />
                )}

              {activeRoute === 'quran' && (
                <QuranReader
                  state={state}
                  initialSurahNumber={pendingSurahNumber}
                  onClearInitialSurah={handleClearPendingSurah}
                  onUpdatePreferences={updatePreferences}
                  onToggleBookmark={store.toggleQuranBookmark}
                  onRecordRead={store.setLastReadQuran}
                  onToggleKhatamJuz={store.toggleKhatamJuz}
                  onToggleMemorizedSurah={store.toggleMemorizedSurah}
                />
              )}

              {activeRoute === 'hadith' && (
                <HadithReader
                  state={state}
                  onToggleBookmark={store.toggleHadithBookmark}
                />
              )}

              {activeRoute === 'ai' && (
                <AiScholarChat
                  language={preferences.language}
                  messages={state.chatMessages}
                  onAppendMessages={store.appendChatMessages}
                  onUpdateFeedback={store.updateChatMessageFeedback}
                  onClearMessages={store.clearChatMessages}
                />
              )}

              {activeRoute === 'tools' && (
                <ToolsHub
                  state={state}
                  hijriDate={hijriDate}
                  onNavigate={handleNavigate}
                />
              )}

              {activeRoute === 'qibla' && (
                <QiblaCompass
                  preferences={preferences}
                  onUpdatePreferences={updatePreferences}
                />
              )}

              {activeRoute === 'tasbih' && (
                <DigitalTasbih
                  state={state}
                  onSelectPreset={store.selectTasbihPreset}
                  onIncrement={store.incrementTasbih}
                  onResetCurrent={store.resetActiveTasbih}
                  onAddCustom={store.addCustomDhikr}
                  onUpdatePreferences={updatePreferences}
                />
              )}

              {activeRoute === 'ramadan' && (
                <RamadanDashboard
                  state={state}
                  schedule={prayerSchedule}
                  todayKey={todayKey}
                  onCycleDay={store.cycleRamadanDay}
                  onToggleChecklist={(key) => store.toggleRamadanChecklist(todayKey, key)}
                />
              )}

              {activeRoute === 'calendar' && <IslamicCalendar preferences={preferences} />}

              {activeRoute === 'zakat' && (
                <ZakatCalculator
                  language={preferences.language}
                  onBack={() => handleNavigate('tools')}
                />
              )}

              {activeRoute === 'duas' && (
                <DuaLibrary
                  language={preferences.language}
                  bookmarks={state.duaBookmarks}
                  arabicFontSize={preferences.arabicFontSize}
                  onToggleBookmark={store.toggleDuaBookmark}
                  onBack={() => handleNavigate('tools')}
                />
              )}

              {activeRoute === 'asmaul' && (
                <AsmaulHusnaView
                  language={preferences.language}
                  onBack={() => handleNavigate('tools')}
                />
              )}

              {activeRoute === 'guides' && (
                <WorshipGuidesView
                  language={preferences.language}
                  onBack={() => handleNavigate('tools')}
                />
              )}

              {activeRoute === 'profile' && (
                <ProfileView
                  state={state}
                  onUpdatePreferences={updatePreferences}
                  onOpenSurah={handleOpenSurah}
                  onExportData={store.exportUserData}
                  onNavigate={handleNavigate}
                />
              )}

              {activeRoute === 'settings' && (
                <SettingsView
                  preferences={preferences}
                  onUpdatePreferences={updatePreferences}
                  onReplayOnboarding={() => {
                    updatePreferences({ hasCompletedOnboarding: false });
                    setShowSplash(true);
                  }}
                  onExportData={store.exportUserData}
                  onResetAllData={store.resetAllData}
                  onNavigate={handleNavigate}
                />
              )}

              {activeRoute === 'admin' && (
                <AdminDashboard
                  language={preferences.language}
                  onBack={() => handleNavigate('settings')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </ErrorBoundary>
      <QuranMiniPlayer
        language={preferences.language}
        hidden={activeRoute === 'quran'}
        onOpenSurah={handleOpenSurah}
      />
    </AppShell>
  </QuranAudioProvider>
  );
}
