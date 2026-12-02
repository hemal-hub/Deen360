import { useState } from 'react';
import {
  Bell,
  Download,
  Info,
  LocateFixed,
  Moon,
  RotateCcw,
  Shield,
  Smartphone,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  CALCULATION_METHOD_LABELS,
  CITY_PRESETS,
  PRAYER_LABELS,
  getText,
} from '../data/i18n';
import type {
  AppRoute,
  AsrMadhhab,
  CalculationMethodId,
  Language,
  ObligatoryPrayerKey,
  PrayerKey,
  ThemeMode,
  UserPreferences,
} from '../types';
import { findNearestCity } from '../utils/islamicMath';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onReplayOnboarding: () => void;
  onExportData: () => void;
  onResetAllData: () => void;
  onNavigate: (route: AppRoute) => void;
}

const OBLIGATORY_KEYS: ObligatoryPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const OFFSET_KEYS: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function SettingsView({
  preferences,
  onUpdatePreferences,
  onReplayOnboarding,
  onExportData,
  onResetAllData,
  onNavigate,
}: SettingsViewProps) {
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [citySearch, setCitySearch] = useState('');
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const normalizedQuery = citySearch.trim().toLowerCase();
  const bdCities = CITY_PRESETS.filter(
    (c) =>
      c.region === 'bd' &&
      (!normalizedQuery ||
        c.nameEn.toLowerCase().includes(normalizedQuery) ||
        c.nameBn.includes(normalizedQuery))
  );
  const globalCities = CITY_PRESETS.filter(
    (c) =>
      c.region !== 'bd' &&
      (!normalizedQuery ||
        c.nameEn.toLowerCase().includes(normalizedQuery) ||
        c.nameBn.includes(normalizedQuery))
  );

  const handleDetectGps = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus(
        isBn ? 'এই ব্রাউজারে জিপিএস সমর্থিত নয়।' : 'Geolocation is not supported in this browser.'
      );
      return;
    }
    setGeoStatus(isBn ? 'আপনার জেলা নির্ণয় করা হচ্ছে...' : 'Detecting your district...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        const offsetHours = -new Date().getTimezoneOffset() / 60;
        const nearest = findNearestCity(lat, lng, CITY_PRESETS, 90);
        if (nearest) {
          onUpdatePreferences({
            cityId: nearest.city.id,
            customLocation: null,
            calculationMethod: nearest.city.defaultMethod,
          });
          setGeoStatus(
            isBn
              ? `আপনার জেলা শনাক্ত হয়েছে: ${nearest.city.nameBn}, ${nearest.city.countryBn}`
              : `Detected nearest district: ${nearest.city.nameEn}, ${nearest.city.countryEn}`
          );
        } else {
          onUpdatePreferences({
            customLocation: {
              name: isBn
                ? `আপনার অবস্থান (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`
                : `Your Location (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
              lat,
              lng,
              utcOffsetHours: offsetHours,
            },
          });
          setGeoStatus(
            isBn
              ? `জিপিএস অবস্থান সংরক্ষিত হয়েছে (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)।`
              : `Updated to ${lat.toFixed(3)}°, ${lng.toFixed(3)}°`
          );
        }
      },
      () => {
        setGeoStatus(
          isBn
            ? 'অবস্থান অনুমতি পাওয়া যায়নি। নিচের তালিকা থেকে আপনার জেলা বেছে নিন।'
            : 'Location permission was declined. Please choose your district from the list below.'
        );
      },
      { timeout: 8000, enableHighAccuracy: false }
    );
  };

  const handleTogglePrayerReminder = async (key: ObligatoryPrayerKey) => {
    const nextVal = !preferences.prayerReminders[key];
    if (nextVal && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          if (perm !== 'granted') {
            setNotifStatus(
              isBn
                ? 'ব্রাউজার নোটিফিকেশন অনুমতি পাওয়া যায়নি। কেবল অ্যাপ খোলা থাকাকালে রিমাইন্ডার কাজ করবে।'
                : 'Browser notification permission was not granted. Reminders require permission while the tab is active.'
            );
          }
        } catch {
          // ignore
        }
      } else if (Notification.permission === 'denied') {
        setNotifStatus(
          isBn
            ? 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন ব্লক করা আছে।'
            : 'Notifications are blocked in your browser site settings.'
        );
      }
    }
    onUpdatePreferences({
      prayerReminders: {
        ...preferences.prayerReminders,
        [key]: nextVal,
      },
    });
  };

  const handleOffsetChange = (key: PrayerKey, delta: number) => {
    const current = preferences.prayerOffsets[key] ?? 0;
    const clamped = Math.max(-15, Math.min(15, current + delta));
    onUpdatePreferences({
      prayerOffsets: {
        ...preferences.prayerOffsets,
        [key]: clamped,
      },
    });
  };

  return (
    <div className="space-y-6 max-w-4xl" data-testid="settings-view">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.settings.title}</h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.settings.subtitle}</p>
      </div>

      {/* Appearance & Language */}
      <section className="d360-card rounded-3xl p-5 sm:p-6 space-y-6">
        <div>
          <h2 className="text-base font-semibold mb-3">{t.settings.appearance}</h2>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: 'light', label: t.settings.light, Icon: Sun },
                { id: 'dark', label: t.settings.dark, Icon: Moon },
                { id: 'amoled', label: t.settings.amoled, Icon: Smartphone },
              ] as Array<{ id: ThemeMode; label: string; Icon: typeof Sun }>
            ).map(({ id, label, Icon }) => {
              const active = preferences.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdatePreferences({ theme: id })}
                  className={`min-h-[72px] rounded-2xl border p-3.5 flex flex-col items-center justify-center gap-2 transition-all ${
                    active
                      ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)] font-semibold'
                      : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:border-[var(--d360-emerald)]/50'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-5 border-t border-[var(--d360-border-subtle)]">
          <h2 className="text-base font-semibold mb-3">{t.settings.language}</h2>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { id: 'bn', label: 'বাংলা', sub: 'Bengali (Hind Siliguri)' },
                { id: 'en', label: 'English', sub: 'International (Poppins)' },
              ] as Array<{ id: Language; label: string; sub: string }>
            ).map((opt) => {
              const active = preferences.language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdatePreferences({ language: opt.id })}
                  className={`min-h-[60px] rounded-2xl border px-4 py-3 text-left transition-all ${
                    active
                      ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)]'
                      : 'border-[var(--d360-border)] bg-[var(--d360-surface)] hover:border-[var(--d360-emerald)]/50'
                  }`}
                >
                  <span className="block text-sm font-semibold">{opt.label}</span>
                  <span className="block text-xs text-[var(--d360-text-muted)]">{opt.sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Location, Method & Manual Offsets */}
      <section className="d360-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{t.settings.location}</h2>
          <button
            type="button"
            onClick={handleDetectGps}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] px-3.5 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <LocateFixed className="h-3.5 w-3.5 text-[var(--d360-emerald)]" />
            <span>{t.settings.detectLocation}</span>
          </button>
        </div>

        {geoStatus && <p className="text-xs text-[var(--d360-emerald)]">{geoStatus}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-city"
              className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]"
            >
              {isBn ? 'জেলা বা শহর নির্বাচন' : 'District / City'}
            </label>
            <input
              type="search"
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder={isBn ? '৬৪ জেলার মধ্যে আপনার জেলা খুঁজুন...' : 'Search all 64 BD districts or cities...'}
              className="w-full min-h-[40px] mb-2 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3.5 text-xs text-[var(--d360-text)] placeholder:text-[var(--d360-text-muted)]"
            />
            <select
              id="settings-city"
              value={preferences.cityId}
              onChange={(e) => {
                const chosen = CITY_PRESETS.find((c) => c.id === e.target.value);
                onUpdatePreferences({
                  cityId: e.target.value,
                  customLocation: null,
                  ...(chosen ? { calculationMethod: chosen.defaultMethod } : {}),
                });
              }}
              className="w-full min-h-[46px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm"
            >
              {bdCities.length > 0 && (
                <optgroup label={isBn ? `বাংলাদেশের জেলাসমূহ (${bdCities.length})` : `Bangladesh Districts (${bdCities.length})`}>
                  {bdCities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {isBn ? `${city.nameBn}, ${city.countryBn}` : `${city.nameEn}, ${city.countryEn}`}
                    </option>
                  ))}
                </optgroup>
              )}
              {globalCities.length > 0 && (
                <optgroup label={isBn ? 'আন্তর্জাতিক শহরসমূহ' : 'Global Cities'}>
                  {globalCities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {isBn ? `${city.nameBn}, ${city.countryBn}` : `${city.nameEn}, ${city.countryEn}`}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-method"
              className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]"
            >
              {t.settings.calcMethod}
            </label>
            <select
              id="settings-method"
              value={preferences.calculationMethod}
              onChange={(e) =>
                onUpdatePreferences({ calculationMethod: e.target.value as CalculationMethodId })
              }
              className="w-full min-h-[46px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm"
            >
              {(Object.keys(CALCULATION_METHOD_LABELS) as CalculationMethodId[]).map((key) => (
                <option key={key} value={key}>
                  {isBn ? CALCULATION_METHOD_LABELS[key].bn : CALCULATION_METHOD_LABELS[key].en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-madhhab"
              className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]"
            >
              {t.settings.madhhab}
            </label>
            <select
              id="settings-madhhab"
              value={preferences.asrMadhhab}
              onChange={(e) =>
                onUpdatePreferences({ asrMadhhab: e.target.value as AsrMadhhab })
              }
              className="w-full min-h-[46px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm"
            >
              <option value="hanafi">{t.settings.hanafi}</option>
              <option value="standard">{t.settings.standard}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-hijri-offset"
              className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]"
            >
              {t.settings.hijriAdjustment}:{' '}
              <span className="font-mono-tabular font-semibold">
                {preferences.hijriOffsetDays > 0 ? '+' : ''}
                {preferences.hijriOffsetDays}
              </span>
            </label>
            <input
              id="settings-hijri-offset"
              type="range"
              min={-2}
              max={2}
              step={1}
              value={preferences.hijriOffsetDays}
              onChange={(e) =>
                onUpdatePreferences({ hijriOffsetDays: Number(e.target.value) })
              }
              className="w-full mt-2.5 accent-[var(--d360-emerald)]"
            />
          </div>
        </div>

        {/* Manual Minute Correction per Prayer */}
        <div className="pt-4 border-t border-[var(--d360-border-subtle)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">
              {isBn ? 'নামাজের সময় সূক্ষ্ম সমন্বয় (মিনিট)' : 'Manual Prayer Minute Adjustments'}
            </h3>
            <button
              type="button"
              onClick={() => onUpdatePreferences({ prayerOffsets: {} })}
              className="text-xs font-medium text-[var(--d360-emerald)] hover:underline"
            >
              {isBn ? 'রিসেট (০)' : 'Reset (0)'}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {OFFSET_KEYS.map((key) => {
              const val = preferences.prayerOffsets[key] ?? 0;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2"
                >
                  <span className="text-xs font-medium">
                    {isBn ? PRAYER_LABELS[key].bn : PRAYER_LABELS[key].en}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOffsetChange(key, -1)}
                      className="h-7 w-7 rounded-lg border border-[var(--d360-border)] bg-[var(--d360-surface)] text-xs font-bold"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-mono-tabular text-xs font-semibold">
                      {val > 0 ? `+${val}` : val}m
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOffsetChange(key, 1)}
                      className="h-7 w-7 rounded-lg border border-[var(--d360-border)] bg-[var(--d360-surface)] text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Per-Prayer Reminders (with Honest Web Browser Limitation Notice) */}
      <section className="d360-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-[var(--d360-emerald)]" />
          <h2 className="text-base font-semibold">
            {isBn ? 'নামাজের রিমাইন্ডার সেটিংস' : 'Per-Prayer Reminder Settings'}
          </h2>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--d360-border-subtle)] bg-[var(--d360-surface-muted)] p-3.5 text-xs leading-relaxed text-[var(--d360-text-secondary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--d360-gold)]" />
          <span>
            {isBn
              ? 'ওয়েব ব্রাউজার সীমাবদ্ধতা: ব্রাউজার বা মোবাইল স্ক্রিন বন্ধ থাকলে ওয়েব অ্যাপ থেকে ব্যাকগ্রাউন্ডে নির্ভরযোগ্য আজান অডিও বাজানো সম্ভব হয় না। এই রিমাইন্ডার কেবল অ্যাপ চালু থাকা অবস্থায় ব্রাউজার নোটিফিকেশন দেখাবে।'
              : 'Web browser limitation: Mobile and desktop browsers do not guarantee reliable background Adhan audio when the app or browser tab is closed. Reminders operate via Web Notifications while the app is open.'}
          </span>
        </div>

        {notifStatus && <p className="text-xs text-amber-600 dark:text-amber-400">{notifStatus}</p>}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {OBLIGATORY_KEYS.map((key) => {
            const active = preferences.prayerReminders[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => void handleTogglePrayerReminder(key)}
                className={`min-h-[48px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                    : 'border-[var(--d360-border)] text-[var(--d360-text-secondary)]'
                }`}
              >
                {isBn ? PRAYER_LABELS[key].bn : PRAYER_LABELS[key].en}
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography, Elderly Mode & Accessibility */}
      <section className="d360-card rounded-3xl p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-semibold">{t.settings.typographyAccessibility}</h2>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="settings-arabic-size">{t.settings.arabicScriptSize}</label>
            <span className="font-mono-tabular text-xs font-semibold text-[var(--d360-emerald)]">
              {preferences.arabicFontSize}px
            </span>
          </div>
          <input
            id="settings-arabic-size"
            type="range"
            min={22}
            max={42}
            step={2}
            value={preferences.arabicFontSize}
            onChange={(e) => onUpdatePreferences({ arabicFontSize: Number(e.target.value) })}
            className="w-full accent-[var(--d360-emerald)]"
          />
          <p
            className="font-quran text-right text-[var(--d360-gold)] pt-1"
            style={{ fontSize: `${preferences.arabicFontSize}px` }}
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        </div>

        <div className="divide-y divide-[var(--d360-border-subtle)]">
          {(
            [
              ['elderlyMode', isBn ? 'বয়স্কদের পাঠযোগ্য মোড (বড় ফন্ট ও বাটন)' : 'Elderly Mode (Larger Text & Tap Targets)'],
              ['lowDataMode', isBn ? 'লো-ডেটা মোড (হালকা ছবি ও দ্রুত লোডিং)' : 'Low Data Mode (Skip Decorative Hero Images)'],
              ['ramadanModeEnabled', isBn ? 'হোমপেজে রমজান মোড দেখান' : 'Show Ramadan Dashboard Quick Access'],
              ['use24HourTime', t.settings.timeFormat],
              ['hapticFeedback', t.settings.hapticFeedback],
              ['tasbihSound', t.settings.tasbihSound],
              ['reducedMotion', t.settings.reducedMotion],
              ['highContrast', t.settings.highContrast],
            ] as const
          ).map(([prefKey, label]) => {
            const enabled = preferences[prefKey];
            return (
              <div key={prefKey} className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-sm">{label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={label}
                  onClick={() => onUpdatePreferences({ [prefKey]: !enabled })}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    enabled ? 'bg-[#064E3B]' : 'bg-[var(--d360-border)]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Application & Data Controls */}
      <section className="d360-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold">{t.settings.appControls}</h2>
        <p className="text-xs text-[var(--d360-text-muted)]">
          {isBn
            ? 'গোপনীয়তা: আপনার ইবাদত লগ, বুকমার্ক ও খতম অগ্রগতি আপনার ডিভাইসেই সংরক্ষিত থাকে (গেস্ট মোড)। চাইলে যেকোনো সময় JSON ব্যাকআপ ডাউনলোড বা মুছে ফেলতে পারেন।'
            : 'Privacy: Your worship logs, bookmarks, and Khatam progress are stored locally on your device (Guest Mode). Export or reset your data anytime.'}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton language={lang} variant="settings" />
          <button
            type="button"
            onClick={onExportData}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] px-4 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <Download className="h-4 w-4 text-[var(--d360-emerald)]" />
            <span>{isBn ? 'তথ্য ব্যাকআপ (JSON)' : 'Export Data (JSON)'}</span>
          </button>
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] px-4 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-[var(--d360-emerald)]" />
            <span>{t.settings.replayOnboarding}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] px-4 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <Shield className="h-4 w-4 text-[var(--d360-gold)]" />
            <span>{isBn ? 'অ্যাডমিন ও ডেটাসেট কনসোল' : 'Admin & Dataset Console'}</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t.settings.resetData}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
              >
                {t.settings.confirmReset}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl border border-[var(--d360-border)] px-4 text-xs font-semibold"
              >
                {t.settings.cancel}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
