/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CITY_PRESETS } from './data/i18n';
import { useDeenStore } from './store/useDeenStore';
import type { AppRoute, ThemeMode } from './types';
import {
  calculatePrayerTimes,
  getDateKey,
  getNextPrayerInfo,
  gregorianToHijri,
} from './utils/islamicMath';
import { AiScholarChat } from './components/AiScholarChat';
import { AppShell } from './components/AppShell';
import { DigitalTasbih } from './components/DigitalTasbih';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HadithReader } from './components/HadithReader';
import { HomeDashboard } from './components/HomeDashboard';
import { IslamicCalendar } from './components/IslamicCalendar';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProfileView } from './components/ProfileView';
import { QiblaCompass } from './components/QiblaCompass';
import { QuranReader } from './components/QuranReader';
import { RamadanDashboard } from './components/RamadanDashboard';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { ToolsHub } from './components/ToolsHub';

function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const store = useDeenStore();
  const { state, updatePreferences } = store;
  const { preferences } = state;

  const autostart = useMemo(() => isAutostartRequested(), []);
  const [showSplash, setShowSplash] = useState<boolean>(() => !autostart);
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [pendingSurahNumber, setPendingSurahNumber] = useState<number | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // If autostart=1 is passed, mark onboarding bypassed for direct verification
  useEffect(() => {
    if (autostart && !preferences.hasCompletedOnboarding) {
      updatePreferences({ hasCompletedOnboarding: true });
    }
  }, [autostart, preferences.hasCompletedOnboarding, updatePreferences]);

  // Live 1-second timer for accurate Prayer Countdown
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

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
        preferences.asrMadhhab
      ),
    [
      todayKey,
      activeCoords.lat,
      activeCoords.lng,
      activeCoords.utcOffsetHours,
      preferences.calculationMethod,
      preferences.asrMadhhab,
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
      <SplashScreen
        language={preferences.language}
        onComplete={handleSplashComplete}
      />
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

          {activeRoute === 'profile' && (
            <ProfileView
              state={state}
              onUpdatePreferences={updatePreferences}
              onOpenSurah={handleOpenSurah}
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
              onResetAllData={store.resetAllData}
            />
          )}
        </motion.div>
        </AnimatePresence>
      </ErrorBoundary>
    </AppShell>
  );
}
