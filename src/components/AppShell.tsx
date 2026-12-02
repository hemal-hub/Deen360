import type { ReactNode } from 'react';
import {
  BookOpen,
  Calculator,
  Calendar,
  Compass,
  Grid2x2,
  HeartHandshake,
  Home,
  MessageSquareText,
  Moon,
  ScrollText,
  Settings,
  Smartphone,
  Sun,
  User,
  CircleDot,
} from 'lucide-react';
import { getText } from '../data/i18n';
import type { AppRoute, Language, ThemeMode } from '../types';
import { Deen360Emblem } from './IslamicMotifs';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  language: Language;
  theme: ThemeMode;
  onCycleTheme: () => void;
  onToggleLanguage: () => void;
  displayName: string;
  children: ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  language,
  theme,
  onCycleTheme,
  onToggleLanguage,
  displayName,
  children,
}: AppShellProps) {
  const t = getText(language);

  const primaryTabs: Array<{ id: AppRoute; label: string; Icon: typeof Home }> = [
    { id: 'home', label: t.nav.home, Icon: Home },
    { id: 'quran', label: t.nav.quran, Icon: BookOpen },
    { id: 'hadith', label: t.nav.hadith, Icon: ScrollText },
    { id: 'ai', label: t.nav.ai, Icon: MessageSquareText },
    { id: 'tools', label: t.nav.tools, Icon: Grid2x2 },
  ];

  const utilityRoutes: Array<{ id: AppRoute; label: string; Icon: typeof Compass }> = [
    { id: 'duas', label: t.nav.duas, Icon: HeartHandshake },
    { id: 'zakat', label: t.nav.zakat, Icon: Calculator },
    { id: 'qibla', label: t.nav.qibla, Icon: Compass },
    { id: 'tasbih', label: t.nav.tasbih, Icon: CircleDot },
    { id: 'ramadan', label: t.nav.ramadan, Icon: Moon },
    { id: 'calendar', label: t.nav.calendar, Icon: Calendar },
  ];

  const isToolsGroupActive =
    activeRoute === 'tools' ||
    activeRoute === 'qibla' ||
    activeRoute === 'tasbih' ||
    activeRoute === 'ramadan' ||
    activeRoute === 'calendar' ||
    activeRoute === 'zakat' ||
    activeRoute === 'duas' ||
    activeRoute === 'asmaul' ||
    activeRoute === 'guides';

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'D';

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Smartphone;
  const themeLabel =
    theme === 'light'
      ? t.settings.light
      : theme === 'dark'
        ? t.settings.dark
        : t.settings.amoled;

  return (
    <div className="min-h-svh flex bg-[var(--d360-bg)] text-[var(--d360-text)]">
      {/* Desktop Sanctuary Sidebar */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 shrink-0 flex-col justify-between border-r border-[var(--d360-border)] bg-[var(--d360-surface)] px-5 py-6 sticky top-0 h-dvh">
        <div className="space-y-8 overflow-y-auto pr-1">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-3 text-left group w-full"
          >
            <Deen360Emblem className="h-9 w-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
            <div className="min-w-0">
              <span className="block text-lg font-bold tracking-tight leading-none">Deen360</span>
              <span className="mt-1 block text-xs text-[var(--d360-text-muted)] truncate">
                {t.brandSubtitle}
              </span>
            </div>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="space-y-1">
            {primaryTabs.map(({ id, label, Icon }) => {
              const active = id === 'tools' ? activeRoute === 'tools' : activeRoute === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)] font-semibold'
                      : 'text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)] hover:text-[var(--d360-text)]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Direct Worship Tools */}
          <div className="pt-4 border-t border-[var(--d360-border-subtle)] space-y-1">
            <p className="px-3.5 pb-1.5 text-xs font-medium text-[var(--d360-text-muted)]">
              {t.home.quickTools}
            </p>
            {utilityRoutes.map(({ id, label, Icon }) => {
              const active = activeRoute === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[42px] flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)] font-semibold'
                      : 'text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)] hover:text-[var(--d360-text)]'
                  }`}
                >
                  <Icon className="h-[17px] w-[17px] shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Sidebar Account & Quick Preferences */}
        <div className="pt-4 border-t border-[var(--d360-border-subtle)] space-y-2">
          <PWAInstallButton language={language} variant="sidebar" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Switch theme, current: ${themeLabel}`}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--d360-border)] px-3 text-xs font-medium text-[var(--d360-text-secondary)] hover:text-[var(--d360-text)] hover:border-[var(--d360-emerald)]/50 transition-colors whitespace-nowrap"
            >
              <ThemeIcon className="h-4 w-4 text-[var(--d360-gold)]" />
              <span>{themeLabel}</span>
            </button>
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Toggle language between English and Bengali"
              className="min-h-[42px] min-w-[52px] inline-flex items-center justify-center rounded-xl border border-[var(--d360-border)] px-3 text-xs font-semibold text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)] hover:border-[var(--d360-emerald)]/50 transition-colors whitespace-nowrap"
            >
              {language === 'en' ? 'বাংলা' : 'EN'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-current={activeRoute === 'profile' ? 'page' : undefined}
              className={`flex-1 min-h-[44px] flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                activeRoute === 'profile'
                  ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                  : 'hover:bg-[var(--d360-surface-muted)]'
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#064E3B] text-xs font-semibold text-white">
                {displayName.trim() ? initials : <User className="h-4 w-4" />}
              </span>
              <span className="text-sm font-medium truncate">
                {displayName.trim() || t.nav.profile}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label={t.nav.settings}
              aria-current={activeRoute === 'settings' ? 'page' : undefined}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                activeRoute === 'settings'
                  ? 'bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                  : 'text-[var(--d360-text-secondary)] hover:bg-[var(--d360-surface-muted)]'
              }`}
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top App Bar (56px height) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 flex items-center justify-between gap-3 px-4 border-b border-[var(--d360-border)] bg-[var(--d360-surface)]/92 backdrop-blur-md">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 min-h-[44px] whitespace-nowrap shrink-0"
          >
            <Deen360Emblem className="h-7 w-7 shrink-0" />
            <span className="text-base font-bold tracking-tight">Deen360</span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Switch language"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-xs font-semibold text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)]"
            >
              {language === 'en' ? 'বাংলা' : 'EN'}
            </button>
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Switch theme, current: ${themeLabel}`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--d360-text-secondary)] hover:text-[var(--d360-gold)]"
            >
              <ThemeIcon className="h-[19px] w-[19px]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(activeRoute === 'settings' ? 'profile' : 'settings')}
              aria-label={t.nav.settings}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${
                activeRoute === 'settings'
                  ? 'text-[var(--d360-emerald)]'
                  : 'text-[var(--d360-text-secondary)]'
              }`}
            >
              <Settings className="h-[19px] w-[19px]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label={t.nav.profile}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${
                activeRoute === 'profile'
                  ? 'text-[var(--d360-emerald)]'
                  : 'text-[var(--d360-text-secondary)]'
              }`}
            >
              <User className="h-[19px] w-[19px]" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 pb-24 lg:py-8">
          {children}
        </main>

        {/* Fixed Mobile Bottom Navigation Bar (64px height -> combined sticky 120px / 844px = 14.2% <= 15% cap) */}
        <nav
          aria-label="Mobile bottom navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--d360-border)] bg-[var(--d360-surface)]/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-5 h-16 items-center max-w-lg mx-auto px-1">
            {primaryTabs.map(({ id, label, Icon }) => {
              const active = id === 'tools' ? isToolsGroupActive : activeRoute === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                    active
                      ? 'text-[var(--d360-emerald)] font-semibold'
                      : 'text-[var(--d360-text-muted)] hover:text-[var(--d360-text)]'
                  }`}
                >
                  <Icon className={`h-[21px] w-[21px] ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                  <span className="text-[11px] leading-none whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
      <OfflineIndicator language={language} />
    </div>
  );
}
