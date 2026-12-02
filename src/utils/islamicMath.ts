import type {
  AsrMadhhab,
  CalculationMethodId,
  HijriDate,
  NextPrayerInfo,
  PrayerKey,
  PrayerScheduleItem,
  TasbihState,
} from '../types';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

export interface CalculationAngles {
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutesAfterMaghrib?: number;
}

export const CALCULATION_METHODS: Record<CalculationMethodId, CalculationAngles> = {
  karachi: { fajrAngle: 18, ishaAngle: 18 },
  mwl: { fajrAngle: 18, ishaAngle: 17 },
  isna: { fajrAngle: 15, ishaAngle: 15 },
  umm_al_qura: { fajrAngle: 18.5, ishaMinutesAfterMaghrib: 90 },
  egyptian: { fajrAngle: 19.5, ishaAngle: 17.5 },
};

function fixAngle(a: number): number {
  const res = a - 360 * Math.floor(a / 360);
  return res < 0 ? res + 360 : res;
}

function fixHour(h: number): number {
  const res = h - 24 * Math.floor(h / 24);
  return res < 0 ? res + 24 : res;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; equationOfTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * DEG2RAD) + 0.02 * Math.sin(2 * g * DEG2RAD));
  const e = 23.439 - 0.00000036 * D;
  const RA =
    Math.atan2(Math.cos(e * DEG2RAD) * Math.sin(L * DEG2RAD), Math.cos(L * DEG2RAD)) *
    RAD2DEG /
    15;
  const eqt = q / 15 - fixHour(RA);
  const decl = Math.asin(Math.sin(e * DEG2RAD) * Math.sin(L * DEG2RAD)) * RAD2DEG;
  return { declination: decl, equationOfTime: eqt };
}

function hourAngleForAltitude(altitudeDeg: number, latDeg: number, declDeg: number): number {
  const numerator =
    Math.sin(altitudeDeg * DEG2RAD) - Math.sin(latDeg * DEG2RAD) * Math.sin(declDeg * DEG2RAD);
  const denominator = Math.cos(latDeg * DEG2RAD) * Math.cos(declDeg * DEG2RAD);
  const ratio = Math.max(-1, Math.min(1, numerator / denominator));
  return (Math.acos(ratio) * RAD2DEG) / 15;
}

export function formatMinutes12h(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function formatMinutes24h(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours24).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  utcOffsetHours: number,
  method: CalculationMethodId,
  madhhab: AsrMadhhab,
  offsets?: Partial<Record<PrayerKey, number>>
): PrayerScheduleItem[] {
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { declination, equationOfTime } = sunPosition(jd + 0.5);
  const methodSpec = CALCULATION_METHODS[method];

  const solarNoonHours = fixHour(12 - equationOfTime + utcOffsetHours - lng / 15);
  const sunriseDelta = hourAngleForAltitude(-0.833, lat, declination);
  const fajrDelta = hourAngleForAltitude(-methodSpec.fajrAngle, lat, declination);

  const shadowFactor = madhhab === 'hanafi' ? 2 : 1;
  const asrAlt =
    Math.atan(1 / (shadowFactor + Math.tan(Math.abs(lat - declination) * DEG2RAD))) * RAD2DEG;
  const asrDelta = hourAngleForAltitude(asrAlt, lat, declination);

  const fajrHours = solarNoonHours - fajrDelta;
  const sunriseHours = solarNoonHours - sunriseDelta;
  const dhuhrHours = solarNoonHours + 2 / 60; // 2-minute safety margin after zenith
  const asrHours = solarNoonHours + asrDelta;
  const maghribHours = solarNoonHours + sunriseDelta;
  const ishaHours = methodSpec.ishaMinutesAfterMaghrib
    ? maghribHours + methodSpec.ishaMinutesAfterMaghrib / 60
    : solarNoonHours + hourAngleForAltitude(-(methodSpec.ishaAngle ?? 18), lat, declination);

  const raw: Array<{ key: PrayerKey; hours: number; isObligatory: boolean }> = [
    { key: 'fajr', hours: fajrHours, isObligatory: true },
    { key: 'sunrise', hours: sunriseHours, isObligatory: false },
    { key: 'dhuhr', hours: dhuhrHours, isObligatory: true },
    { key: 'asr', hours: asrHours, isObligatory: true },
    { key: 'maghrib', hours: maghribHours, isObligatory: true },
    { key: 'isha', hours: ishaHours, isObligatory: true },
  ];

  return raw.map((item) => {
    const manualAdjust = Math.max(-30, Math.min(30, Math.round(offsets?.[item.key] ?? 0)));
    const mins = ((Math.round(fixHour(item.hours) * 60) + manualAdjust) % 1440 + 1440) % 1440;
    return {
      key: item.key,
      timeMinutes: mins,
      formatted12h: formatMinutes12h(mins),
      formatted24h: formatMinutes24h(mins),
      isObligatory: item.isObligatory,
    };
  });
}

/**
 * Estimates Tahajjud (Last Third of the Night) between Maghrib and next day's Fajr.
 */
export function calculateTahajjudWindow(
  schedule: PrayerScheduleItem[]
): {
  startMinutes: number;
  endMinutes: number;
  start12h: string;
  start24h: string;
  end12h: string;
  end24h: string;
} {
  const maghrib = schedule.find((p) => p.key === 'maghrib')?.timeMinutes ?? 18 * 60;
  const fajr = schedule.find((p) => p.key === 'fajr')?.timeMinutes ?? 5 * 60;
  const nightDuration = 1440 - maghrib + fajr;
  const lastThirdStart = (maghrib + Math.round((nightDuration * 2) / 3)) % 1440;
  return {
    startMinutes: lastThirdStart,
    endMinutes: fajr,
    start12h: formatMinutes12h(lastThirdStart),
    start24h: formatMinutes24h(lastThirdStart),
    end12h: formatMinutes12h(fajr),
    end24h: formatMinutes24h(fajr),
  };
}

export function calculateMonthlyPrayerTimes(
  year: number,
  monthIndex: number, // 0..11
  lat: number,
  lng: number,
  utcOffsetHours: number,
  method: CalculationMethodId,
  madhhab: AsrMadhhab,
  offsets?: Partial<Record<PrayerKey, number>>
): Array<{ date: Date; day: number; schedule: PrayerScheduleItem[] }> {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows: Array<{ date: Date; day: number; schedule: PrayerScheduleItem[] }> = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, monthIndex, d);
    rows.push({
      date,
      day: d,
      schedule: calculatePrayerTimes(date, lat, lng, utcOffsetHours, method, madhhab, offsets),
    });
  }
  return rows;
}

export function getNextPrayerInfo(
  schedule: PrayerScheduleItem[],
  nowSecondsFromMidnight: number
): NextPrayerInfo {
  const ordered = schedule.map((item) => ({
    key: item.key,
    seconds: item.timeMinutes * 60,
  }));

  for (let i = 0; i < ordered.length; i++) {
    if (nowSecondsFromMidnight < ordered[i].seconds) {
      const next = ordered[i];
      const prev = i === 0 ? ordered[ordered.length - 1] : ordered[i - 1];
      const totalSpan =
        i === 0 ? 86400 - prev.seconds + next.seconds : next.seconds - prev.seconds;
      const elapsed =
        i === 0
          ? 86400 - prev.seconds + nowSecondsFromMidnight
          : nowSecondsFromMidnight - prev.seconds;
      return {
        currentKey: prev.key,
        nextKey: next.key,
        secondsRemaining: Math.max(0, next.seconds - nowSecondsFromMidnight),
        progressRatio: Math.max(0, Math.min(1, totalSpan > 0 ? elapsed / totalSpan : 0)),
        isNextTomorrow: false,
      };
    }
  }

  // After Isha -> next is tomorrow's Fajr
  const isha = ordered[ordered.length - 1];
  const fajr = ordered[0];
  const totalSpan = 86400 - isha.seconds + fajr.seconds;
  const elapsed = nowSecondsFromMidnight - isha.seconds;
  const remaining = 86400 - nowSecondsFromMidnight + fajr.seconds;

  return {
    currentKey: isha.key,
    nextKey: fajr.key,
    secondsRemaining: Math.max(0, remaining),
    progressRatio: Math.max(0, Math.min(1, totalSpan > 0 ? elapsed / totalSpan : 0)),
    isNextTomorrow: true,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = lat * DEG2RAD;
  const phi2 = KAABA_LAT * DEG2RAD;
  const deltaLambda = (KAABA_LNG - lng) * DEG2RAD;
  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
  const bearing = Math.atan2(y, x) * RAD2DEG;
  return Number(fixAngle(bearing).toFixed(1));
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = (KAABA_LAT - lat) * DEG2RAD;
  const dLng = (KAABA_LNG - lng) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat * DEG2RAD) *
      Math.cos(KAABA_LAT * DEG2RAD) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function angularDifferenceDeg(a: number, b: number): number {
  const diff = Math.abs(fixAngle(a) - fixAngle(b));
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Tabular Islamic (Kuwaiti) calendar conversion with optional day adjustment (-2..+2).
 */
export function gregorianToHijri(date: Date, offsetDays = 0): HijriDate {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsetDays);
  const day = shifted.getDate();
  const month = shifted.getMonth() + 1;
  const year = shifted.getFullYear();

  const jd =
    Math.floor((1461 * (year + 4800 + Math.floor((month - 14) / 12))) / 4) +
    Math.floor((367 * (month - 2 - 12 * Math.floor((month - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((year + 4900 + Math.floor((month - 14) / 12)) / 100)) / 4) +
    day -
    32075;

  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;

  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;

  return { year: hYear, month: hMonth, day: hDay };
}

const BENGALI_MONTHS = [
  { bn: 'বৈশাখ', en: 'Boishakh' },
  { bn: 'জ্যৈষ্ঠ', en: 'Joishtho' },
  { bn: 'আষাঢ়', en: 'Asharh' },
  { bn: 'শ্রাবণ', en: 'Srabon' },
  { bn: 'ভাদ্র', en: 'Bhadro' },
  { bn: 'আশ্বিন', en: 'Ashwin' },
  { bn: 'কার্তিক', en: 'Kartik' },
  { bn: 'অগ্রহায়ণ', en: 'Agrahayan' },
  { bn: 'পৌষ', en: 'Poush' },
  { bn: 'মাঘ', en: 'Magh' },
  { bn: 'ফাল্গুন', en: 'Falgun' },
  { bn: 'চৈত্র', en: 'Chaitra' },
];

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Bangladesh Bangla Academy Revised Calendar (2019 reform):
 * Boishakh 1 = April 14; first 6 months = 31 days; Kartik-Magh & Chaitra = 30 days;
 * Falgun = 29 days (30 in Gregorian leap years).
 */
export function gregorianToBengaliDate(date: Date): {
  year: number;
  monthIndex: number;
  monthBn: string;
  monthEn: string;
  day: number;
} {
  const gYear = date.getFullYear();
  const currentMid = new Date(Date.UTC(gYear, date.getMonth(), date.getDate()));
  const pohelaBoishakhThisYear = new Date(Date.UTC(gYear, 3, 14)); // April 14

  const startYear = currentMid >= pohelaBoishakhThisYear ? gYear : gYear - 1;
  const bengaliYear = startYear - 593;
  const pohelaBoishakh = new Date(Date.UTC(startYear, 3, 14));
  let daysElapsed = Math.floor((currentMid.getTime() - pohelaBoishakh.getTime()) / 86_400_000);

  const falgunDays = isGregorianLeapYear(startYear + 1) ? 30 : 29;
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let monthIndex = 0;
  while (monthIndex < 11 && daysElapsed >= monthLengths[monthIndex]) {
    daysElapsed -= monthLengths[monthIndex];
    monthIndex++;
  }

  return {
    year: bengaliYear,
    monthIndex,
    monthBn: BENGALI_MONTHS[monthIndex].bn,
    monthEn: BENGALI_MONTHS[monthIndex].en,
    day: daysElapsed + 1,
  };
}

// Verified classical Nisab weights: 87.48g gold (7.5 tola) / 612.36g silver (52.5 tola)
export const GOLD_NISAB_GRAMS = 87.48;
export const SILVER_NISAB_GRAMS = 612.36;

export function calculateZakat(input: {
  cashAndBank: number;
  goldGrams: number;
  goldPricePerGram: number;
  silverGrams: number;
  silverPricePerGram: number;
  investmentsAndBusiness: number;
  receivables: number;
  shortTermDebts: number;
  nisabStandard: 'silver' | 'gold';
}): {
  grossZakatableAssets: number;
  deductibleDebts: number;
  netZakatableWealth: number;
  nisabThreshold: number;
  isEligible: boolean;
  zakatPayable: number;
} {
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  const goldValue = safe(input.goldGrams) * safe(input.goldPricePerGram);
  const silverValue = safe(input.silverGrams) * safe(input.silverPricePerGram);
  const grossZakatableAssets =
    safe(input.cashAndBank) +
    goldValue +
    silverValue +
    safe(input.investmentsAndBusiness) +
    safe(input.receivables);
  const deductibleDebts = safe(input.shortTermDebts);
  const netZakatableWealth = Math.max(0, grossZakatableAssets - deductibleDebts);

  const nisabThreshold =
    input.nisabStandard === 'gold'
      ? GOLD_NISAB_GRAMS * safe(input.goldPricePerGram)
      : SILVER_NISAB_GRAMS * safe(input.silverPricePerGram);

  const isEligible = nisabThreshold > 0 && netZakatableWealth >= nisabThreshold;
  const zakatPayable = isEligible ? Math.round(netZakatableWealth * 0.025 * 100) / 100 : 0;

  return {
    grossZakatableAssets: Math.round(grossZakatableAssets * 100) / 100,
    deductibleDebts: Math.round(deductibleDebts * 100) / 100,
    netZakatableWealth: Math.round(netZakatableWealth * 100) / 100,
    nisabThreshold: Math.round(nisabThreshold * 100) / 100,
    isEligible,
    zakatPayable,
  };
}

export function calculateFitra(familyMembers: number, ratePerPerson: number): number {
  const members = Math.max(0, Math.floor(Number.isFinite(familyMembers) ? familyMembers : 0));
  const rate = Number.isFinite(ratePerPerson) && ratePerPerson > 0 ? ratePerPerson : 0;
  return Math.round(members * rate * 100) / 100;
}

export function calculateKhatamPlan(completedJuzCount: number, targetDays: number): {
  remainingJuz: number;
  juzPerDay: number;
  pagesPerDay: number;
  percentComplete: number;
} {
  const done = Math.max(0, Math.min(30, Math.floor(completedJuzCount)));
  const days = Math.max(1, Math.min(365, Math.floor(targetDays)));
  const remainingJuz = 30 - done;
  const juzPerDay = Number((remainingJuz / days).toFixed(2));
  const pagesPerDay = Math.ceil((remainingJuz * 20) / days);
  const percentComplete = Math.round((done / 30) * 100);
  return { remainingJuz, juzPerDay, pagesPerDay, percentComplete };
}

export function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function incrementTasbihState(
  state: TasbihState,
  target: number,
  todayDateKey: string
): { nextState: TasbihState; completedCycle: boolean } {
  const presetId = state.activePresetId;
  const prevCount = state.countsByPreset[presetId] ?? 0;
  const safeTarget = Math.max(1, target);
  const rawNext = prevCount + 1;
  const completedCycle = rawNext >= safeTarget;
  const nextCount = completedCycle ? 0 : rawNext;
  const prevCycles = state.cyclesByPreset[presetId] ?? 0;
  const todayBase = state.lastDateKey === todayDateKey ? state.todayTotal : 0;

  return {
    completedCycle,
    nextState: {
      ...state,
      lastDateKey: todayDateKey,
      todayTotal: todayBase + 1,
      lifetimeTotal: state.lifetimeTotal + 1,
      countsByPreset: {
        ...state.countsByPreset,
        [presetId]: nextCount,
      },
      cyclesByPreset: {
        ...state.cyclesByPreset,
        [presetId]: completedCycle ? prevCycles + 1 : prevCycles,
      },
    },
  };
}

export function toBengaliDigits(input: string | number): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function toArabicIndicDigits(input: string | number): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(input).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * DEG2RAD;
  const dLng = (lng2 - lng1) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG2RAD) *
      Math.cos(lat2 * DEG2RAD) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCity<T extends { lat: number; lng: number }>(
  lat: number,
  lng: number,
  cities: T[],
  maxDistanceKm = 90
): { city: T; distanceKm: number } | null {
  let best: T | null = null;
  let bestDist = Infinity;
  for (const c of cities) {
    const d = haversineDistanceKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  if (!best || bestDist > maxDistanceKm) return null;
  return { city: best, distanceKm: Math.round(bestDist * 10) / 10 };
}
