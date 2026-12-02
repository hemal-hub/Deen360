import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  RefreshCw,
  SendHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getText } from '../data/i18n';
import { AI_SUGGESTED_PROMPTS } from '../data/ramadanData';
import type { ChatMessage, Language } from '../types';
import { Deen360Emblem } from './IslamicMotifs';

interface AiScholarChatProps {
  language: Language;
  messages: ChatMessage[];
  onAppendMessages: (msgs: ChatMessage[]) => void;
  onClearMessages: () => void;
}

function renderFormattedText(text: string) {
  const safeText = typeof text === 'string' ? text : '';
  const parts = safeText.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AiScholarChat({
  language,
  messages,
  onAppendMessages,
  onClearMessages,
}: AiScholarChatProps) {
  const t = getText(language);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const streamRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = streamRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: messages.length > 1 ? 'smooth' : 'auto',
    });
  }, [messages.length, loading, errorMsg]);

  const sendPrompt = async (promptText: string, options?: { isRetry?: boolean }) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);

    if (!options?.isRetry) {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onAppendMessages([userMsg]);
      setInput('');
    }
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);

    try {
      const historyPayload = messages
        .slice(-8)
        .filter(
          (m, idx, arr) =>
            !(
              options?.isRetry &&
              idx === arr.length - 1 &&
              m.role === 'user' &&
              m.content === trimmed
            )
        )
        .map((m) => ({ role: m.role, content: m.content }));

      const callChatApi = async () => {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            language,
            history: historyPayload,
          }),
        });
        const rawText = await res.text();
        let parsed: { reply?: string; error?: string } = {};
        try {
          parsed = JSON.parse(rawText) as { reply?: string; error?: string };
        } catch {
          parsed = {};
        }
        return { res, parsed, isJson: rawText.trim().startsWith('{') };
      };

      let result = await callChatApi();

      // Automatic silent retry once on transient 502/503/504 server spikes
      if (!result.res.ok && [502, 503, 504].includes(result.res.status)) {
        await new Promise((r) => window.setTimeout(r, 1200));
        result = await callChatApi();
      }

      const { res: response, parsed: data, isJson } = result;

      if (!response.ok || !data.reply) {
        setLastFailedPrompt(trimmed);
        if (data.error) {
          setErrorMsg(data.error);
        } else if (
          response.redirected ||
          response.status === 401 ||
          response.status === 403 ||
          (!isJson && response.status === 200)
        ) {
          setErrorMsg(
            language === 'bn'
              ? 'সেশন মেয়াদ শেষ হয়েছে বা প্রাইভেট লিংকে লগইন প্রয়োজন। পাবলিক Deploy লিংক অথবা ব্রাউজার থেকে অ্যাপটি খুলে আবার চেষ্টা করুন।'
              : 'Your session expired or requires sign-in on this link. Please open the public deployed URL or reopen in your browser and try again.'
          );
        } else if (response.status === 404 || response.status === 405) {
          setErrorMsg(
            language === 'bn'
              ? 'AI ব্যাকএন্ড সার্ভার পাওয়া যায়নি। অ্যাপটি ফুল-স্ট্যাক হিসেবে পুনরায় Deploy করে ব্যবহার করুন।'
              : 'The AI backend endpoint is unavailable on this host. Please redeploy the full-stack app.'
          );
        } else {
          // Check /api/health to distinguish missing GEMINI_API_KEY vs busy upstream
          let diagnosedMsg: string | null = null;
          try {
            const healthRes = await fetch('/api/health', {
              credentials: 'include',
              cache: 'no-store',
            });
            const healthText = await healthRes.text();
            if (healthRes.ok && healthText.trim().startsWith('{')) {
              const healthJson = JSON.parse(healthText) as { aiConfigured?: boolean };
              if (healthJson.aiConfigured === false) {
                diagnosedMsg =
                  language === 'bn'
                    ? 'ডিপ্লয় করা সার্ভারে GEMINI_API_KEY সেট করা নেই। Settings > Secrets প্যানেলে API key যুক্ত করে পুনরায় Deploy করুন।'
                    : 'GEMINI_API_KEY is not configured on the deployed server. Add it in Settings > Secrets and redeploy.';
              }
            }
          } catch {
            // Fall back to default message below
          }
          setErrorMsg(
            diagnosedMsg ??
              (language === 'bn'
                ? 'সার্ভার সাময়িকভাবে ব্যস্ত আছে। কয়েক সেকেন্ড পর "আবার চেষ্টা করুন" ট্যাপ করুন।'
                : 'The AI server is temporarily busy. Please tap Retry in a few seconds.')
          );
        }
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onAppendMessages([assistantMsg]);
    } catch (err) {
      setLastFailedPrompt(trimmed);
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      setErrorMsg(
        isOffline
          ? language === 'bn'
            ? 'ইন্টারনেট সংযোগ বন্ধ রয়েছে। অনলাইনে এসে আবার চেষ্টা করুন।'
            : 'You appear to be offline. Reconnect to the internet and tap Retry.'
          : isTimeout
            ? language === 'bn'
              ? 'উত্তর আসতে বেশি সময় লাগছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'The request timed out. Please try again.'
            : language === 'bn'
              ? 'সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।'
              : 'Network error while reaching the AI assistant. Please check your connection and try again.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.content).catch(() => {});
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const suggestions = AI_SUGGESTED_PROMPTS[language];

  return (
    <div
      className="flex flex-col h-[calc(100svh-9.75rem)] min-h-[380px] lg:h-[calc(100svh-4.5rem)] max-h-[860px]"
      data-testid="ai-scholar-chat"
    >
      {/* Header */}
      <div className="shrink-0 flex items-start justify-between gap-4 pb-3 border-b border-[var(--d360-border)]">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight">{t.ai.title}</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--d360-text-secondary)]">{t.ai.subtitle}</p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearMessages}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-3.5 text-xs font-medium text-[var(--d360-text-secondary)] hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.ai.clear}</span>
          </button>
        )}
      </div>

      {/* Scholarly Adab Notice */}
      <p className="shrink-0 py-2 text-xs text-[var(--d360-text-muted)] border-b border-[var(--d360-border-subtle)]">
        {t.ai.disclaimer}
      </p>

      {/* Conversation Stream */}
      <div
        ref={streamRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 space-y-4 pr-1"
      >
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-6 space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--d360-emerald-soft)]">
                <Deen360Emblem className="h-9 w-9" />
              </div>
              <p className="font-arabic text-2xl text-[var(--d360-gold)]">
                رَبِّ زِدْنِي عِلْمًا
              </p>
              <p className="text-sm text-[var(--d360-text-secondary)]">
                {language === 'bn'
                  ? '“হে আমার প্রতিপালক, আমার জ্ঞান বৃদ্ধি করে দিন।” — সূরা ত্বহা ২০:১১৪'
                  : '“My Lord, increase me in knowledge.” — Surah Ta-Ha 20:114'}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--d360-text-muted)]">
                {t.ai.suggestedTitle}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendPrompt(q)}
                    className="d360-card min-h-[56px] rounded-2xl p-4 text-left text-sm text-[var(--d360-text)] hover:border-[var(--d360-emerald)]/60 transition-colors flex items-start gap-2.5"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--d360-gold)] mt-0.5" />
                    <span className="leading-snug">{q}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 space-y-2 ${
                    isUser
                      ? 'bg-[#046A4E] text-white'
                      : 'd360-card text-[var(--d360-text)]'
                  }`}
                >
                  <div className="whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed">
                    {isUser ? msg.content : renderFormattedText(msg.content)}
                  </div>
                  <div
                    className={`flex items-center justify-between gap-4 pt-1 text-[11px] ${
                      isUser ? 'text-emerald-100/80' : 'text-[var(--d360-text-muted)]'
                    }`}
                  >
                    <span className="font-mono-tabular">{msg.timestamp}</span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        className="inline-flex items-center gap-1 hover:text-[var(--d360-emerald)] transition-colors"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>{t.quran.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>{t.quran.copy}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex justify-start" aria-live="polite">
            <div className="d360-card rounded-2xl px-5 py-3.5 flex items-center gap-3 text-sm text-[var(--d360-text-secondary)]">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--d360-emerald)] border-t-transparent" />
              <span>{t.ai.thinking}</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-sm text-[var(--d360-text)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void sendPrompt(lastFailedPrompt, { isRetry: true })}
                disabled={loading}
                className="min-h-[38px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-3.5 text-xs font-semibold text-white transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
              </button>
            )}
          </div>
        )}

      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 pt-3 border-t border-[var(--d360-border)] flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.ai.placeholder}
          aria-label={t.ai.placeholder}
          readOnly={loading}
          aria-busy={loading}
          enterKeyHint="send"
          className="flex-1 min-h-[48px] rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-sm text-[var(--d360-text)] placeholder:text-[var(--d360-text-muted)] read-only:opacity-65"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={t.ai.send}
          className="min-h-[48px] min-w-[48px] sm:px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] text-sm font-semibold text-white disabled:opacity-45 transition-colors"
        >
          <SendHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">{t.ai.send}</span>
        </button>
      </form>
    </div>
  );
}
