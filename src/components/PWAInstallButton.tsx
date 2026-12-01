import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'sidebar' | 'settings';
}

export function PWAInstallButton({
  language,
  variant = 'sidebar',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const isBn = language === 'bn';

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  // Suppress install UI when already running in standalone installed PWA mode
  if (isInstalled) {
    return null;
  }

  const label = isInstallable
    ? isBn
      ? 'অ্যাপ ইনস্টল করুন'
      : 'Install App'
    : isIOS
      ? isBn
        ? 'iPhone-এ ইনস্টল করুন'
        : 'Install on iOS'
      : isBn
        ? 'ফোনে ইনস্টল নির্দেশিকা'
        : 'Install as App';

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        data-testid={`pwa-install-btn-${variant}`}
        className={
          variant === 'settings'
            ? 'min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-4 text-xs font-semibold text-white transition-colors whitespace-nowrap'
            : 'w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-3 text-xs font-semibold text-white transition-colors whitespace-nowrap'
        }
      >
        {isIOS ? <Smartphone className="h-4 w-4 shrink-0" /> : <Download className="h-4 w-4 shrink-0" />}
        <span>{label}</span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            onClick={() => setShowGuide(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="d360-card w-full max-w-md rounded-3xl p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="pwa-guide-title" className="text-lg font-bold">
                  {isIOS
                    ? isBn
                      ? 'iPhone / iPad-এ Deen360 ইনস্টল'
                      : 'Install Deen360 on iOS'
                    : isBn
                      ? 'মোবাইলে Deen360 ইনস্টল করুন'
                      : 'Install Deen360 on Your Device'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--d360-surface-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2.5 text-sm text-[var(--d360-text-secondary)] list-decimal pl-5">
                  <li>
                    {isBn
                      ? 'Safari ব্রাউজারের নিচের Share বাটনে ট্যাপ করুন।'
                      : 'Tap the Share button in the Safari toolbar.'}
                  </li>
                  <li>
                    {isBn
                      ? 'নিচে স্ক্রল করে "Add to Home Screen" নির্বাচন করুন।'
                      : 'Scroll down and tap "Add to Home Screen".'}
                  </li>
                  <li>
                    {isBn
                      ? 'উপরে ডানে "Add" ট্যাপ করলেই Deen360 অ্যাপ আইকন হোম স্ক্রিনে যুক্ত হবে।'
                      : 'Tap "Add" to launch Deen360 like a native app.'}
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 text-sm text-[var(--d360-text-secondary)] list-decimal pl-5">
                  <li>
                    {isBn
                      ? 'আপনার ডিপ্লয় করা লাইভ লিংকটি Android Chrome ব্রাউজারে খুলুন।'
                      : 'Open your deployed Deen360 link in Chrome or Edge.'}
                  </li>
                  <li>
                    {isBn
                      ? 'ব্রাউজারের উপরের মেনু (⋮) থেকে "Install app" বা "Add to Home screen" ট্যাপ করুন।'
                      : 'Tap the browser menu (⋮) and choose "Install app" or click the address-bar install icon.'}
                  </li>
                  <li>
                    {isBn
                      ? 'APK ফাইল বানাতে চাইলে লাইভ লিংকটি pwabuilder.com-এ দিয়ে সরাসরি Android APK ডাউনলোড করতে পারবেন।'
                      : 'To package an Android APK, paste your deployed URL into pwabuilder.com.'}
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#046A4E] hover:bg-[#035740] text-sm font-semibold text-white transition-colors"
              >
                {isBn ? 'বুঝেছি' : 'Got it'}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function OfflineIndicator({ language }: { language: Language }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {language === 'bn'
          ? 'অফলাইন মোড — সংরক্ষিত ডেটা ব্যবহার হচ্ছে'
          : 'Offline Mode — Using cached data'}
      </span>
    </div>
  );
}
