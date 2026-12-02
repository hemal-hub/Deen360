import {
  ArrowRight,
  BookOpenCheck,
  Calculator,
  Calendar,
  CircleDot,
  Compass,
  HeartHandshake,
  Moon,
  Settings,
  Sparkles,
  User,
} from 'lucide-react';
import { HIJRI_MONTHS, getText } from '../data/i18n';
import { ASMAUL_HUSNA, MASNOON_DUAS } from '../data/islamicLibrary';
import type { AppRoute, DeenAppState, HijriDate } from '../types';
import { getDateKey, toBengaliDigits } from '../utils/islamicMath';

interface ToolsHubProps {
  state: DeenAppState;
  hijriDate: HijriDate;
  onNavigate: (route: AppRoute) => void;
}

export function ToolsHub({ state, hijriDate, onNavigate }: ToolsHubProps) {
  const lang = state.preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);
  const todayKey = getDateKey(new Date());
  const todayTasbih =
    state.tasbih.lastDateKey === todayKey ? state.tasbih.todayTotal : 0;
  const fastedDays = Object.values(state.ramadanFasts).filter((s) => s === 'fasted').length;
  const hijriMonth = HIJRI_MONTHS[hijriDate.month - 1] ?? HIJRI_MONTHS[0];

  const cards: Array<{
    route: AppRoute;
    title: string;
    description: string;
    metric: string;
    Icon: typeof Compass;
  }> = [
    {
      route: 'duas',
      title: isBn ? 'মাসনূন ও কুরআনিক দোয়া' : 'Masnoon & Quranic Duas',
      description: isBn
        ? 'সকাল-সন্ধ্যা, নামাজ, ক্ষমা ও সুরক্ষার প্রামাণ্য দোয়া ও জিকির'
        : 'Categorized authentic Prophetic & Quranic supplications with citations',
      metric: isBn
        ? `${toBengaliDigits(MASNOON_DUAS.length)} প্রামাণ্য দোয়া`
        : `${MASNOON_DUAS.length} verified Duas`,
      Icon: HeartHandshake,
    },
    {
      route: 'zakat',
      title: isBn ? 'যাকাত ও ফিতরা ক্যালকুলেটর' : 'Zakat & Fitra Calculator',
      description: isBn
        ? 'স্বর্ণ ও রৌপ্য নিসাব অনুযায়ী ২.৫% যাকাত এবং সদকাতুল ফিতর হিসাব'
        : 'Accurate 2.5% Zakat with Gold/Silver Nisab & household Fitra calculator',
      metric: '2.5% · Nisab',
      Icon: Calculator,
    },
    {
      route: 'asmaul',
      title: isBn ? 'আসমাউল হুসনা (৯৯ নাম)' : 'Asmaul Husna (99 Names)',
      description: isBn
        ? 'আল্লাহ তাআলার ৯৯টি সুন্দরতম নাম আরবি, উচ্চারণ ও বাংলা-ইংরেজি অর্থসহ'
        : 'Complete 99 Names of Allah with Arabic calligraphy and bilingual meanings',
      metric: isBn
        ? `${toBengaliDigits(ASMAUL_HUSNA.length)} নাম`
        : `${ASMAUL_HUSNA.length} Names`,
      Icon: Sparkles,
    },
    {
      route: 'guides',
      title: isBn ? 'ইবাদত নির্দেশিকা (অযু, নামাজ, হজ)' : 'Worship Guides (Wudu, Salah, Hajj)',
      description: isBn
        ? 'কুরআন ও সহীহ হাদিসের আলোকে অযু, নামাজ এবং হজ-উমরাহর ধারাবাহিক নিয়ম'
        : 'Step-by-step Wudu, Salah, and Umrah & Hajj educational reference guides',
      metric: isBn ? '৩টি গাইড' : '3 Guides',
      Icon: BookOpenCheck,
    },
    {
      route: 'qibla',
      title: t.qibla.title,
      description: t.qibla.subtitle,
      metric: isBn ? 'মক্কা অভিমুখ' : 'Makkah bearing',
      Icon: Compass,
    },
    {
      route: 'tasbih',
      title: t.tasbih.title,
      description: t.tasbih.subtitle,
      metric: isBn
        ? `আজ ${toBengaliDigits(todayTasbih)} বার`
        : `${todayTasbih} counted today`,
      Icon: CircleDot,
    },
    {
      route: 'ramadan',
      title: t.ramadan.title,
      description: t.ramadan.subtitle,
      metric: isBn
        ? `${toBengaliDigits(fastedDays)}/৩০ রোজা`
        : `${fastedDays}/30 fasts logged`,
      Icon: Moon,
    },
    {
      route: 'calendar',
      title: t.calendar.title,
      description: isBn
        ? 'হিজরি ও বাংলা ক্যালেন্ডার এবং মাসিক ৩০ দিনের নামাজের সময়সূচি'
        : 'Hijri calendar, Islamic events, and full 30-day monthly prayer timetable',
      metric: isBn
        ? `${toBengaliDigits(hijriDate.day)} ${hijriMonth.bn}`
        : `${hijriDate.day} ${hijriMonth.en} ${hijriDate.year} AH`,
      Icon: Calendar,
    },
    {
      route: 'profile',
      title: t.profile.title,
      description: t.profile.subtitle,
      metric: isBn
        ? `${toBengaliDigits(state.quranBookmarks.length + state.hadithBookmarks.length + state.duaBookmarks.length)} বুকমার্ক`
        : `${state.quranBookmarks.length + state.hadithBookmarks.length + state.duaBookmarks.length} saved items`,
      Icon: User,
    },
    {
      route: 'settings',
      title: t.settings.title,
      description: t.settings.subtitle,
      metric: state.preferences.theme.toUpperCase(),
      Icon: Settings,
    },
  ];

  return (
    <div className="space-y-6" data-testid="tools-hub">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.tools.title}</h1>
        <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.tools.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map(({ route, title, description, metric, Icon }) => (
          <button
            key={route}
            type="button"
            onClick={() => onNavigate(route)}
            className="d360-card group rounded-3xl p-6 text-left flex flex-col justify-between gap-5 hover:border-[var(--d360-emerald)]/60 transition-all"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]">
                <Icon className="h-6 w-6" />
              </div>
              <span className="text-xs font-medium text-[var(--d360-gold)] font-mono-tabular">
                {metric}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold group-hover:text-[var(--d360-emerald)] transition-colors">
                  {title}
                </h2>
                <ArrowRight className="h-4 w-4 text-[var(--d360-text-muted)] group-hover:translate-x-0.5 group-hover:text-[var(--d360-emerald)] transition-all" />
              </div>
              <p className="mt-1 text-sm text-[var(--d360-text-secondary)] leading-relaxed">
                {description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
