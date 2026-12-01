import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, MapPin, Moon, Sparkles, Sun, Smartphone } from 'lucide-react';
import { CITY_PRESETS, CALCULATION_METHOD_LABELS } from '../data/i18n';
import type { AsrMadhhab, CalculationMethodId, Language, ThemeMode, UserPreferences } from '../types';
import { Deen360Emblem, IslamicLatticePattern } from './IslamicMotifs';

interface OnboardingFlowProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onFinish: () => void;
}

export function OnboardingFlow({
  preferences,
  onUpdatePreferences,
  onFinish,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<number>(0);
  const lang = preferences.language;
  const isBn = lang === 'bn';

  const steps = [
    {
      title: isBn ? 'ভাষা ও থিম নির্বাচন করুন' : 'Choose your language & calm sanctuary',
      subtitle: isBn
        ? 'আরবি ও বাংলা পাঠে স্বাচ্ছন্দ্যের জন্য আপনার পছন্দের পরিবেশ বেছে নিন।'
        : 'Tailor Deen360 with refined Bengali & Arabic typography and Light, Dark, or true AMOLED black themes.',
    },
    {
      title: isBn ? 'অবস্থান ও নামাজের সময়সূচি' : 'Set your city & prayer calculation',
      subtitle: isBn
        ? 'নির্ভুল নামাজ, সেহরি, ইফতার এবং কিবলা দিকনির্দেশনার জন্য শহর নির্বাচন করুন।'
        : 'Accurate astronomical schedules for Salat, Sehri, Iftar, and Qibla direction.',
    },
    {
      title: isBn ? 'দৈনন্দিন ইবাদতের লক্ষ্য' : 'Personalize your daily rhythm',
      subtitle: isBn
        ? 'প্রতিদিন অল্প হলেও নিয়মিত আমলের জন্য আপনার লক্ষ্য নির্ধারণ করুন।'
        : 'Set gentle daily intentions for Quran reading and Dhikr remembrance.',
    },
  ];

  const handleCitySelect = (cityId: string) => {
    const city = CITY_PRESETS.find((c) => c.id === cityId);
    if (!city) return;
    onUpdatePreferences({
      cityId: city.id,
      customLocation: null,
      calculationMethod: city.defaultMethod,
    });
  };

  return (
    <div
      className="min-h-dvh flex flex-col lg:flex-row bg-[var(--d360-bg)] text-[var(--d360-text)]"
      data-testid="onboarding-flow"
    >
      {/* Left ceremonial panel (Desktop) */}
      <div className="relative hidden lg:flex lg:w-[44%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#044A36] via-[#033225] to-[#021B14] p-12 text-[#F5F2EA]">
        <IslamicLatticePattern className="absolute inset-0 text-[#DBB15B]/[0.07]" />
        <div className="relative z-10 flex items-center gap-3">
          <Deen360Emblem className="h-10 w-10" />
          <span className="text-xl font-bold tracking-tight text-white">Deen360</span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <p className="font-arabic text-3xl leading-[2] text-[#E6C372]">
            أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
          </p>
          <p className="text-base leading-relaxed text-[#CDE0D8]">
            {isBn
              ? '“জেনে রাখ, আল্লাহর স্মরণেই অন্তরসমূহ প্রশান্তি লাভ করে।” — সূরা আর-রাদ ১৩:২৮'
              : '“Unquestionably, by the remembrance of Allah do hearts find rest.” — Surah Ar-Ra’d 13:28'}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-[#9ABAB0]">
          <span>Prayer Times</span>
          <span aria-hidden="true">·</span>
          <span>Al-Quran</span>
          <span aria-hidden="true">·</span>
          <span>Sahih Hadith</span>
          <span aria-hidden="true">·</span>
          <span>Qibla &amp; Ramadan</span>
        </div>
      </div>

      {/* Right interactive setup workspace */}
      <div className="flex flex-1 flex-col justify-between px-5 py-6 sm:px-10 lg:px-16 lg:py-12">
        <div className="mx-auto w-full max-w-xl">
          {/* Header with mobile brand + skip */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2.5 lg:hidden">
              <Deen360Emblem className="h-8 w-8" />
              <span className="text-lg font-bold tracking-tight">Deen360</span>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-[var(--d360-text-muted)]">
              <span>
                {isBn ? `ধাপ ${step + 1} / ৩` : `Step ${step + 1} of 3`}
              </span>
            </div>
            <button
              type="button"
              onClick={onFinish}
              className="min-h-[44px] px-3 text-sm font-medium text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)] transition-colors"
            >
              {isBn ? 'এড়িয়ে যান' : 'Skip setup'}
            </button>
          </div>

          {/* Step progress bars */}
          <div className="grid grid-cols-3 gap-2 mb-8" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={3}>
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= step
                    ? 'bg-[var(--d360-emerald)]'
                    : 'bg-[var(--d360-border)]'
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                  {steps[step].title}
                </h1>
                <p className="mt-2 text-sm sm:text-base text-[var(--d360-text-secondary)] leading-relaxed">
                  {steps[step].subtitle}
                </p>
              </div>

              {step === 0 && (
                <div className="space-y-6">
                  {/* Display Name */}
                  <div>
                    <label
                      htmlFor="onboarding-name"
                      className="block text-sm font-medium mb-2 text-[var(--d360-text-secondary)]"
                    >
                      {isBn ? 'আপনার নাম' : 'Your Name'}
                    </label>
                    <input
                      id="onboarding-name"
                      type="text"
                      value={preferences.displayName}
                      onChange={(e) => onUpdatePreferences({ displayName: e.target.value })}
                      placeholder={isBn ? 'আপনার নাম লিখুন' : 'Enter your name'}
                      className="w-full min-h-[48px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-sm text-[var(--d360-text)]"
                    />
                  </div>

                  {/* Language Selection */}
                  <div>
                    <p className="text-sm font-medium mb-2.5 text-[var(--d360-text-secondary)]">
                      {isBn ? 'ভাষা' : 'Language'}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {([
                        { id: 'en', label: 'English', native: 'International English' },
                        { id: 'bn', label: 'বাংলা', native: 'বাংলা সংস্করণ' },
                      ] as Array<{ id: Language; label: string; native: string }>).map((opt) => {
                        const active = preferences.language === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdatePreferences({ language: opt.id })}
                            className={`min-h-[68px] flex flex-col items-start justify-center rounded-2xl border p-4 text-left transition-all ${
                              active
                                ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)]'
                                : 'border-[var(--d360-border)] bg-[var(--d360-surface)] hover:border-[var(--d360-emerald)]/50'
                            }`}
                          >
                            <span className="font-semibold text-base">{opt.label}</span>
                            <span className="text-xs text-[var(--d360-text-muted)] mt-0.5">
                              {opt.native}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Theme Selection */}
                  <div>
                    <p className="text-sm font-medium mb-2.5 text-[var(--d360-text-secondary)]">
                      {isBn ? 'থিম মোড' : 'Appearance Mode'}
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      {([
                        { id: 'light', label: isBn ? 'লাইট' : 'Light', Icon: Sun },
                        { id: 'dark', label: isBn ? 'ডার্ক' : 'Dark', Icon: Moon },
                        { id: 'amoled', label: 'AMOLED', Icon: Smartphone },
                      ] as Array<{ id: ThemeMode; label: string; Icon: typeof Sun }>).map(
                        ({ id, label, Icon }) => {
                          const active = preferences.theme === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onUpdatePreferences({ theme: id })}
                              className={`min-h-[76px] flex flex-col items-center justify-center gap-2 rounded-2xl border p-3 transition-all ${
                                active
                                  ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                                  : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:border-[var(--d360-emerald)]/50'
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                              <span className="text-xs font-semibold">{label}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="onboarding-city"
                      className="block text-sm font-medium mb-2 text-[var(--d360-text-secondary)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[var(--d360-emerald)]" />
                        {isBn ? 'শহর নির্বাচন করুন' : 'Select Your City'}
                      </span>
                    </label>
                    <select
                      id="onboarding-city"
                      value={preferences.cityId}
                      onChange={(e) => handleCitySelect(e.target.value)}
                      className="w-full min-h-[48px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-sm text-[var(--d360-text)]"
                    >
                      {CITY_PRESETS.map((city) => (
                        <option key={city.id} value={city.id}>
                          {isBn
                            ? `${city.nameBn}, ${city.countryBn}`
                            : `${city.nameEn}, ${city.countryEn}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="onboarding-method"
                      className="block text-sm font-medium mb-2 text-[var(--d360-text-secondary)]"
                    >
                      {isBn ? 'নামাজের সময় গণনা পদ্ধতি' : 'Calculation Method'}
                    </label>
                    <select
                      id="onboarding-method"
                      value={preferences.calculationMethod}
                      onChange={(e) =>
                        onUpdatePreferences({
                          calculationMethod: e.target.value as CalculationMethodId,
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-sm text-[var(--d360-text)]"
                    >
                      {(Object.keys(CALCULATION_METHOD_LABELS) as CalculationMethodId[]).map(
                        (methodKey) => (
                          <option key={methodKey} value={methodKey}>
                            {isBn
                              ? CALCULATION_METHOD_LABELS[methodKey].bn
                              : CALCULATION_METHOD_LABELS[methodKey].en}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-2.5 text-[var(--d360-text-secondary)]">
                      {isBn ? 'আসরের মাজহাব' : 'Asr Juristic School'}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {([
                        {
                          id: 'hanafi',
                          title: isBn ? 'হানাফী' : 'Hanafi',
                          desc: isBn ? 'দক্ষিণ এশিয়ায় প্রচলিত' : '2x shadow length',
                        },
                        {
                          id: 'standard',
                          title: isBn ? 'স্ট্যান্ডার্ড' : 'Standard',
                          desc: isBn ? 'শাফেয়ী / মালেকী / হাম্বলী' : 'Shafi’i, Maliki, Hanbali',
                        },
                      ] as Array<{ id: AsrMadhhab; title: string; desc: string }>).map((opt) => {
                        const active = preferences.asrMadhhab === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdatePreferences({ asrMadhhab: opt.id })}
                            className={`min-h-[68px] flex flex-col items-start justify-center rounded-2xl border p-4 text-left transition-all ${
                              active
                                ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)]'
                                : 'border-[var(--d360-border)] bg-[var(--d360-surface)]'
                            }`}
                          >
                            <span className="font-semibold text-sm">{opt.title}</span>
                            <span className="text-xs text-[var(--d360-text-muted)] mt-0.5">
                              {opt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="d360-card rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <label htmlFor="goal-quran" className="text-sm font-semibold">
                        {isBn ? 'দৈনিক কুরআন তিলাওয়াতের লক্ষ্য (আয়াত)' : 'Daily Quran Goal (Ayahs)'}
                      </label>
                      <span className="font-mono-tabular text-base font-bold text-[var(--d360-emerald)]">
                        {preferences.dailyQuranGoal}
                      </span>
                    </div>
                    <input
                      id="goal-quran"
                      type="range"
                      min={5}
                      max={50}
                      step={5}
                      value={preferences.dailyQuranGoal}
                      onChange={(e) =>
                        onUpdatePreferences({ dailyQuranGoal: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--d360-emerald)]"
                    />
                  </div>

                  <div className="d360-card rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <label htmlFor="goal-tasbih" className="text-sm font-semibold">
                        {isBn ? 'দৈনিক তাসবিহ ও জিকিরের লক্ষ্য' : 'Daily Tasbih Goal (Counts)'}
                      </label>
                      <span className="font-mono-tabular text-base font-bold text-[var(--d360-gold)]">
                        {preferences.dailyTasbihGoal}
                      </span>
                    </div>
                    <input
                      id="goal-tasbih"
                      type="range"
                      min={33}
                      max={300}
                      step={33}
                      value={preferences.dailyTasbihGoal}
                      onChange={(e) =>
                        onUpdatePreferences({ dailyTasbihGoal: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--d360-gold)]"
                    />
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl bg-[var(--d360-emerald-soft)] p-4 text-sm text-[var(--d360-text-secondary)]">
                    <Sparkles className="h-5 w-5 shrink-0 text-[var(--d360-emerald)] mt-0.5" />
                    <p>
                      {isBn
                        ? 'আপনার সমস্ত বুকমার্ক, নামাজের রেকর্ড, রমজান ট্র্যাকার এবং তাসবিহ অগ্রগতি নিরাপদে আপনার ডিভাইসে সংরক্ষিত থাকবে।'
                        : 'Your prayer logs, Quran bookmarks, Ramadan fasting calendar, and Tasbih history are saved automatically on your device.'}
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Action Bar */}
        <div className="mx-auto mt-10 flex w-full max-w-xl items-center justify-between gap-4 border-t border-[var(--d360-border)] pt-5">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-5 py-2.5 text-sm font-medium text-[var(--d360-text)] hover:border-[var(--d360-emerald)]/50 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {isBn ? 'পেছনে' : 'Back'}
            </button>
          ) : (
            <div />
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(2, s + 1))}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              {isBn ? 'পরবর্তী' : 'Continue'}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <Check className="h-4 w-4" />
              {isBn ? 'Deen360 শুরু করুন' : 'Enter Deen360'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
