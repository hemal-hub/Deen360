import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { Language } from '../types';

interface AdminDashboardProps {
  language: Language;
  onBack: () => void;
}

interface AdminOverview {
  uptimeSec: number;
  environment: string;
  aiConfigured: boolean;
  metrics: {
    totalChatRequests: number;
    successfulChatRequests: number;
    failedChatRequests: number;
    rateLimitHits: number;
    promptGuardTriggers: number;
    quranSurahFetches: number;
    quranAudioRequests: number;
  };
  caches: {
    cachedSurahs: number;
    maxSurahCache: number;
    cachedAudioClips: number;
    maxAudioCache: number;
  };
  datasets: Array<{
    id: string;
    name: string;
    version: string;
    source: string;
    coverage: string;
    verificationStatus: string;
  }>;
  reports: Array<{
    id: string;
    createdAt: string;
    question: string;
    answerSnippet: string;
    reason: string;
    status: 'open' | 'resolved';
  }>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ language, onBack }) => {
  const isBn = language === 'bn';
  const [statusMode, setStatusMode] = useState<'loading' | 'unclaimed' | 'env' | 'claimed'>(
    'loading'
  );
  // Security: Keep admin Bearer token strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as { mode?: 'unclaimed' | 'env' | 'claimed' };
      setStatusMode(data.mode ?? 'unclaimed');
    } catch {
      setError(isBn ? 'অ্যাডমিন স্ট্যাটাস লোড করা যায়নি।' : 'Unable to reach admin status API.');
    }
  }, [isBn]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const fetchOverview = useCallback(
    async (token: string) => {
      setLoadingOverview(true);
      setError(null);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setAuthToken(null);
          setOverview(null);
          setError(isBn ? 'সেশনের মেয়াদ শেষ হয়েছে। আবার সাইন ইন করুন।' : 'Session expired. Please sign in again.');
          return;
        }
        if (!res.ok) {
          throw new Error('Failed to load telemetry');
        }
        const data = (await res.json()) as AdminOverview;
        setOverview(data);
      } catch {
        setError(isBn ? 'সার্ভার ডেটা লোড করা যায়নি।' : 'Could not fetch server telemetry.');
      } finally {
        setLoadingOverview(false);
      }
    },
    [isBn]
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (passcode.trim().length < 8) {
      setError(
        isBn ? 'পাসকোড কমপক্ষে ৮ অক্ষরের হতে হবে।' : 'Passcode must be at least 8 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = statusMode === 'unclaimed' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error ?? (isBn ? 'প্রবেশ অনুমোদিত হয়নি।' : 'Authentication failed.'));
        return;
      }
      setPasscode('');
      setAuthToken(data.token);
      setStatusMode('claimed');
      await fetchOverview(data.token);
    } catch {
      setError(isBn ? 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' : 'Network error during authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (authToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // ignore network failure on logout
      }
    }
    setAuthToken(null);
    setOverview(null);
  };

  const handleResolveReport = async (reportId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}/resolve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await fetchOverview(authToken);
      }
    } catch {
      setError(isBn ? 'রিপোর্ট আপডেট করা যায়নি।' : 'Failed to resolve report.');
    }
  };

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
            {isBn ? 'সেটিংসে ফিরে যান' : 'Back to Settings'}
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--d360-text)] sm:text-3xl">
            {isBn ? 'অ্যাডমিন ও কনটেন্ট যাচাই প্যানেল' : 'Admin & Content Verification Console'}
          </h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">
            {isBn
              ? 'সার্ভার-যাচাইকৃত রিয়েল-টাইম AI ব্যবহার, ডেটাসেট ভার্সন এবং ব্যবহারকারীর রিপোর্ট পর্যালোচনা।'
              : 'Server-authenticated operational metrics, verified dataset registry, and religious inaccuracy reports.'}
          </p>
        </div>

        {authToken && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOverview(authToken)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-3 py-2 text-xs font-semibold text-[var(--d360-text)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
              {isBn ? 'রিফ্রেশ' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isBn ? 'লগআউট' : 'Sign Out'}
            </button>
          </div>
        )}
      </div>

      {!authToken ? (
        <section className="d360-card mx-auto max-w-md rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-[var(--d360-emerald)]">
            <Lock className="h-5 w-5" />
            <h2 className="text-base font-semibold text-[var(--d360-text)]">
              {statusMode === 'unclaimed'
                ? isBn
                  ? 'প্রথমবার অ্যাডমিন পাসকোড সেট করুন'
                  : 'One-Time Admin Setup'
                : isBn
                  ? 'অ্যাডমিন পাসকোড দিয়ে প্রবেশ করুন'
                  : 'Admin Authentication'}
            </h2>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[var(--d360-text-secondary)]">
            {statusMode === 'unclaimed'
              ? isBn
                ? 'সার্ভারে ADMIN_PASSCODE সেট না থাকায় আপনি একবারের জন্য কমপক্ষে ৮ অক্ষরের একটি সুরক্ষিত পাসকোড নির্ধারণ করতে পারেন।'
                : 'ADMIN_PASSCODE is not preconfigured on this server. Set a secure passcode (8+ characters) to claim the admin console for this server instance.'
              : isBn
                ? 'এই প্যানেলটি সার্ভার-যাচাইকৃত সেশন দ্বারা সুরক্ষিত। টোকেন কখনোই ব্রাউজার স্টোরেজে সংরক্ষণ করা হয় না।'
                : 'Protected by server-side scrypt verification and memory-only Bearer session tokens.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
            <label className="block">
              <span className="text-xs font-medium text-[var(--d360-text-secondary)]">
                {isBn ? 'অ্যাডমিন পাসকোড' : 'Admin Passcode'}
              </span>
              <input
                type="password"
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1 w-full rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--d360-text)]"
              />
            </label>

            {error && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || statusMode === 'loading'}
              className="w-full rounded-xl bg-[var(--d360-emerald)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--d360-emerald-hover)] disabled:opacity-50"
            >
              {submitting
                ? isBn
                  ? 'যাচাই হচ্ছে...'
                  : 'Verifying...'
                : statusMode === 'unclaimed'
                  ? isBn
                    ? 'পাসকোড সেট ও প্রবেশ করুন'
                    : 'Claim & Enter Console'
                  : isBn
                    ? 'প্রবেশ করুন'
                    : 'Sign In'}
            </button>
          </form>
        </section>
      ) : overview ? (
        <div className="space-y-6">
          {/* Real Server Operational Telemetry */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="d360-card rounded-2xl p-4">
              <p className="text-xs text-[var(--d360-text-muted)]">
                {isBn ? 'AI অনুরোধ (সফল / মোট)' : 'AI Requests (OK / Total)'}
              </p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--d360-text)]">
                {overview.metrics.successfulChatRequests} / {overview.metrics.totalChatRequests}
              </p>
            </div>
            <div className="d360-card rounded-2xl p-4">
              <p className="text-xs text-[var(--d360-text-muted)]">
                {isBn ? 'রেট লিমিট / গার্ড ট্রিগার' : 'Rate Limits / Prompt Guard'}
              </p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--d360-text)]">
                {overview.metrics.rateLimitHits} / {overview.metrics.promptGuardTriggers}
              </p>
            </div>
            <div className="d360-card rounded-2xl p-4">
              <p className="text-xs text-[var(--d360-text-muted)]">
                {isBn ? 'ক্যাশড সূরা / অডিও ক্লিপ' : 'Cached Surahs / Audio Clips'}
              </p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--d360-emerald)]">
                {overview.caches.cachedSurahs} / {overview.caches.cachedAudioClips}
              </p>
            </div>
            <div className="d360-card rounded-2xl p-4">
              <p className="text-xs text-[var(--d360-text-muted)]">
                {isBn ? 'সার্ভার আপটাইম ও AI স্ট্যাটাস' : 'Server Uptime & AI'}
              </p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-[var(--d360-text)]">
                {Math.floor(overview.uptimeSec / 60)}m {overview.uptimeSec % 60}s ·{' '}
                {overview.aiConfigured ? 'OK' : 'NO KEY'}
              </p>
            </div>
          </div>

          {/* Dataset Verification Registry */}
          <section className="d360-card rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[var(--d360-emerald)]" />
              <h2 className="text-base font-semibold text-[var(--d360-text)]">
                {isBn ? 'ধর্মীয় ডেটাসেট ভার্সন ও উৎস নিবন্ধন' : 'Religious Dataset Versioning & Sources'}
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[var(--d360-border-subtle)]">
              {overview.datasets.map((ds) => (
                <div key={ds.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--d360-text)]">
                      {ds.name}{' '}
                      <span className="font-mono-tabular text-xs font-normal text-[var(--d360-text-muted)]">
                        v{ds.version}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--d360-text-secondary)]">{ds.source}</p>
                    <p className="text-xs text-[var(--d360-text-muted)]">{ds.coverage}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--d360-emerald)]">
                    <ShieldCheck className="h-4 w-4" />
                    Verified
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* User-Reported Religious Inaccuracies */}
          <section className="d360-card rounded-2xl p-5">
            <h2 className="text-base font-semibold text-[var(--d360-text)]">
              {isBn
                ? `ব্যবহারকারীর রিপোর্টকৃত অসংগতি (${overview.reports.length})`
                : `User-Reported Content Reviews (${overview.reports.length})`}
            </h2>

            {overview.reports.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--d360-text-secondary)]">
                {isBn
                  ? 'এখনো কোনো অসংগতি রিপোর্ট জমা পড়েনি।'
                  : 'No inaccuracy reports submitted during this server session.'}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {overview.reports.map((report) => (
                  <div
                    key={report.id}
                    className="rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs text-[var(--d360-text-muted)]">
                        {new Date(report.createdAt).toLocaleString()}
                      </span>
                      {report.status === 'resolved' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--d360-emerald)]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isBn ? 'সমাধান হয়েছে' : 'Resolved'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleResolveReport(report.id)}
                          className="rounded-lg bg-[var(--d360-emerald)] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          {isBn ? 'সমাধান চিহ্নিত করুন' : 'Mark Resolved'}
                        </button>
                      )}
                    </div>
                    {report.question && (
                      <p className="mt-2 text-xs font-semibold text-[var(--d360-text)]">
                        Q: {report.question}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[var(--d360-text-secondary)]">
                      {report.answerSnippet}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                      {isBn ? 'কারণ:' : 'Reason:'} {report.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
};
