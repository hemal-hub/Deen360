import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Calculator,
  Check,
  ChevronDown,
  CircleDot,
  Compass,
  HeartHandshake,
  LocateFixed,
  MapPin,
  Moon,
  ScrollText,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  CITY_PRESETS,
  HIJRI_MONTHS,
  PRAYER_LABELS,
  getText,
} from '../data/i18n';
import { HADITH_COLLECTION } from '../data/hadithData';
import { MASNOON_DUAS } from '../data/islamicLibrary';
import { QURAN_SURAHS } from '../data/quranData';
import type {
  AppRoute,
  DeenAppState,
  HijriDate,
  NextPrayerInfo,
  ObligatoryPrayerKey,
  PrayerScheduleItem,
  UserPreferences,
} from '../types';
import {
  calculateTahajjudWindow,
  findNearestCity,
  formatCountdown,
  gregorianToBengaliDate,
  toBengaliDigits,
} from '../utils/islamicMath';
import { IslamicLatticePattern, ResilientHeroImage } from './IslamicMotifs';

const HERO_ARCH_IMG = '/src/assets/images/hero_masjid_arch_1796134142529.jpg';
const MANUSCRIPT_IMG = '/src/assets/images/quran_manuscript_surface_1796134145176.jpg';

interface HomeDashboardProps {
  state: DeenAppState;
  schedule: PrayerScheduleItem[];
  nextPrayer: NextPrayerInfo;
  hijriDate: HijriDate;
  todayKey: string;
  nowDate: Date;
  onTogglePrayer: (prayer: ObligatoryPrayerKey) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenSurah: (surahNumber: number) => void;
}

export function HomeDashboard({
  state,
  schedule,
  nextPrayer,
  hijriDate,
  todayKey,
  nowDate,
  onTogglePrayer,
  onUpdatePreferences,
  onNavigate,
  onOpenSurah,
}: HomeDashboardProps) {
  const { preferences } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const [districtSearch, setDistrictSearch] = useState('');
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [detectingGps, setDetectingGps] = useState(false);

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return CITY_PRESETS;
    return CITY_PRESETS.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameBn.includes(q) ||
        c.countryEn.toLowerCase().includes(q) ||
        c.countryBn.includes(q)
    );
  }, [districtSearch]);

  const handleAutoDetectDistrict = () => {
    if (!('geolocation' in navigator)) {
      setGeoNotice(
        isBn ? 'এই ব্রাউজারে জিপিএস সমর্থিত নয়।' : 'GPS is not supported in this browser.'
      );
      return;
    }
    setDetectingGps(true);
    setGeoNotice(isBn ? 'আপনার জেলা খোঁজা হচ্ছে...' : 'Detecting your district...');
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
          setGeoNotice(
            isBn
              ? `আপনার জেলা নির্বাচিত হয়েছে: ${nearest.city.nameBn}`
              : `Selected district: ${nearest.city.nameEn}`
          );
          window.setTimeout(() => setShowDistrictModal(false), 700);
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
          setGeoNotice(isBn ? 'জিপিএস অবস্থান সংরক্ষিত হয়েছে।' : 'GPS coordinates saved.');
          window.setTimeout(() => setShowDistrictModal(false), 700);
        }
        setDetectingGps(false);
      },
      () => {
        setDetectingGps(false);
        setGeoNotice(
          isBn
            ? 'জিপিএস অনুমতি পাওয়া যায়নি। নিচের তালিকা থেকে আপনার জেলা নির্বাচন করুন।'
            : 'Location permission declined. Choose your district from the list below.'
        );
      },
      { timeout: 8000 }
    );
  };

  const city =
    CITY_PRESETS.find((c) => c.id === preferences.cityId) ?? CITY_PRESETS[0];
  const locationLabel = preferences.customLocation
    ? preferences.customLocation.name
    : isBn
      ? `${city.nameBn}, ${city.countryBn}`
      : `${city.nameEn}, ${city.countryEn}`;

  const hijriMonth = HIJRI_MONTHS[hijriDate.month - 1] ?? HIJRI_MONTHS[0];
  const hijriFormatted = isBn
    ? `${toBengaliDigits(hijriDate.day)} ${hijriMonth.bn} ${toBengaliDigits(hijriDate.year)} হি.`
    : `${hijriDate.day} ${hijriMonth.en} ${hijriDate.year} AH`;

  const bengaliDate = gregorianToBengaliDate(nowDate);
  const bengaliFormatted = isBn
    ? `${toBengaliDigits(bengaliDate.day)} ${bengaliDate.monthBn} ${toBengaliDigits(bengaliDate.year)} বঙ্গাব্দ`
    : `${bengaliDate.day} ${bengaliDate.monthEn} ${bengaliDate.year} BS`;

  const gregorianFormatted = nowDate.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const loggedToday = state.prayersLoggedByDate[todayKey] ?? [];
  const nextPrayerLabel = PRAYER_LABELS[nextPrayer.nextKey];
  const currentPrayerLabel = PRAYER_LABELS[nextPrayer.currentKey];
  const nextScheduleItem = schedule.find((item) => item.key === nextPrayer.nextKey);
  const countdownText = formatCountdown(nextPrayer.secondsRemaining);
  const tahajjud = calculateTahajjudWindow(schedule);

  const daySeed = nowDate.getDate() + nowDate.getMonth() * 31;
  const featuredSurah = QURAN_SURAHS[daySeed % QURAN_SURAHS.length];
  const featuredAyah = featuredSurah.ayahs[0];
  const featuredHadith = HADITH_COLLECTION[daySeed % HADITH_COLLECTION.length];
  const featuredDua = MASNOON_DUAS[daySeed % MASNOON_DUAS.length];

  const todayTasbih =
    state.tasbih.lastDateKey === todayKey ? state.tasbih.todayTotal : 0;
  const todayVerses =
    state.versesReadToday.dateKey === todayKey ? state.versesReadToday.count : 0;
  const fastedDaysCount = Object.values(state.ramadanFasts).filter(
    (s) => s === 'fasted'
  ).length;

  const quickTools: Array<{
    route: AppRoute;
    title: string;
    subtitle: string;
    Icon: typeof Compass;
    accent: string;
  }> = [
    {
      route: 'qibla',
      title: t.nav.qibla,
      subtitle: isBn ? 'কাবার নির্ভুল দিক' : 'Kaaba bearing',
      Icon: Compass,
      accent: 'text-[var(--d360-emerald)]',
    },
    {
      route: 'tasbih',
      title: t.nav.tasbih,
      subtitle: isBn ? `${toBengaliDigits(todayTasbih)} জিকির আজ` : `${todayTasbih} counted today`,
      Icon: CircleDot,
      accent: 'text-[var(--d360-gold)]',
    },
    {
      route: 'duas',
      title: t.nav.duas,
      subtitle: isBn ? 'মাসনূন দোয়া সম্ভার' : 'Masnoon Duas',
      Icon: HeartHandshake,
      accent: 'text-[var(--d360-emerald)]',
    },
    {
      route: 'zakat',
      title: t.nav.zakat,
      subtitle: isBn ? 'নিসাব ও ফিতরা হিসাব' : 'Nisab & Fitra',
      Icon: Calculator,
      accent: 'text-[var(--d360-gold)]',
    },
    {
      route: 'asmaul',
      title: t.nav.asmaul,
      subtitle: isBn ? 'আসমাউল হুসনা' : 'Asmaul Husna',
      Icon: Sparkles,
      accent: 'text-[var(--d360-emerald)]',
    },
    preferences.ramadanModeEnabled
      ? {
          route: 'ramadan',
          title: t.nav.ramadan,
          subtitle: isBn
            ? `${toBengaliDigits(fastedDaysCount)}/৩০ রোজা`
            : `${fastedDaysCount}/30 fasts logged`,
          Icon: Moon,
          accent: 'text-[var(--d360-gold)]',
        }
      : {
          route: 'guides',
          title: t.nav.guides,
          subtitle: isBn ? 'অযু, নামাজ ও হজ' : 'Wudu, Salah, Hajj',
          Icon: BookOpenCheck,
          accent: 'text-[var(--d360-gold)]',
        },
  ];

  const tahajjudRange = preferences.use24HourTime
    ? `${tahajjud.start24h} – ${tahajjud.end24h}`
    : `${tahajjud.start12h} – ${tahajjud.end12h}`;

  return (
    <div className="space-y-8" data-testid="home-dashboard">
      {/* Greeting & Tri-Calendar Date Header (Hijri · Bengali · Gregorian) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-[var(--d360-emerald)]">
            {preferences.displayName.trim()
              ? `${t.greeting}, ${preferences.displayName.trim()}`
              : t.greeting}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            {hijriFormatted}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--d360-text-secondary)]">
            {bengaliFormatted} · {gregorianFormatted}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[var(--d360-text-secondary)]">
          <button
            type="button"
            data-testid="home-district-button"
            onClick={() => {
              setGeoNotice(null);
              setDistrictSearch('');
              setShowDistrictModal(true);
            }}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-3 py-1.5 font-medium text-[var(--d360-text)] hover:border-[var(--d360-emerald)] transition-colors"
          >
            <MapPin className="h-3.5 w-3.5 text-[var(--d360-gold)]" />
            <span>{locationLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--d360-text-muted)]" />
          </button>
        </div>
      </div>

      {/* Quick 64-District & GPS Picker Modal */}
      {showDistrictModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isBn ? 'আপনার জেলা নির্বাচন করুন' : 'Select Your District'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4"
        >
          <div className="d360-card w-full max-w-lg max-h-[82svh] rounded-3xl p-5 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  {isBn ? 'আপনার জেলা নির্বাচন করুন' : 'Choose Your District'}
                </h2>
                <p className="text-xs text-[var(--d360-text-muted)]">
                  {isBn
                    ? 'বাংলাদেশের ৬৪ জেলা ও আন্তর্জাতিক শহর (নামাজ ও কিবলার সঠিক সময়ের জন্য)'
                    : 'All 64 Bangladesh districts & global cities for exact prayer times'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowDistrictModal(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[var(--d360-border)] text-[var(--d360-text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAutoDetectDistrict}
              disabled={detectingGps}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#064E3B] hover:bg-[#053E2F] px-4 text-xs sm:text-sm font-semibold text-white transition-colors disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4" />
              <span>
                {detectingGps
                  ? isBn
                    ? 'জিপিএস দিয়ে খোঁজা হচ্ছে...'
                    : 'Detecting via GPS...'
                  : isBn
                    ? 'আমার জেলা স্বয়ংক্রিয়ভাবে নির্ণয় করুন (GPS)'
                    : 'Auto-Detect My District (GPS)'}
              </span>
            </button>

            {geoNotice && (
              <p className="rounded-xl bg-[var(--d360-emerald-soft)] px-3 py-2 text-xs text-[var(--d360-emerald)]">
                {geoNotice}
              </p>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--d360-text-muted)]" />
              <input
                type="search"
                value={districtSearch}
                onChange={(e) => setDistrictSearch(e.target.value)}
                placeholder={isBn ? 'জেলার নাম লিখুন (যেমন: সিলেট, বগুড়া, যশোর)...' : 'Search district (e.g., Sylhet, Bogura, Jashore)...'}
                className="w-full min-h-[44px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] pl-10 pr-4 text-sm text-[var(--d360-text)]"
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-2 pr-1">
              {filteredDistricts.map((item) => {
                const isSelected = !preferences.customLocation && preferences.cityId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onUpdatePreferences({
                        cityId: item.id,
                        customLocation: null,
                        calculationMethod: item.defaultMethod,
                      });
                      setShowDistrictModal(false);
                    }}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] font-semibold text-[var(--d360-emerald)]'
                        : 'border-[var(--d360-border)] bg-[var(--d360-surface)] hover:border-[var(--d360-emerald)]/50'
                    }`}
                  >
                    <span className="truncate">{isBn ? item.nameBn : item.nameEn}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Primary Focal Anchor: Prayer Countdown Hero Card */}
      <section
        aria-label={t.home.nextPrayer}
        className="relative overflow-hidden rounded-3xl border border-[#064E3B]/40 text-white shadow-xl"
      >
        {!preferences.lowDataMode && (
          <ResilientHeroImage
            src={HERO_ARCH_IMG}
            alt="Serene emerald ceramic and limestone mosque courtyard archway at dusk"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#064E3B]/94 via-[#05382B]/88 to-[#071C18]/95"
          aria-hidden="true"
        />
        <IslamicLatticePattern className="absolute inset-0 text-[#D4AF37]/[0.07]" />

        <div className="relative z-10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D6E6DF]">
                <span>{t.home.nextPrayer}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.home.currentPeriod}:{' '}
                  {isBn ? currentPrayerLabel.bn : currentPrayerLabel.en}
                </span>
              </div>
              <div className="flex items-baseline gap-3.5 flex-wrap">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  {isBn ? nextPrayerLabel.bn : nextPrayerLabel.en}
                </h2>
                <span className="font-arabic text-2xl sm:text-3xl text-[#D4AF37]">
                  {nextPrayerLabel.ar}
                </span>
              </div>
              {nextScheduleItem && (
                <p className="text-sm text-[#CBE0D7]">
                  {isBn ? 'শুরু হবে' : 'Begins at'}{' '}
                  <span className="font-mono-tabular font-semibold text-white">
                    {isBn
                      ? toBengaliDigits(
                          preferences.use24HourTime
                            ? nextScheduleItem.formatted24h
                            : nextScheduleItem.formatted12h
                        )
                      : preferences.use24HourTime
                        ? nextScheduleItem.formatted24h
                        : nextScheduleItem.formatted12h}
                  </span>
                </p>
              )}
            </div>

            <div className="md:text-right">
              <p className="text-xs font-medium text-[#CBE0D7]">{t.home.remaining}</p>
              <p
                className="mt-1 font-mono-tabular text-4xl sm:text-5xl font-semibold tracking-tight text-[#F6E4B8]"
                data-testid="prayer-countdown"
              >
                {isBn ? toBengaliDigits(countdownText) : countdownText}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#D4AF37] transition-transform duration-500"
                style={{ width: `${Math.round(nextPrayer.progressRatio * 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[#C6DCD3]">
              <span>
                {isBn ? 'তাহাজ্জুদ (শেষ তৃতীয়াংশ):' : 'Tahajjud (Last Third):'}{' '}
                <strong className="font-mono-tabular text-[#F6E4B8]">
                  {isBn ? toBengaliDigits(tahajjudRange) : tahajjudRange}
                </strong>
              </span>
              <span>{t.home.prayerTrackerHint}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {schedule.map((item) => {
              const label = PRAYER_LABELS[item.key];
              const isNext = item.key === nextPrayer.nextKey;
              const isLogged =
                item.isObligatory &&
                loggedToday.includes(item.key as ObligatoryPrayerKey);
              const timeStr = preferences.use24HourTime
                ? item.formatted24h
                : item.formatted12h;

              if (!item.isObligatory) {
                return (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-white/12 bg-white/[0.06] px-3.5 py-3 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between text-xs text-[#C8DDD4]">
                      <span>{isBn ? label.bn : label.en}</span>
                      <Sun className="h-3.5 w-3.5 text-[#D4AF37]" />
                    </div>
                    <p className="mt-2 font-mono-tabular text-sm font-semibold text-white">
                      {isBn ? toBengaliDigits(timeStr) : timeStr}
                    </p>
                  </div>
                );
              }

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onTogglePrayer(item.key as ObligatoryPrayerKey)}
                  aria-pressed={isLogged}
                  aria-label={`${isBn ? label.bn : label.en} ${timeStr} — ${
                    isLogged ? t.home.prayed : t.home.markPrayed
                  }`}
                  className={`min-h-[74px] rounded-2xl border px-3.5 py-3 text-left transition-all flex flex-col justify-between ${
                    isLogged
                      ? 'border-[#10B981]/75 bg-[#10B981]/22 text-white'
                      : isNext
                        ? 'border-[#D4AF37]/80 bg-[#D4AF37]/16 text-white'
                        : 'border-white/14 bg-white/[0.07] hover:bg-white/[0.12] text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="text-xs font-medium text-[#E0EFE8]">
                      {isBn ? label.bn : label.en}
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        isLogged
                          ? 'border-[#10B981] bg-[#10B981] text-[#071C18]'
                          : 'border-white/30 text-transparent'
                      }`}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  </div>
                  <p className="mt-2 font-mono-tabular text-sm font-semibold">
                    {isBn ? toBengaliDigits(timeStr) : timeStr}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Real Personal Worship Progress (Zero Fake Stats) */}
      <section aria-label={t.home.dailyProgress}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="d360-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--d360-text-muted)]">
              {t.home.prayersLogged}
            </p>
            <p
              className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-emerald)]"
              data-testid="prayers-logged-count"
            >
              {isBn ? `${toBengaliDigits(loggedToday.length)}/৫` : `${loggedToday.length}/5`}
            </p>
          </div>
          <div className="d360-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--d360-text-muted)]">
              {t.home.tasbihCount}
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-gold)]">
              {isBn
                ? `${toBengaliDigits(todayTasbih)}/${toBengaliDigits(preferences.dailyTasbihGoal)}`
                : `${todayTasbih}/${preferences.dailyTasbihGoal}`}
            </p>
          </div>
          <div className="d360-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--d360-text-muted)]">
              {t.home.versesRead}
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-text)]">
              {isBn
                ? `${toBengaliDigits(todayVerses)}/${toBengaliDigits(preferences.dailyQuranGoal)}`
                : `${todayVerses}/${preferences.dailyQuranGoal}`}
            </p>
          </div>
          <div className="d360-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--d360-text-muted)]">
              {isBn ? 'কুরআন খতম (পারা)' : 'Khatam Progress'}
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-text)]">
              {isBn
                ? `${toBengaliDigits(state.khatamCompletedJuz.length)}/৩০`
                : `${state.khatamCompletedJuz.length}/30`}
            </p>
          </div>
        </div>
      </section>

      {/* Essential Worship Tools Grid */}
      <section aria-labelledby="quick-tools-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="quick-tools-heading" className="text-lg font-semibold tracking-tight">
            {t.home.quickTools}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="min-h-[44px] inline-flex items-center gap-1 text-xs font-semibold text-[var(--d360-emerald)] hover:underline"
          >
            <span>{isBn ? 'সব দেখুন' : 'All tools'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickTools.map(({ route, title, subtitle, Icon, accent }) => (
            <button
              key={route}
              type="button"
              onClick={() => onNavigate(route)}
              className="d360-card group min-h-[104px] rounded-2xl p-4 text-left flex flex-col justify-between hover:border-[var(--d360-emerald)]/60 transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--d360-surface-muted)] group-hover:bg-[var(--d360-emerald-soft)] transition-colors">
                <Icon className={`h-5 w-5 ${accent}`} />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold leading-snug">{title}</p>
                <p className="mt-0.5 text-xs text-[var(--d360-text-muted)] truncate">
                  {subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Daily Verse & Daily Hadith */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <article className="d360-card rounded-3xl overflow-hidden flex flex-col justify-between">
          <div className="relative h-36 overflow-hidden bg-[#064E3B]">
            {!preferences.lowDataMode && (
              <ResilientHeroImage
                src={MANUSCRIPT_IMG}
                alt="Emerald prayer beads beside gold-illuminated Quran cover on warm travertine"
                className="h-full w-full object-cover"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#071C18]/92 via-[#064E3B]/45 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{t.home.verseOfTheDay}</span>
              </div>
              <span className="text-xs text-[#DCE8E3]">
                {isBn ? featuredSurah.nameBn : featuredSurah.nameEn} · {featuredSurah.number}:
                {featuredAyah.numberInSurah}
              </span>
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <p className="font-quran text-2xl sm:text-[26px] leading-[2.1] text-right text-[var(--d360-text)]">
                {featuredAyah.arabic}
              </p>
              <p className="font-bengali text-sm sm:text-[15px] leading-relaxed text-[var(--d360-text)]">
                {featuredAyah.bengali}
              </p>
              <p className="text-sm leading-relaxed text-[var(--d360-text-secondary)]">
                {featuredAyah.english}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--d360-border-subtle)] flex items-center justify-between">
              <span className="text-xs text-[var(--d360-text-muted)]">
                {featuredSurah.revelationType} · {featuredSurah.totalAyahs} {t.quran.ayahs}
              </span>
              <button
                type="button"
                onClick={() => onOpenSurah(featuredSurah.number)}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--d360-emerald)] hover:underline"
              >
                <span>{t.home.readSurah}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </article>

        <article className="d360-card rounded-3xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--d360-text-muted)]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--d360-gold)]">
                <ScrollText className="h-3.5 w-3.5" />
                {t.home.hadithOfTheDay}
              </span>
              <span>
                {featuredHadith.grade} · {featuredHadith.collection}{' '}
                {featuredHadith.referenceNumber}
              </span>
            </div>

            <p className="font-quran text-xl sm:text-2xl leading-[2.1] text-right text-[var(--d360-text)]">
              {featuredHadith.arabic}
            </p>

            <p className="font-bengali text-sm sm:text-[15px] leading-relaxed text-[var(--d360-text)]">
              {featuredHadith.bengali}
            </p>

            <p className="text-sm leading-relaxed text-[var(--d360-text-secondary)]">
              “{featuredHadith.english}”
            </p>
          </div>

          <div className="pt-4 border-t border-[var(--d360-border-subtle)] flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--d360-text-muted)] truncate">
              {t.hadith.narrator}:{' '}
              {isBn ? featuredHadith.narratorBn : featuredHadith.narratorEn}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('hadith')}
              className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--d360-emerald)] hover:underline"
            >
              <span>{t.home.exploreHadith}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </div>

      {/* Daily Masnoon Dua */}
      <article className="d360-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--d360-emerald)]">
              <HeartHandshake className="h-3.5 w-3.5" />
              {isBn ? 'আজকের মাসনূন দোয়া' : 'Daily Masnoon Dua'}
            </p>
            <h2 className="mt-1 text-base font-semibold text-[var(--d360-text)]">
              {isBn ? featuredDua.titleBn : featuredDua.titleEn}
            </h2>
          </div>
          <span className="text-xs font-medium text-[var(--d360-gold)]">
            {isBn ? featuredDua.sourceBn : featuredDua.sourceEn}
          </span>
        </div>

        <p className="font-quran text-2xl leading-[2.1] text-right text-[var(--d360-text)]">
          {featuredDua.arabic}
        </p>

        <p className="text-sm leading-relaxed text-[var(--d360-text-secondary)]">
          {isBn ? featuredDua.bengali : featuredDua.english}
        </p>

        <div className="flex justify-end border-t border-[var(--d360-border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => onNavigate('duas')}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--d360-emerald)] hover:underline"
          >
            <span>{isBn ? 'সকল দোয়া দেখুন' : 'Explore All Duas'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    </div>
  );
}
