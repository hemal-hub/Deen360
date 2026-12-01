import { useState } from 'react';
import { LocateFixed, Moon, RotateCcw, Smartphone, Sun, Trash2 } from 'lucide-react';
import { CALCULATION_METHOD_LABELS, CITY_PRESETS, getText } from '../data/i18n';
import type {
  AsrMadhhab,
  CalculationMethodId,
  Language,
  ThemeMode,
  UserPreferences,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onReplayOnboarding: () => void;
  onResetAllData: () => void;
}

export function SettingsView({
  preferences,
  onUpdatePreferences,
  onReplayOnboarding,
  onResetAllData,
}: SettingsViewProps) {
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleDetectGps = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus(isBn ? 'এই ব্রাউজারে জিপিএস সমর্থিত নয়।' : 'Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus(isBn ? 'অবস্থান নির্ণয় করা হচ্ছে...' : 'Detecting your coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const offsetHours = -new Date().getTimezoneOffset() / 60;
        onUpdatePreferences({
          customLocation: {
            name: isBn ? 'বর্তমান অবস্থান (GPS)' : 'Current Location (GPS)',
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4)),
            utcOffsetHours: offsetHours,
          },
        });
        setGeoStatus(
          isBn
            ? 'জিপিএস অবস্থান সংরক্ষিত হয়েছে।'
            : `Updated to ${pos.coords.latitude.toFixed(3)}°, ${pos.coords.longitude.toFixed(3)}°`
        );
      },
      () => {
        setGeoStatus(
          isBn
            ? 'অবস্থান অনুমতি পাওয়া যায়নি। তালিকা থেকে শহর বেছে নিন।'
            : 'Location permission was declined. Please choose a city from the list.'
        );
      },
      { timeout: 8000 }
    );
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
                { id: 'en', label: 'English', sub: 'International' },
                { id: 'bn', label: 'বাংলা', sub: 'Bengali' },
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

      {/* Location & Prayer Calculation */}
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
            <label htmlFor="settings-city" className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]">
              {t.settings.city}
            </label>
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
              {CITY_PRESETS.map((city) => (
                <option key={city.id} value={city.id}>
                  {isBn ? `${city.nameBn}, ${city.countryBn}` : `${city.nameEn}, ${city.countryEn}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-method" className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]">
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
            <label htmlFor="settings-madhhab" className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]">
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
            <label htmlFor="settings-hijri-offset" className="block text-xs font-medium mb-1.5 text-[var(--d360-text-secondary)]">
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
      </section>

      {/* Typography & Accessibility */}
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
            max={40}
            step={2}
            value={preferences.arabicFontSize}
            onChange={(e) => onUpdatePreferences({ arabicFontSize: Number(e.target.value) })}
            className="w-full accent-[var(--d360-emerald)]"
          />
          <p
            className="font-arabic text-right text-[var(--d360-gold)] pt-1"
            style={{ fontSize: `${preferences.arabicFontSize}px` }}
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        </div>

        <div className="divide-y divide-[var(--d360-border-subtle)]">
          {(
            [
              ['use24HourTime', t.settings.timeFormat],
              ['hapticFeedback', t.settings.hapticFeedback],
              ['tasbihSound', t.settings.tasbihSound],
              ['reducedMotion', t.settings.reducedMotion],
              ['highContrast', t.settings.highContrast],
            ] as const
          ).map(([prefKey, label]) => {
            const enabled = preferences[prefKey];
            return (
              <div
                key={prefKey}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <span className="text-sm">{label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={label}
                  onClick={() => onUpdatePreferences({ [prefKey]: !enabled })}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    enabled ? 'bg-[#046A4E]' : 'bg-[var(--d360-border)]'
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

      {/* Application Controls */}
      <section className="d360-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold">{t.settings.appControls}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton language={lang} variant="settings" />
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] px-4 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-[var(--d360-emerald)]" />
            <span>{t.settings.replayOnboarding}</span>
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
