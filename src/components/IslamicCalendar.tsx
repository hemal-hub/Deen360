import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Moon } from 'lucide-react';
import { CITY_PRESETS, HIJRI_MONTHS, PRAYER_LABELS, getText } from '../data/i18n';
import { ISLAMIC_EVENTS } from '../data/ramadanData';
import type { UserPreferences } from '../types';
import {
  calculateMonthlyPrayerTimes,
  gregorianToBengaliDate,
  gregorianToHijri,
  toBengaliDigits,
} from '../utils/islamicMath';

interface IslamicCalendarProps {
  preferences: UserPreferences;
}

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

export function IslamicCalendar({ preferences }: IslamicCalendarProps) {
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const now = new Date();
  const [activeTab, setActiveTab] = useState<'calendar' | 'timetable'>('calendar');
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const activeCoords = useMemo(() => {
    if (preferences.customLocation) {
      return {
        lat: preferences.customLocation.lat,
        lng: preferences.customLocation.lng,
        utcOffsetHours: preferences.customLocation.utcOffsetHours,
        label: preferences.customLocation.name,
      };
    }
    const city = CITY_PRESETS.find((c) => c.id === preferences.cityId) ?? CITY_PRESETS[0];
    return {
      lat: city.lat,
      lng: city.lng,
      utcOffsetHours: city.utcOffsetHours,
      label: isBn ? city.nameBn : city.nameEn,
    };
  }, [preferences.cityId, preferences.customLocation, isBn]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{
      date: Date;
      hijri: ReturnType<typeof gregorianToHijri>;
      bengali: ReturnType<typeof gregorianToBengaliDate>;
      isToday: boolean;
      isWhiteDay: boolean;
      eventName?: string;
    } | null> = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(viewYear, viewMonth, day);
      const hijri = gregorianToHijri(date, preferences.hijriOffsetDays);
      const bengali = gregorianToBengaliDate(date);
      const isToday =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();
      const isWhiteDay = hijri.day >= 13 && hijri.day <= 15;
      const matchEvent = ISLAMIC_EVENTS.find(
        (ev) => ev.hijriMonth === hijri.month && ev.hijriDay === hijri.day
      );
      cells.push({
        date,
        hijri,
        bengali,
        isToday,
        isWhiteDay,
        eventName: matchEvent ? (isBn ? matchEvent.nameBn : matchEvent.nameEn) : undefined,
      });
    }

    return cells;
  }, [viewYear, viewMonth, preferences.hijriOffsetDays, isBn]);

  const monthlyTimetable = useMemo(
    () =>
      calculateMonthlyPrayerTimes(
        viewYear,
        viewMonth,
        activeCoords.lat,
        activeCoords.lng,
        activeCoords.utcOffsetHours,
        preferences.calculationMethod,
        preferences.asrMadhhab,
        preferences.prayerOffsets
      ),
    [
      viewYear,
      viewMonth,
      activeCoords.lat,
      activeCoords.lng,
      activeCoords.utcOffsetHours,
      preferences.calculationMethod,
      preferences.asrMadhhab,
      preferences.prayerOffsets,
    ]
  );

  const monthHeaderGreg = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    isBn ? 'bn-BD' : 'en-US',
    { month: 'long', year: 'numeric' }
  );

  const firstCell = calendarCells.find((c) => c !== null);
  const lastCell = [...calendarCells].reverse().find((c) => c !== null);
  const hijriSpanLabel =
    firstCell && lastCell
      ? firstCell.hijri.month === lastCell.hijri.month
        ? `${isBn ? HIJRI_MONTHS[firstCell.hijri.month - 1].bn : HIJRI_MONTHS[firstCell.hijri.month - 1].en} ${firstCell.hijri.year} AH`
        : `${isBn ? HIJRI_MONTHS[firstCell.hijri.month - 1].bn : HIJRI_MONTHS[firstCell.hijri.month - 1].en} – ${isBn ? HIJRI_MONTHS[lastCell.hijri.month - 1].bn : HIJRI_MONTHS[lastCell.hijri.month - 1].en} ${lastCell.hijri.year} AH`
      : '';

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  const fmt = (n: number | string) => (isBn ? toBengaliDigits(n) : String(n));
  const weekdays = isBn ? WEEKDAYS_BN : WEEKDAYS_EN;

  return (
    <div className="space-y-6" data-testid="islamic-calendar">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.calendar.title}</h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
            {isBn
              ? 'হিজরি, বাংলা ও গ্রেগরিয়ান ক্যালেন্ডার এবং মাসিক নামাজের সময়সূচি'
              : 'Hijri, Bengali & Gregorian calendar with full monthly prayer timetable'}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl bg-[var(--d360-surface-muted)] p-1"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calendar'}
            onClick={() => setActiveTab('calendar')}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              activeTab === 'calendar'
                ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                : 'text-[var(--d360-text-secondary)]'
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>{isBn ? 'হিজরি ক্যালেন্ডার' : 'Hijri Calendar'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'timetable'}
            onClick={() => setActiveTab('timetable')}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              activeTab === 'timetable'
                ? 'bg-[var(--d360-surface)] text-[var(--d360-emerald)] shadow-sm'
                : 'text-[var(--d360-text-secondary)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{isBn ? 'মাসিক নামাজের সময়সূচি' : 'Monthly Timetable'}</span>
          </button>
        </div>
      </div>

      {/* Month Navigator */}
      <div className="d360-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight">{monthHeaderGreg}</h2>
          <p className="text-xs font-medium text-[var(--d360-gold)]">
            {hijriSpanLabel} · {activeCoords.label}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToday}
            className="min-h-[40px] rounded-xl border border-[var(--d360-border)] px-3 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            {t.calendar.today}
          </button>
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--d360-border)] hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--d360-border)] hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {activeTab === 'calendar' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 d360-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {weekdays.map((dayName, idx) => (
                <div
                  key={dayName}
                  className={`py-2 text-xs font-semibold ${
                    idx === 5 ? 'text-[var(--d360-emerald)]' : 'text-[var(--d360-text-muted)]'
                  }`}
                >
                  {dayName}
                </div>
              ))}

              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="min-h-[58px]" />;
                }
                return (
                  <div
                    key={cell.date.toISOString()}
                    title={
                      cell.eventName ??
                      `${cell.bengali.day} ${isBn ? cell.bengali.monthBn : cell.bengali.monthEn}`
                    }
                    className={`min-h-[62px] rounded-xl border p-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      cell.isToday
                        ? 'border-[var(--d360-emerald)] bg-[#064E3B] text-white'
                        : cell.eventName
                          ? 'border-[var(--d360-gold)] bg-[var(--d360-gold-soft)] text-[var(--d360-text)]'
                          : cell.isWhiteDay
                            ? 'border-[var(--d360-emerald)]/40 bg-[var(--d360-emerald-soft)]/50 text-[var(--d360-text)]'
                            : 'border-[var(--d360-border-subtle)] bg-[var(--d360-surface)] text-[var(--d360-text)]'
                    }`}
                  >
                    <span className="font-mono-tabular text-sm font-semibold leading-none">
                      {fmt(cell.date.getDate())}
                    </span>
                    <span
                      className={`font-mono-tabular text-[10px] leading-none mt-1 ${
                        cell.isToday
                          ? 'text-[#D4AF37]'
                          : cell.isWhiteDay
                            ? 'text-[var(--d360-emerald)] font-semibold'
                            : 'text-[var(--d360-text-muted)]'
                      }`}
                    >
                      {fmt(cell.hijri.day)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[var(--d360-border-subtle)] flex flex-wrap items-center gap-4 text-xs text-[var(--d360-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Moon className="h-3.5 w-3.5 text-[var(--d360-emerald)]" />
                {t.calendar.sunnahDays}
              </span>
            </div>
          </section>

          <section className="lg:col-span-4 d360-card rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold">{t.calendar.upcomingEvents}</h2>
            <div className="divide-y divide-[var(--d360-border-subtle)]">
              {ISLAMIC_EVENTS.map((ev) => {
                const monthObj = HIJRI_MONTHS[ev.hijriMonth - 1];
                return (
                  <div key={`${ev.hijriMonth}-${ev.hijriDay}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold">{isBn ? ev.nameBn : ev.nameEn}</p>
                      <span className="font-mono-tabular text-xs font-medium text-[var(--d360-gold)] shrink-0">
                        {fmt(ev.hijriDay)} {isBn ? monthObj.bn : monthObj.en}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--d360-text-muted)]">
                      {isBn ? ev.noteBn : ev.noteEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <section className="d360-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[var(--d360-surface-muted)] text-[var(--d360-text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">{isBn ? 'তারিখ' : 'Date'}</th>
                  {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => (
                    <th key={k} className="px-3 py-3 font-semibold whitespace-nowrap">
                      {isBn ? PRAYER_LABELS[k].bn : PRAYER_LABELS[k].en}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--d360-border-subtle)] font-mono-tabular">
                {monthlyTimetable.map(({ date, schedule }) => {
                  const isToday =
                    date.getFullYear() === now.getFullYear() &&
                    date.getMonth() === now.getMonth() &&
                    date.getDate() === now.getDate();
                  return (
                    <tr
                      key={date.toISOString()}
                      className={
                        isToday
                          ? 'bg-[var(--d360-emerald-soft)] font-semibold text-[var(--d360-emerald)]'
                          : 'hover:bg-[var(--d360-surface-muted)]/50'
                      }
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {fmt(date.getDate())}{' '}
                        <span className="text-[var(--d360-text-muted)] font-sans text-xs">
                          {weekdays[date.getDay()]}
                        </span>
                      </td>
                      {schedule.map((item) => (
                        <td key={item.key} className="px-3 py-2.5 whitespace-nowrap">
                          {fmt(preferences.use24HourTime ? item.formatted24h : item.formatted12h)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
