import { Check, Moon, Sunrise, Sunset } from 'lucide-react';
import { getText } from '../data/i18n';
import { RAMADAN_DUAS } from '../data/ramadanData';
import { DEFAULT_CHECKLIST } from '../store/useDeenStore';
import type {
  DeenAppState,
  PrayerScheduleItem,
  RamadanChecklistState,
  RamadanDayStatus,
} from '../types';
import { toBengaliDigits } from '../utils/islamicMath';
import { IslamicLatticePattern, ResilientHeroImage } from './IslamicMotifs';

const RAMADAN_HERO_IMG = '/src/assets/images/ramadan_crescent_lantern_1796134142913.jpg';

interface RamadanDashboardProps {
  state: DeenAppState;
  schedule: PrayerScheduleItem[];
  todayKey: string;
  onCycleDay: (dayNumber: number) => void;
  onToggleChecklist: (key: keyof RamadanChecklistState) => void;
}

export function RamadanDashboard({
  state,
  schedule,
  todayKey,
  onCycleDay,
  onToggleChecklist,
}: RamadanDashboardProps) {
  const { preferences, ramadanFasts, ramadanChecklistByDate } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const fajr = schedule.find((s) => s.key === 'fajr');
  const maghrib = schedule.find((s) => s.key === 'maghrib');

  const sehriTime = fajr
    ? preferences.use24HourTime
      ? fajr.formatted24h
      : fajr.formatted12h
    : '--:--';
  const iftarTime = maghrib
    ? preferences.use24HourTime
      ? maghrib.formatted24h
      : maghrib.formatted12h
    : '--:--';

  const fastedCount = Object.values(ramadanFasts).filter((s) => s === 'fasted').length;
  const missedCount = Object.values(ramadanFasts).filter((s) => s === 'missed').length;
  const todayChecklist = ramadanChecklistByDate[todayKey] ?? DEFAULT_CHECKLIST;

  const checklistItems: Array<{
    key: keyof RamadanChecklistState;
    en: string;
    bn: string;
  }> = [
    { key: 'suhoor', en: 'Suhoor & Intention before Fajr', bn: 'ফজরের আগে সেহরি ও নিয়ত' },
    { key: 'quranJuz', en: 'Daily Quran Juz / Recitation', bn: 'দৈনিক কুরআন তিলাওয়াত (পারা)' },
    { key: 'iftarDua', en: 'Heartfelt Dua before Iftar', bn: 'ইফতারের আগে দোয়া ও ইস্তিগফার' },
    { key: 'taraweeh', en: 'Taraweeh / Qiyam al-Layl', bn: 'তারাবীহ ও কিয়ামুল লাইল' },
    { key: 'sadaqah', en: 'Daily Charity (Sadaqah)', bn: 'দৈনিক দান-সদকা' },
    { key: 'tahajjud', en: 'Tahajjud Night Prayer', bn: 'তাহাজ্জুদ নামাজ' },
  ];

  const fmt = (val: string | number) => (isBn ? toBengaliDigits(val) : String(val));

  return (
    <div className="space-y-7" data-testid="ramadan-dashboard">
      {/* Ramadan Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#0D5944]/40 text-white shadow-xl">
        <ResilientHeroImage
          src={RAMADAN_HERO_IMG}
          alt="Antique brass Islamic lantern glowing under a crescent moon on dark emerald marble"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#021C15]/95 via-[#032D22]/85 to-[#021913]/72"
          aria-hidden="true"
        />
        <IslamicLatticePattern className="absolute inset-0 text-[#E8C574]/[0.05]" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#E8C574]">
              <Moon className="h-3.5 w-3.5" />
              <span>{t.ramadan.title}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              {isBn ? 'রহমত, মাগফিরাত ও নাজাতের মাস' : 'Month of Mercy, Quran & Reflection'}
            </h1>
            <p className="text-sm text-[#CBE0D7]">{t.ramadan.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
            <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-xs text-[#CBE0D7]">
                <Sunrise className="h-3.5 w-3.5 text-[#E8C574]" />
                <span>{t.ramadan.sehriEnds}</span>
              </div>
              <p className="mt-2 font-mono-tabular text-xl font-bold text-white">
                {fmt(sehriTime)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8C574]/40 bg-[#E8C574]/14 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-xs text-[#F5E3B8]">
                <Sunset className="h-3.5 w-3.5 text-[#E8C574]" />
                <span>{t.ramadan.iftarTime}</span>
              </div>
              <p className="mt-2 font-mono-tabular text-xl font-bold text-[#F8E7BF]">
                {fmt(iftarTime)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid: 30-Day Fasting Tracker + Daily Ibadah Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 30-Day Tracker */}
        <section className="lg:col-span-7 d360-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">{t.ramadan.fastingTracker}</h2>
              <p className="text-xs text-[var(--d360-text-muted)] mt-0.5">
                {t.ramadan.fastingHint}
              </p>
            </div>
            <div className="text-xs text-[var(--d360-text-secondary)] font-mono-tabular">
              <span className="font-semibold text-[var(--d360-emerald)]">
                {fmt(fastedCount)}/{fmt(30)} {t.ramadan.fastedCount}
              </span>
              {missedCount > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="text-amber-600 dark:text-amber-400">
                    {fmt(missedCount)} {isBn ? 'কাজা' : 'Qada'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
            {Array.from({ length: 30 }).map((_, idx) => {
              const day = idx + 1;
              const status: RamadanDayStatus = ramadanFasts[day] ?? 'upcoming';
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => onCycleDay(day)}
                  aria-label={`Ramadan day ${day}, status: ${status}`}
                  className={`min-h-[52px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                    status === 'fasted'
                      ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)] font-semibold'
                      : status === 'missed'
                        ? 'border-amber-500/50 bg-amber-500/12 text-amber-700 dark:text-amber-300 font-semibold'
                        : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:border-[var(--d360-emerald)]/50'
                  }`}
                >
                  <span className="font-mono-tabular text-sm">{fmt(day)}</span>
                  <span className="text-[10px] leading-none">
                    {status === 'fasted'
                      ? isBn
                        ? 'রাখা'
                        : 'Fasted'
                      : status === 'missed'
                        ? isBn
                          ? 'কাজা'
                          : 'Qada'
                        : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Ibadah Checklist */}
        <section className="lg:col-span-5 d360-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-semibold">{t.ramadan.dailyChecklist}</h2>
          <div className="divide-y divide-[var(--d360-border-subtle)]">
            {checklistItems.map((item) => {
              const checked = todayChecklist[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleChecklist(item.key)}
                  aria-pressed={checked}
                  className="w-full min-h-[52px] py-3 flex items-center justify-between gap-3 text-left group"
                >
                  <span
                    className={`text-sm transition-colors ${
                      checked
                        ? 'line-through text-[var(--d360-text-muted)]'
                        : 'text-[var(--d360-text)] group-hover:text-[var(--d360-emerald)]'
                    }`}
                  >
                    {isBn ? item.bn : item.en}
                  </span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      checked
                        ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald)] text-white'
                        : 'border-[var(--d360-border)] text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Essential Ramadan Duas */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t.ramadan.duasTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {RAMADAN_DUAS.map((dua) => (
            <article key={dua.id} className="d360-card rounded-2xl p-5 space-y-3.5">
              <h3 className="text-sm font-semibold text-[var(--d360-emerald)]">
                {isBn ? dua.titleBn : dua.titleEn}
              </h3>
              <p className="font-arabic text-2xl leading-[2] text-right text-[var(--d360-text)]">
                {dua.arabic}
              </p>
              <p className="text-xs italic text-[var(--d360-text-muted)]">{dua.transliteration}</p>
              <p className="font-bengali text-sm leading-relaxed text-[var(--d360-text)]">
                {dua.bengali}
              </p>
              <p className="text-xs leading-relaxed text-[var(--d360-text-secondary)]">
                {dua.english}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
