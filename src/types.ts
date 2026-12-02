export type ThemeMode = 'light' | 'dark' | 'amoled';
export type Language = 'en' | 'bn';

export type AppRoute =
  | 'home'
  | 'quran'
  | 'hadith'
  | 'ai'
  | 'tools'
  | 'qibla'
  | 'tasbih'
  | 'ramadan'
  | 'calendar'
  | 'zakat'
  | 'duas'
  | 'asmaul'
  | 'guides'
  | 'profile'
  | 'settings'
  | 'admin';

export type CalculationMethodId = 'karachi' | 'mwl' | 'isna' | 'umm_al_qura' | 'egyptian';
export type AsrMadhhab = 'standard' | 'hanafi';
export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type ObligatoryPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerMinuteOffsets = Partial<Record<PrayerKey, number>>;

export interface CityLocation {
  id: string;
  nameEn: string;
  nameBn: string;
  countryEn: string;
  countryBn: string;
  region?: 'bd' | 'global';
  lat: number;
  lng: number;
  utcOffsetHours: number;
  defaultMethod: CalculationMethodId;
}

export interface PrayerScheduleItem {
  key: PrayerKey;
  timeMinutes: number; // minutes from midnight local
  formatted12h: string;
  formatted24h: string;
  isObligatory: boolean;
}

export interface NextPrayerInfo {
  currentKey: PrayerKey;
  nextKey: PrayerKey;
  secondsRemaining: number;
  progressRatio: number; // 0..1 between previous and next prayer
  isNextTomorrow: boolean;
}

export interface HijriDate {
  year: number;
  month: number; // 1..12
  day: number;
}

export interface BengaliDate {
  year: number;
  monthIndex: number; // 0..11
  monthBn: string;
  monthEn: string;
  day: number;
}

export interface QuranAyah {
  numberInSurah: number;
  arabic: string;
  transliteration?: string;
  english: string;
  bengali: string;
  juz?: number;
  page?: number;
}

export interface QuranSurahMeta {
  number: number;
  nameArabic: string;
  nameEn: string;
  nameBn: string;
  meaningEn: string;
  meaningBn: string;
  revelationType: 'Makki' | 'Madani';
  totalAyahs: number;
  juzStart: number;
}

export interface QuranSurah extends QuranSurahMeta {
  isExcerpt?: boolean;
  sourceAttribution?: string;
  ayahs: QuranAyah[];
}

export interface HadithItem {
  id: string;
  collection: 'Bukhari' | 'Muslim' | 'Tirmidhi' | 'Abu Dawud' | 'Riyad as-Salihin';
  referenceNumber: string;
  bookEn: string;
  bookBn: string;
  grade: 'Sahih' | 'Hasan';
  topic: 'faith' | 'prayer' | 'character' | 'charity' | 'ramadan' | 'remembrance';
  narratorEn: string;
  narratorBn: string;
  arabic: string;
  english: string;
  bengali: string;
}

export interface DuaItem {
  id: string;
  category: 'morning_evening' | 'prayer' | 'protection' | 'forgiveness' | 'daily' | 'distress';
  titleEn: string;
  titleBn: string;
  arabic: string;
  transliteration: string;
  english: string;
  bengali: string;
  sourceEn: string;
  sourceBn: string;
  grade: 'Quran' | 'Sahih' | 'Hasan';
}

export interface AsmaulHusnaItem {
  number: number;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningBn: string;
}

export interface DhikrPreset {
  id: string;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningBn: string;
  target: number;
  isCustom?: boolean;
}

export interface TasbihState {
  activePresetId: string;
  countsByPreset: Record<string, number>;
  cyclesByPreset: Record<string, number>;
  todayTotal: number;
  lifetimeTotal: number;
  lastDateKey: string;
  customPresets: DhikrPreset[];
}

export type RamadanDayStatus = 'upcoming' | 'fasted' | 'missed';

export interface RamadanChecklistState {
  suhoor: boolean;
  quranJuz: boolean;
  taraweeh: boolean;
  sadaqah: boolean;
  iftarDua: boolean;
  tahajjud: boolean;
}

export interface CitationRef {
  type: 'quran' | 'hadith' | 'dua';
  title: string;
  reference: string;
  excerpt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: CitationRef[];
  feedback?: 'helpful' | 'reported';
}

export interface ZakatInput {
  cashAndBank: number;
  goldGrams: number;
  goldPricePerGram: number;
  silverGrams: number;
  silverPricePerGram: number;
  investmentsAndBusiness: number;
  receivables: number;
  shortTermDebts: number;
  nisabStandard: 'silver' | 'gold';
}

export interface ZakatResult {
  grossZakatableAssets: number;
  deductibleDebts: number;
  netZakatableWealth: number;
  nisabThreshold: number;
  isEligible: boolean;
  zakatPayable: number;
}

export interface UserPreferences {
  hasCompletedOnboarding: boolean;
  displayName: string;
  theme: ThemeMode;
  language: Language;
  cityId: string;
  customLocation: { name: string; lat: number; lng: number; utcOffsetHours: number } | null;
  calculationMethod: CalculationMethodId;
  asrMadhhab: AsrMadhhab;
  prayerOffsets: PrayerMinuteOffsets;
  hijriOffsetDays: number;
  arabicFontSize: number; // 22..44
  showTransliteration: boolean;
  showEnglishTranslation: boolean;
  showBengaliTranslation: boolean;
  use24HourTime: boolean;
  dailyQuranGoal: number;
  dailyTasbihGoal: number;
  hapticFeedback: boolean;
  tasbihSound: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  elderlyMode: boolean;
  lowDataMode: boolean;
  ramadanModeEnabled: boolean;
  prayerReminders: Record<ObligatoryPrayerKey, boolean>;
}

export interface DeenAppState {
  preferences: UserPreferences;
  prayersLoggedByDate: Record<string, ObligatoryPrayerKey[]>;
  quranBookmarks: string[]; // "surah:ayah"
  hadithBookmarks: string[]; // hadith.id
  duaBookmarks: string[]; // dua.id
  khatamCompletedJuz: number[]; // 1..30
  memorizedSurahs: number[]; // 1..114
  lastReadQuran: { surahNumber: number; ayahNumber: number } | null;
  versesReadToday: { dateKey: string; count: number };
  tasbih: TasbihState;
  ramadanFasts: Record<number, RamadanDayStatus>; // 1..30
  ramadanChecklistByDate: Record<string, RamadanChecklistState>;
  chatMessages: ChatMessage[];
}
