import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angularDifferenceDeg,
  calculateDistanceToKaabaKm,
  calculatePrayerTimes,
  calculateQiblaBearing,
  formatCountdown,
  getNextPrayerInfo,
  gregorianToHijri,
  incrementTasbihState,
  toBengaliDigits,
} from './islamicMath';
import { getQuranAudioUrl, pad3 } from './quranAudio';
import type { TasbihState } from '../types';

test('Qibla bearing matches known global cities within 1.5 degrees', () => {
  // Dhaka, Bangladesh (~277.6°)
  const dhaka = calculateQiblaBearing(23.8103, 90.4125);
  assert.ok(Math.abs(dhaka - 277.6) < 1.5, `Expected Dhaka Qibla ~277.6°, got ${dhaka}`);

  // London, UK (~118.9°)
  const london = calculateQiblaBearing(51.5074, -0.1278);
  assert.ok(Math.abs(london - 118.9) < 1.5, `Expected London Qibla ~118.9°, got ${london}`);

  // New York, USA (~58.5°)
  const nyc = calculateQiblaBearing(40.7128, -74.006);
  assert.ok(Math.abs(nyc - 58.5) < 1.5, `Expected NYC Qibla ~58.5°, got ${nyc}`);
});

test('Distance to Kaaba returns accurate great-circle distance', () => {
  const dhakaDist = calculateDistanceToKaabaKm(23.8103, 90.4125);
  assert.ok(dhakaDist > 5000 && dhakaDist < 5400, `Expected Dhaka->Kaaba ~5165km, got ${dhakaDist}`);

  const makkahDist = calculateDistanceToKaabaKm(21.4225, 39.8262);
  assert.equal(makkahDist, 0);
});

test('Prayer times are strictly chronological and Hanafi Asr is later than Standard Asr', () => {
  const date = new Date(2026, 2, 15); // March 15, 2026
  const standard = calculatePrayerTimes(date, 23.8103, 90.4125, 6, 'karachi', 'standard');
  const hanafi = calculatePrayerTimes(date, 23.8103, 90.4125, 6, 'karachi', 'hanafi');

  assert.equal(standard.length, 6);
  for (let i = 1; i < standard.length; i++) {
    assert.ok(
      standard[i].timeMinutes > standard[i - 1].timeMinutes,
      `Expected ${standard[i].key} after ${standard[i - 1].key}`
    );
  }

  const standardAsr = standard.find((p) => p.key === 'asr')!;
  const hanafiAsr = hanafi.find((p) => p.key === 'asr')!;
  assert.ok(
    hanafiAsr.timeMinutes > standardAsr.timeMinutes + 30,
    `Expected Hanafi Asr (${hanafiAsr.timeMinutes}) significantly later than Standard Asr (${standardAsr.timeMinutes})`
  );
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
  const baseDate = new Date(2026, 2, 1); // March 1, 2026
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

test('Angular difference and Bengali numeral conversion work cleanly', () => {
  assert.equal(angularDifferenceDeg(358, 2), 4);
  assert.equal(toBengaliDigits('2026:05'), '২০২৬:০৫');
});

test('Quran audio URLs and 3-digit zero padding build valid endpoints', () => {
  assert.equal(pad3(1), '001');
  assert.equal(pad3(55), '055');
  assert.equal(pad3(255), '255');
  assert.equal(getQuranAudioUrl('alafasy', 1, 1), '/api/quran-audio/alafasy/1/1');
  assert.equal(getQuranAudioUrl('husary', 55, 13), '/api/quran-audio/husary/55/13');
});
