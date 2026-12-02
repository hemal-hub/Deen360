import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CircleDot,
  Compass,
  MapPin,
  MessageSquareText,
  Moon,
  ScrollText,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  CITY_PRESETS,
  HIJRI_MONTHS,
  PRAYER_LABELS,
  getText,
} from '../data/i18n';
import { HADITH_COLLECTION } from '../data/hadithData';
import { QURAN_SURAHS } from '../data/quranData';
import type {
  AppRoute,
  DeenAppState,
  HijriDate,
  NextPrayerInfo,
  ObligatoryPrayerKey,
  PrayerScheduleItem,
} from '../types';
import { formatCountdown, toBengaliDigits } from '../utils/islamicMath';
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
  onNavigate,
  onOpenSurah,
}: HomeDashboardProps) {
  const { preferences } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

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

  // Deterministic Verse & Hadith of the day based on day-of-year
  const daySeed = nowDate.getDate() + nowDate.getMonth() * 31;
  const featuredSurah = QURAN_SURAHS[daySeed % QURAN_SURAHS.length];
  const featuredAyah = featuredSurah.ayahs[0];
  const featuredHadith = HADITH_COLLECTION[daySeed % HADITH_COLLECTION.length];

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
      route: 'ramadan',
      title: t.nav.ramadan,
      subtitle: isBn ? `${toBengaliDigits(fastedDaysCount)}/৩০ রোজা` : `${fastedDaysCount}/30 fasts logged`,
      Icon: Moon,
      accent: 'text-[var(--d360-emerald)]',
    },
    {
      route: 'calendar',
      title: t.nav.calendar,
      subtitle: hijriFormatted,
      Icon: Calendar,
      accent: 'text-[var(--d360-gold)]',
    },
    {
      route: 'ai',
      title: t.nav.ai,
      subtitle: isBn ? 'কুরআন ও সুন্নাহ প্রশ্নোত্তর' : 'Islamic Q&A',
      Icon: MessageSquareText,
      accent: 'text-[var(--d360-emerald)]',
    },
    {
      route: 'quran',
      title: t.nav.quran,
      subtitle: isBn ? 'আরবি ও বাংলা পাঠ' : 'Arabic & Bengali',
      Icon: BookOpen,
      accent: 'text-[var(--d360-gold)]',
    },
  ];

  return (
    <div className="space-y-8" data-testid="home-dashboard">
      {/* Greeting & Date Header */}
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
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[var(--d360-text-secondary)]">
          <span>{gregorianFormatted}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-1 font-medium text-[var(--d360-text)] hover:text-[var(--d360-emerald)] transition-colors"
          >
            <MapPin className="h-3.5 w-3.5 text-[var(--d360-gold)]" />
            <span>{locationLabel}</span>
          </button>
        </div>
      </div>

      {/* Primary Focal Anchor: Prayer Countdown Hero Card */}
      <section
        aria-label={t.home.nextPrayer}
        className="relative overflow-hidden rounded-3xl border border-[#0D5944]/40 text-white shadow-xl"
      >
        <ResilientHeroImage
          src={HERO_ARCH_IMG}
          alt="Serene emerald ceramic and limestone mosque courtyard archway at dusk"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Measured deep emerald scrim for guaranteed WCAG AA+ text contrast */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#02241B]/92 via-[#043C2D]/85 to-[#021913]/92"
          aria-hidden="true"
        />
        <IslamicLatticePattern className="absolute inset-0 text-[#E5C16F]/[0.06]" />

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
                <span className="font-arabic text-2xl sm:text-3xl text-[#E8C574]">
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

          {/* Solar window progress bar */}
          <div className="space-y-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#E5C16F] transition-transform duration-500"
                style={{ width: `${Math.round(nextPrayer.progressRatio * 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[#C6DCD3]">
              <span>{t.home.todaySchedule}</span>
              <span>{t.home.prayerTrackerHint}</span>
            </div>
          </div>

          {/* 6-slot Prayer Schedule Row with 1-tap Prayer Logging */}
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
                      <Sun className="h-3.5 w-3.5 text-[#E8C574]" />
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
                      ? 'border-[#10B981]/70 bg-[#10B981]/22 text-white'
                      : isNext
                        ? 'border-[#E8C574]/80 bg-[#E8C574]/16 text-white'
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
                          ? 'border-[#10B981] bg-[#10B981] text-[#03261D]'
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

      {/* Today's Spiritual Rhythm — Clean 4-column summary strip */}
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
              {isBn
                ? `${toBengaliDigits(loggedToday.length)}/৫`
                : `${loggedToday.length}/5`}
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
              {t.home.ramadanFasts}
            </p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--d360-text)]">
              {isBn
                ? `${toBengaliDigits(fastedDaysCount)}/৩০`
                : `${fastedDaysCount}/30`}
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

      {/* Two-Column Editorial Section: Verse of the Day & Daily Hadith */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Verse of the Day */}
        <article className="d360-card rounded-3xl overflow-hidden flex flex-col justify-between">
          <div className="relative h-36 overflow-hidden">
            <ResilientHeroImage
              src={MANUSCRIPT_IMG}
              alt="Emerald prayer beads beside gold-illuminated Quran cover on warm travertine"
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#06211A]/90 via-[#06211A]/40 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 text-xs font-medium text-[#E8C574]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.home.verseOfTheDay}</span>
              </div>
              <span className="text-xs text-[#DCE8E3]">
                {isBn ? featuredSurah.nameBn : featuredSurah.nameEn} ·{' '}
                {featuredSurah.number}:{featuredAyah.numberInSurah}
              </span>
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <p className="font-arabic text-2xl sm:text-[26px] leading-[2.05] text-right text-[var(--d360-text)]">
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

        {/* Prophetic Wisdom / Daily Hadith */}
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

            <p className="font-arabic text-xl sm:text-2xl leading-[2.05] text-right text-[var(--d360-text)]">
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
    </div>
  );
}
