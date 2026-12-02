import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calculator, CheckCircle2, Info, Scale } from 'lucide-react';
import type { Language } from '../types';
import {
  calculateFitra,
  calculateZakat,
  GOLD_NISAB_GRAMS,
  SILVER_NISAB_GRAMS,
} from '../utils/islamicMath';

interface ZakatCalculatorProps {
  language: Language;
  onBack: () => void;
}

type CurrencyCode = 'BDT' | 'USD';

const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; defaultGoldGram: number; defaultSilverGram: number; defaultFitra: number }
> = {
  BDT: {
    symbol: '৳',
    defaultGoldGram: 12500,
    defaultSilverGram: 180,
    defaultFitra: 115,
  },
  USD: {
    symbol: '$',
    defaultGoldGram: 95,
    defaultSilverGram: 1.15,
    defaultFitra: 12,
  },
};

export const ZakatCalculator: React.FC<ZakatCalculatorProps> = ({ language, onBack }) => {
  const isBn = language === 'bn';
  const [currency, setCurrency] = useState<CurrencyCode>('BDT');
  const [nisabStandard, setNisabStandard] = useState<'silver' | 'gold'>('silver');

  const [goldPricePerGram, setGoldPricePerGram] = useState<string>(
    String(CURRENCY_CONFIG.BDT.defaultGoldGram)
  );
  const [silverPricePerGram, setSilverPricePerGram] = useState<string>(
    String(CURRENCY_CONFIG.BDT.defaultSilverGram)
  );
  const [cashAndBank, setCashAndBank] = useState<string>('0');
  const [goldGrams, setGoldGrams] = useState<string>('0');
  const [silverGrams, setSilverGrams] = useState<string>('0');
  const [investmentsAndBusiness, setInvestmentsAndBusiness] = useState<string>('0');
  const [receivables, setReceivables] = useState<string>('0');
  const [shortTermDebts, setShortTermDebts] = useState<string>('0');

  const [familyMembers, setFamilyMembers] = useState<string>('1');
  const [fitraPerPerson, setFitraPerPerson] = useState<string>(
    String(CURRENCY_CONFIG.BDT.defaultFitra)
  );

  const sym = CURRENCY_CONFIG[currency].symbol;

  const switchCurrency = (next: CurrencyCode) => {
    setCurrency(next);
    setGoldPricePerGram(String(CURRENCY_CONFIG[next].defaultGoldGram));
    setSilverPricePerGram(String(CURRENCY_CONFIG[next].defaultSilverGram));
    setFitraPerPerson(String(CURRENCY_CONFIG[next].defaultFitra));
  };

  const num = (val: string) => {
    const parsed = Number.parseFloat(val);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };

  const result = useMemo(
    () =>
      calculateZakat({
        cashAndBank: num(cashAndBank),
        goldGrams: num(goldGrams),
        goldPricePerGram: num(goldPricePerGram),
        silverGrams: num(silverGrams),
        silverPricePerGram: num(silverPricePerGram),
        investmentsAndBusiness: num(investmentsAndBusiness),
        receivables: num(receivables),
        shortTermDebts: num(shortTermDebts),
        nisabStandard,
      }),
    [
      cashAndBank,
      goldGrams,
      goldPricePerGram,
      silverGrams,
      silverPricePerGram,
      investmentsAndBusiness,
      receivables,
      shortTermDebts,
      nisabStandard,
    ]
  );

  const totalFitra = useMemo(
    () => calculateFitra(Number.parseInt(familyMembers, 10) || 0, num(fitraPerPerson)),
    [familyMembers, fitraPerPerson]
  );

  const formatMoney = (amount: number) =>
    `${sym}${amount.toLocaleString(isBn ? 'bn-BD' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--d360-emerald)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            {isBn ? 'ইসলামিক টুলস' : 'Back to Tools'}
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--d360-text)] sm:text-3xl">
            {isBn ? 'যাকাত ও ফিতরা ক্যালকুলেটর' : 'Zakat & Fitra Calculator'}
          </h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
            {isBn
              ? 'স্বর্ণ (৮৭.৪৮ গ্রাম / ৭.৫ ভরি) অথবা রৌপ্য (৬১২.৩৬ গ্রাম / ৫২.৫ ভরি) নিসাব অনুযায়ী নির্ভুল ২.৫% যাকাত হিসাব করুন।'
              : 'Calculate 2.5% annual Zakat using Gold (87.48g) or Silver (612.36g) Nisab standards and household Sadaqatul Fitra.'}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] p-1">
          {(['BDT', 'USD'] as CurrencyCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => switchCurrency(code)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                currency === code
                  ? 'bg-[var(--d360-emerald)] text-white'
                  : 'text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)]'
              }`}
            >
              {code} ({CURRENCY_CONFIG[code].symbol})
            </button>
          ))}
        </div>
      </div>

      {/* Nisab Standard & Editable Metal Reference Prices */}
      <section className="d360-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[var(--d360-emerald)]" />
            <h2 className="text-base font-semibold text-[var(--d360-text)]">
              {isBn ? 'নিসাব মানদণ্ড ও বর্তমান বাজারদর' : 'Nisab Standard & Current Metal Rates'}
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setNisabStandard('silver')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                nisabStandard === 'silver'
                  ? 'bg-[var(--d360-emerald)] text-white'
                  : 'border border-[var(--d360-border)] text-[var(--d360-text-secondary)]'
              }`}
            >
              {isBn
                ? `রৌপ্য (${SILVER_NISAB_GRAMS}g · প্রচলিত)`
                : `Silver (${SILVER_NISAB_GRAMS}g · Precautionary)`}
            </button>
            <button
              type="button"
              onClick={() => setNisabStandard('gold')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                nisabStandard === 'gold'
                  ? 'bg-[var(--d360-emerald)] text-white'
                  : 'border border-[var(--d360-border)] text-[var(--d360-text-secondary)]'
              }`}
            >
              {isBn ? `স্বর্ণ (${GOLD_NISAB_GRAMS}g)` : `Gold (${GOLD_NISAB_GRAMS}g)`}
            </button>
          </div>
        </div>

        <p className="mt-2 text-xs text-[var(--d360-text-muted)]">
          {isBn
            ? 'বিঃদ্রঃ নিচের প্রতি গ্রাম দর কেবল উদাহরণস্বরূপ। আপনার এলাকার আজকের নির্ভুল বাজুস/বাজার দর বসিয়ে হিসাব করুন।'
            : 'Note: Metal prices below are editable estimates. Enter your local jeweler or market rate per gram for exact precision.'}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
              {isBn ? `প্রতি গ্রাম স্বর্ণের মূল্য (${sym})` : `Gold price per gram (${sym})`}
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={goldPricePerGram}
              onChange={(e) => setGoldPricePerGram(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
              {isBn ? `প্রতি গ্রাম রৌপ্যের মূল্য (${sym})` : `Silver price per gram (${sym})`}
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={silverPricePerGram}
              onChange={(e) => setSilverPricePerGram(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
            />
          </label>
        </div>
      </section>

      {/* Main Assets & Live Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="d360-card rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[var(--d360-emerald)]" />
            <h2 className="text-base font-semibold text-[var(--d360-text)]">
              {isBn ? 'যাকাতযোগ্য সম্পদ ও ঋণ' : 'Zakatable Assets & Liabilities'}
            </h2>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn ? `নগদ ও ব্যাংক সঞ্চয় (${sym})` : `Cash & Bank Savings (${sym})`}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={cashAndBank}
                onChange={(e) => setCashAndBank(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn ? 'মালিকানাধীন স্বর্ণ (গ্রাম)' : 'Gold Owned (grams)'}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={goldGrams}
                onChange={(e) => setGoldGrams(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn ? 'মালিকানাধীন রৌপ্য (গ্রাম)' : 'Silver Owned (grams)'}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={silverGrams}
                onChange={(e) => setSilverGrams(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn
                  ? `ব্যবসায়িক পণ্য ও শেয়ার বিনিয়োগ (${sym})`
                  : `Business Inventory & Shares (${sym})`}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={investmentsAndBusiness}
                onChange={(e) => setInvestmentsAndBusiness(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn ? `পাওনা টাকা যা ফেরত আসবে (${sym})` : `Expected Receivables (${sym})`}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={receivables}
                onChange={(e) => setReceivables(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn ? `বাদযোগ্য স্বল্পমেয়াদী ঋণ (${sym})` : `Deductible Short-Term Debts (${sym})`}
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={shortTermDebts}
                onChange={(e) => setShortTermDebts(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
              />
            </label>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl bg-[#064E3B] p-6 text-white lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
              {isBn ? 'বার্ষিক প্রদেয় যাকাত (২.৫%)' : 'Annual Zakat Payable (2.5%)'}
            </p>
            <p className="mt-2 font-mono-tabular text-3xl font-bold tracking-tight sm:text-4xl">
              {formatMoney(result.zakatPayable)}
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-100">
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
              {result.isEligible
                ? isBn
                  ? 'আপনার নিট সম্পদ নিসাব পরিমাণ অতিক্রম করেছে (যাকাত ফরজ)।'
                  : 'Net zakatable wealth meets or exceeds Nisab (Zakat applies).'
                : isBn
                  ? 'নিট সম্পদ নিসাবের নিচে থাকায় বর্তমানে যাকাত ফরজ নয়।'
                  : 'Net wealth is below the selected Nisab threshold.'}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-emerald-100/80">
                  {isBn ? 'মোট যাকাতযোগ্য সম্পদ' : 'Gross Zakatable Assets'}
                </span>
                <span className="font-mono-tabular font-medium">
                  {formatMoney(result.grossZakatableAssets)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-100/80">
                  {isBn ? 'বাদযোগ্য ঋণ' : 'Deductible Debts'}
                </span>
                <span className="font-mono-tabular font-medium">
                  -{formatMoney(result.deductibleDebts)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-100/80">
                  {isBn ? 'নিট যাকাতযোগ্য সম্পদ' : 'Net Zakatable Wealth'}
                </span>
                <span className="font-mono-tabular font-semibold">
                  {formatMoney(result.netZakatableWealth)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-100/80">
                  {isBn
                    ? `নিসাব সীমা (${nisabStandard === 'silver' ? 'রৌপ্য' : 'স্বর্ণ'})`
                    : `Nisab Threshold (${nisabStandard === 'silver' ? 'Silver' : 'Gold'})`}
                </span>
                <span className="font-mono-tabular font-semibold text-[#D4AF37]">
                  {formatMoney(result.nisabThreshold)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-black/20 p-3 text-xs leading-relaxed text-emerald-50/90">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            <span>
              {isBn
                ? 'এক চান্দ্র বছর (হাওল) নিসাব পরিমাণ সম্পদ পূর্ণ হলে যাকাত ফরজ হয়। জটিল ব্যবসায়িক বা যৌথ সম্পদের জন্য যোগ্য মুফতির পরামর্শ নিন।'
                : 'Zakat becomes due after holding Nisab-level wealth for one lunar year (Hawl). Consult a qualified scholar for complex business equities.'}
            </span>
          </div>
        </section>
      </div>

      {/* Sadaqatul Fitra Calculator */}
      <section className="d360-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--d360-text)]">
              {isBn ? 'সদকাতুল ফিতর (ফিতরা) হিসাব' : 'Sadaqatul Fitra Calculator'}
            </h2>
            <p className="mt-1 text-xs text-[var(--d360-text-secondary)]">
              {isBn
                ? 'ঈদুল ফিতরের নামাজের আগে পরিবারের প্রতিটি সদস্যের পক্ষ থেকে ফিতরা আদায় করতে হয়। প্রতি বছর ইসলামিক ফাউন্ডেশন ঘোষিত দর বসান।'
                : 'Payable before Eid al-Fitr prayer for each dependent member of the household. Adjust per-person rate to your local scholarly authority.'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[var(--d360-text-muted)]">
              {isBn ? 'মোট প্রদেয় ফিতরা' : 'Total Fitra Payable'}
            </p>
            <p className="font-mono-tabular text-2xl font-bold text-[var(--d360-emerald)]">
              {formatMoney(totalFitra)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
              {isBn ? 'পরিবারের সদস্য সংখ্যা' : 'Household Members'}
            </span>
            <input
              type="number"
              min="1"
              step="1"
              value={familyMembers}
              onChange={(e) => setFamilyMembers(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
              {isBn ? `জনপ্রতি ফিতরার হার (${sym})` : `Fitra Rate Per Person (${sym})`}
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={fitraPerPerson}
              onChange={(e) => setFitraPerPerson(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-2 text-sm font-mono-tabular text-[var(--d360-text)]"
            />
          </label>
        </div>
      </section>
    </div>
  );
};
