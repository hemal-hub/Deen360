import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { getText } from '../data/i18n';
import { DEFAULT_DHIKR_PRESETS } from '../data/ramadanData';
import type { DeenAppState, DhikrPreset, UserPreferences } from '../types';
import { getDateKey, toBengaliDigits } from '../utils/islamicMath';

interface DigitalTasbihProps {
  state: DeenAppState;
  onSelectPreset: (id: string) => void;
  onIncrement: () => boolean;
  onResetCurrent: () => void;
  onAddCustom: (preset: Omit<DhikrPreset, 'id' | 'isCustom'>) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
}

function playSoftClick(isCycleComplete: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = isCycleComplete ? 660 : 440;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isCycleComplete ? 0.18 : 0.06));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isCycleComplete ? 0.18 : 0.06));
  } catch {
    // Ignore audio context restrictions
  }
}

export function DigitalTasbih({
  state,
  onSelectPreset,
  onIncrement,
  onResetCurrent,
  onAddCustom,
  onUpdatePreferences,
}: DigitalTasbihProps) {
  const { preferences, tasbih } = state;
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const [showAddForm, setShowAddForm] = useState(false);
  const [customTranslit, setCustomTranslit] = useState('');
  const [customArabic, setCustomArabic] = useState('');
  const [customMeaning, setCustomMeaning] = useState('');
  const [customTarget, setCustomTarget] = useState(33);
  const [cycleNotice, setCycleNotice] = useState(false);

  const allPresets = [...DEFAULT_DHIKR_PRESETS, ...tasbih.customPresets];
  const activePreset =
    allPresets.find((p) => p.id === tasbih.activePresetId) ?? DEFAULT_DHIKR_PRESETS[0];

  const currentCount = tasbih.countsByPreset[activePreset.id] ?? 0;
  const currentCycles = tasbih.cyclesByPreset[activePreset.id] ?? 0;
  const todayKey = getDateKey(new Date());
  const todayTotal = tasbih.lastDateKey === todayKey ? tasbih.todayTotal : 0;

  const progressRatio = Math.min(1, currentCount / Math.max(1, activePreset.target));
  const ringRadius = 112;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const handleTap = () => {
    const completed = onIncrement();
    if (preferences.hapticFeedback && 'vibrate' in navigator) {
      navigator.vibrate(completed ? [30, 40, 30] : 14);
    }
    if (preferences.tasbihSound) {
      playSoftClick(completed);
    }
    if (completed) {
      setCycleNotice(true);
      window.setTimeout(() => setCycleNotice(false), 1800);
    }
  };

  const handleSaveCustom = (e: FormEvent) => {
    e.preventDefault();
    if (!customTranslit.trim()) return;
    onAddCustom({
      transliteration: customTranslit.trim(),
      arabic: customArabic.trim() || customTranslit.trim(),
      meaningEn: customMeaning.trim() || customTranslit.trim(),
      meaningBn: customMeaning.trim() || customTranslit.trim(),
      target: Math.max(1, Math.min(1000, Number(customTarget) || 33)),
    });
    setCustomTranslit('');
    setCustomArabic('');
    setCustomMeaning('');
    setCustomTarget(33);
    setShowAddForm(false);
  };

  const fmt = (n: number) => (isBn ? toBengaliDigits(n) : String(n));

  return (
    <div className="space-y-6" data-testid="digital-tasbih">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.tasbih.title}</h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.tasbih.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdatePreferences({ tasbihSound: !preferences.tasbihSound })}
            aria-pressed={preferences.tasbihSound}
            aria-label={t.settings.tasbihSound}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)] transition-colors"
          >
            {preferences.tasbihSound ? (
              <Volume2 className="h-4 w-4 text-[var(--d360-emerald)]" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-3.5 text-xs font-semibold hover:border-[var(--d360-emerald)]/60 transition-colors"
          >
            <Plus className="h-4 w-4 text-[var(--d360-emerald)]" />
            <span>{t.tasbih.addCustom}</span>
          </button>
        </div>
      </div>

      {/* Custom Dhikr Form */}
      {showAddForm && (
        <form onSubmit={handleSaveCustom} className="d360-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t.tasbih.customTitle}</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              aria-label={t.tasbih.cancel}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[var(--d360-surface-muted)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="custom-dhikr-name" className="block text-xs font-medium mb-1">
                {isBn ? 'জিকিরের নাম / উচ্চারণ *' : 'Dhikr Title / Transliteration *'}
              </label>
              <input
                id="custom-dhikr-name"
                type="text"
                required
                value={customTranslit}
                onChange={(e) => setCustomTranslit(e.target.value)}
                placeholder="SubhanAllahi wa bihamdihi"
                className="w-full min-h-[44px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="custom-dhikr-arabic" className="block text-xs font-medium mb-1">
                {isBn ? 'আরবি পাঠ (ঐচ্ছিক)' : 'Arabic Text (Optional)'}
              </label>
              <input
                id="custom-dhikr-arabic"
                type="text"
                value={customArabic}
                onChange={(e) => setCustomArabic(e.target.value)}
                placeholder="سُبْحَانَ اللَّهِ وَبِحَمْدِهِ"
                className="w-full min-h-[44px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm font-arabic text-right"
              />
            </div>
            <div>
              <label htmlFor="custom-dhikr-meaning" className="block text-xs font-medium mb-1">
                {isBn ? 'অর্থ' : 'Meaning'}
              </label>
              <input
                id="custom-dhikr-meaning"
                type="text"
                value={customMeaning}
                onChange={(e) => setCustomMeaning(e.target.value)}
                placeholder={isBn ? 'আল্লাহর পবিত্রতা ও প্রশংসা' : 'Glory and praise be to Allah'}
                className="w-full min-h-[44px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="custom-dhikr-target" className="block text-xs font-medium mb-1">
                {isBn ? 'লক্ষ্য সংখ্যা' : 'Target per Cycle'}
              </label>
              <input
                id="custom-dhikr-target"
                type="number"
                min={1}
                max={1000}
                value={customTarget}
                onChange={(e) => setCustomTarget(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-bg)] px-3.5 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[42px] rounded-xl px-4 text-xs font-medium text-[var(--d360-text-secondary)]"
            >
              {t.tasbih.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#046A4E] hover:bg-[#035740] px-5 text-xs font-semibold text-white"
            >
              {t.tasbih.savePreset}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Tactile Counter Surface */}
        <div className="lg:col-span-7 d360-card rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
          <div className="space-y-1.5 max-w-md">
            <p className="font-arabic text-3xl sm:text-4xl leading-[1.8] text-[var(--d360-text)]">
              {activePreset.arabic}
            </p>
            <p className="text-base font-semibold text-[var(--d360-emerald)]">
              {activePreset.transliteration}
            </p>
            <p className="text-xs sm:text-sm text-[var(--d360-text-secondary)]">
              {isBn ? activePreset.meaningBn : activePreset.meaningEn}
            </p>
          </div>

          {/* Circular Tactile Tap Area */}
          <button
            type="button"
            onClick={handleTap}
            aria-label={`${t.tasbih.tapToCount} — ${activePreset.transliteration} (${currentCount} of ${activePreset.target})`}
            data-testid="tasbih-tap-button"
            className="group relative flex h-64 w-64 items-center justify-center rounded-full active:scale-[0.97] transition-transform duration-100 select-none"
          >
            <svg viewBox="0 0 256 256" className="absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx="128"
                cy="128"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-[var(--d360-surface-muted)]"
              />
              <circle
                cx="128"
                cy="128"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="text-[var(--d360-emerald)] transition-[stroke-dashoffset] duration-150"
              />
            </svg>

            <div className="relative z-10 flex h-48 w-48 flex-col items-center justify-center rounded-full bg-gradient-to-b from-[#046A4E] to-[#034432] text-white shadow-xl group-hover:from-[#057A5A] group-hover:to-[#034F3A] transition-colors">
              <span
                className="font-mono-tabular text-5xl font-bold tracking-tight"
                data-testid="tasbih-count"
              >
                {fmt(currentCount)}
              </span>
              <span className="mt-1 font-mono-tabular text-xs text-[#D5E6DF]">
                / {fmt(activePreset.target)}
              </span>
              <span className="mt-3 text-[11px] font-medium text-[#E8C574]">
                {cycleNotice
                  ? isBn
                    ? 'চক্র সম্পন্ন হয়েছে'
                    : 'Cycle completed'
                  : t.tasbih.tapToCount}
              </span>
            </div>
          </button>

          {/* Metrics & Reset */}
          <div className="w-full grid grid-cols-3 gap-3 pt-2 border-t border-[var(--d360-border-subtle)]">
            <div>
              <p className="text-xs text-[var(--d360-text-muted)]">{t.tasbih.cycle}</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-[var(--d360-gold)]">
                {fmt(currentCycles)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--d360-text-muted)]">{t.tasbih.today}</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold">{fmt(todayTotal)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--d360-text-muted)]">{t.tasbih.lifetime}</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold">
                {fmt(tasbih.lifetimeTotal)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetCurrent}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] px-4 text-xs font-medium text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.tasbih.resetCurrent}</span>
          </button>
        </div>

        {/* Preset Selector Panel */}
        <div className="lg:col-span-5 space-y-2.5">
          {allPresets.map((preset) => {
            const active = preset.id === activePreset.id;
            const count = tasbih.countsByPreset[preset.id] ?? 0;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`w-full min-h-[72px] rounded-2xl border p-4 text-left flex items-center justify-between gap-3 transition-all ${
                  active
                    ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)]'
                    : 'border-[var(--d360-border)] bg-[var(--d360-surface)] hover:border-[var(--d360-emerald)]/50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{preset.transliteration}</p>
                  <p className="mt-0.5 text-xs text-[var(--d360-text-muted)] truncate">
                    {isBn ? preset.meaningBn : preset.meaningEn} · {fmt(count)}/{fmt(preset.target)}
                  </p>
                </div>
                <span className="font-arabic text-lg text-[var(--d360-gold)] shrink-0">
                  {preset.arabic}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
