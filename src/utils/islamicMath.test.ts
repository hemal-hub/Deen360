import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angularDifferenceDeg,
  calculateDistanceToKaabaKm,
  calculateFitra,
  calculateKhatamPlan,
  calculateMonthlyPrayerTimes,
  calculatePrayerTimes,
  calculateQiblaBearing,
  calculateTahajjudWindow,
  calculateZakat,
  findNearestCity,
  formatCountdown,
  getNextPrayerInfo,
  gregorianToBengaliDate,
  gregorianToHijri,
  incrementTasbihState,
  GOLD_NISAB_GRAMS,
  SILVER_NISAB_GRAMS,
  toArabicIndicDigits,
  toBengaliDigits,
} from './islamicMath';
import { getQuranAudioUrl, pad3 } from './quranAudio';
import { CITY_PRESETS } from '../data/i18n';
import { ALL_SURAH_META, JUZ_NAMES } from '../data/surahMeta';
import { ASMAUL_HUSNA, MASNOON_DUAS } from '../data/islamicLibrary';
import type { TasbihState } from '../types';

test('Complete 114-Surah index, 30 Juz, 99 Names, and Masnoon Duas pass integrity checks', () => {
  assert.equal(ALL_SURAH_META.length, 114);
  const totalAyahs = ALL_SURAH_META.reduce((sum, s) => sum + s.totalAyahs, 0);
  assert.equal(totalAyahs, 6236, `Expected 6236 Quran ayahs, got ${totalAyahs}`);
  assert.equal(JUZ_NAMES.length, 30);
  assert.equal(ASMAUL_HUSNA.length, 99);
  assert.ok(MASNOON_DUAS.length >= 18);
});

test('All 64 Bangladesh districts are present and GPS nearest-district matching works accurately', () => {
  const bdDistricts = CITY_PRESETS.filter((c) => c.region === 'bd');
  assert.equal(bdDistricts.length, 64, `Expected 64 Bangladesh districts, got ${bdDistricts.length}`);

  const uniqueIds = new Set(bdDistricts.map((c) => c.id));
  assert.equal(uniqueIds.size, 64, 'All 64 Bangladesh district IDs must be unique');

  const nearBogura = findNearestCity(24.85, 89.37, CITY_PRESETS);
  assert.ok(nearBogura, 'Expected nearest match for Bogura coordinates');
  assert.equal(nearBogura.city.id, 'bogura');

  const nearSylhet = findNearestCity(24.9, 91.87, CITY_PRESETS);
  assert.ok(nearSylhet, 'Expected nearest match for Sylhet coordinates');
  assert.equal(nearSylhet.city.id, 'sylhet');

  const nearCox = findNearestCity(21.43, 92.0, CITY_PRESETS);
  assert.ok(nearCox, 'Expected nearest match for Coxs Bazar coordinates');
  assert.equal(nearCox.city.id, 'coxs_bazar');
});

test('Qibla bearing matches known global cities within 1.5 degrees', () => {
  const dhaka = calculateQiblaBearing(23.8103, 90.4125);
  assert.ok(Math.abs(dhaka - 277.6) < 1.5, `Expected Dhaka Qibla ~277.6°, got ${dhaka}`);

  const london = calculateQiblaBearing(51.5074, -0.1278);
  assert.ok(Math.abs(london - 118.9) < 1.5, `Expected London Qibla ~118.9°, got ${london}`);

  const nyc = calculateQiblaBearing(40.7128, -74.006);
  assert.ok(Math.abs(nyc - 58.5) < 1.5, `Expected NYC Qibla ~58.5°, got ${nyc}`);
});

test('Distance to Kaaba returns accurate great-circle distance', () => {
  const dhakaDist = calculateDistanceToKaabaKm(23.8103, 90.4125);
  assert.ok(dhakaDist > 5000 && dhakaDist < 5400, `Expected Dhaka->Kaaba ~5165km, got ${dhakaDist}`);

  const makkahDist = calculateDistanceToKaabaKm(21.4225, 39.8262);
  assert.equal(makkahDist, 0);
});

test('Prayer times are strictly chronological, Hanafi Asr is later, and manual offsets apply cleanly', () => {
  const date = new Date(2026, 2, 15);
  const standard = calculatePrayerTimes(date, 23.8103, 90.4125, 6, 'karachi', 'standard');
  const hanafi = calculatePrayerTimes(date, 23.8103, 90.4125, 6, 'karachi', 'hanafi');
  const adjusted = calculatePrayerTimes(date, 23.8103, 90.4125, 6, 'karachi', 'hanafi', {
    fajr: 3,
    maghrib: -2,
  });

  assert.equal(standard.length, 6);
  for (let i = 1; i < standard.length; i++) {
    assert.ok(standard[i].timeMinutes > standard[i - 1].timeMinutes);
  }

  const standardAsr = standard.find((p) => p.key === 'asr')!;
  const hanafiAsr = hanafi.find((p) => p.key === 'asr')!;
  assert.ok(hanafiAsr.timeMinutes > standardAsr.timeMinutes + 30);

  const baseFajr = hanafi.find((p) => p.key === 'fajr')!;
  const adjFajr = adjusted.find((p) => p.key === 'fajr')!;
  assert.equal(adjFajr.timeMinutes, baseFajr.timeMinutes + 3);

  const tahajjud = calculateTahajjudWindow(hanafi);
  assert.ok(tahajjud.startMinutes >= 0 && tahajjud.startMinutes < baseFajr.timeMinutes);
});

test('Monthly prayer timetable generates every day of the month', () => {
  const days = calculateMonthlyPrayerTimes(2026, 3, 23.8103, 90.4125, 6, 'karachi', 'hanafi');
  assert.equal(days.length, 30); // April has 30 days
  assert.equal(days[0].schedule.length, 6);
});

test('Bangladesh Bangla Academy calendar maps April 14 to 1 Boishakh accurately', () => {
  const pohelaBoishakh = gregorianToBengaliDate(new Date(2026, 3, 14));
  assert.equal(pohelaBoishakh.day, 1);
  assert.equal(pohelaBoishakh.monthEn, 'Boishakh');
  assert.equal(pohelaBoishakh.year, 1433);

  const chaitraLast = gregorianToBengaliDate(new Date(2026, 3, 13));
  assert.equal(chaitraLast.monthEn, 'Chaitra');
  assert.equal(chaitraLast.year, 1432);
});

test('Zakat calculator enforces Gold/Silver Nisab thresholds and deducts short-term debts', () => {
  const silverNisab = SILVER_NISAB_GRAMS * 180;
  const below = calculateZakat({
    cashAndBank: 50000,
    goldGrams: 0,
    goldPricePerGram: 12500,
    silverGrams: 0,
    silverPricePerGram: 180,
    investmentsAndBusiness: 0,
    receivables: 0,
    shortTermDebts: 0,
    nisabStandard: 'silver',
  });
  assert.equal(below.isEligible, false);
  assert.equal(below.zakatPayable, 0);
  assert.equal(below.nisabThreshold, Number(silverNisab.toFixed(2)));

  const eligible = calculateZakat({
    cashAndBank: 500000,
    goldGrams: 10,
    goldPricePerGram: 12500,
    silverGrams: 0,
    silverPricePerGram: 180,
    investmentsAndBusiness: 200000,
    receivables: 0,
    shortTermDebts: 125000,
    nisabStandard: 'silver',
  });
  // Gross = 500k + 125k + 200k = 825k; Net = 700k; 2.5% = 17,500
  assert.equal(eligible.isEligible, true);
  assert.equal(eligible.netZakatableWealth, 700000);
  assert.equal(eligible.zakatPayable, 17500);

  const goldOnly = calculateZakat({
    cashAndBank: 0,
    goldGrams: GOLD_NISAB_GRAMS,
    goldPricePerGram: 100,
    silverGrams: 0,
    silverPricePerGram: 1,
    investmentsAndBusiness: 0,
    receivables: 0,
    shortTermDebts: 0,
    nisabStandard: 'gold',
  });
  assert.equal(goldOnly.isEligible, true);

  assert.equal(calculateFitra(4, 115), 460);
});

test('Khatam planner computes daily pages and completion percent accurately', () => {
  const plan = calculateKhatamPlan(15, 30);
  assert.equal(plan.percentComplete, 50);
  assert.equal(plan.remainingJuz, 15);
  assert.equal(plan.pagesPerDay, 10); // 15 remaining juz * 20 pages / 30 days = 10
});

test('Next prayer countdown rolls over across midnight after Isha', () => {
  const date = new Date(2026, 2, 15);
  const schedule = calculatePrayerTimes(date, 23.8103, 90.4125, 6, 'karachi', 'standard');
  const isha = schedule.find((p) => p.key === 'isha')!;
  const afterIshaSeconds = (isha.timeMinutes + 30) * 60;

  const info = getNextPrayerInfo(schedule, afterIshaSeconds);
  assert.equal(info.currentKey, 'isha');
  assert.equal(info.nextKey, 'fajr');
  assert.equal(info.isNextTomorrow, true);
  assert.ok(info.secondsRemaining > 0);
  assert.equal(formatCountdown(3661), '01:01:01');
});

test('Hijri conversion handles date offsets and valid calendar ranges', () => {
  const baseDate = new Date(2026, 2, 1);
  const hijri = gregorianToHijri(baseDate, 0);
  const shifted = gregorianToHijri(baseDate, 1);

  assert.ok(hijri.year >= 1446 && hijri.year <= 1448);
  assert.ok(hijri.month >= 1 && hijri.month <= 12);
  assert.ok(hijri.day >= 1 && hijri.day <= 30);
  assert.notEqual(hijri.day, shifted.day);
});

test('Tasbih progression increments, completes cycles, and resets daily count on new date', () => {
  const initial: TasbihState = {
    activePresetId: 'subhanallah',
    countsByPreset: { subhanallah: 32 },
    cyclesByPreset: { subhanallah: 0 },
    todayTotal: 32,
    lifetimeTotal: 100,
    lastDateKey: '2026-12-01',
    customPresets: [],
  };

  const { nextState, completedCycle } = incrementTasbihState(initial, 33, '2026-12-01');
  assert.equal(completedCycle, true);
  assert.equal(nextState.countsByPreset.subhanallah, 0);
  assert.equal(nextState.cyclesByPreset.subhanallah, 1);
  assert.equal(nextState.todayTotal, 33);
  assert.equal(nextState.lifetimeTotal, 101);

  const nextDay = incrementTasbihState(nextState, 33, '2026-12-02');
  assert.equal(nextDay.nextState.todayTotal, 1);
  assert.equal(nextDay.nextState.lifetimeTotal, 102);
});

test('Angular difference, Bengali/Arabic-Indic numerals, and Quran audio URLs work cleanly', () => {
  assert.equal(angularDifferenceDeg(358, 2), 4);
  assert.equal(toBengaliDigits('2026:05'), '২০২৬:০৫');
  assert.equal(toArabicIndicDigits(125), '١٢٥');
  assert.equal(pad3(1), '001');
  assert.equal(pad3(55), '055');
  assert.equal(pad3(255), '255');
  assert.equal(getQuranAudioUrl('alafasy', 1, 1), '/api/quran-audio/alafasy/1/1');
  assert.equal(getQuranAudioUrl('husary', 55, 13), '/api/quran-audio/husary/55/13');
});
