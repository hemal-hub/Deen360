import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Flag,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  SendHorizontal,
  Sparkles,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getText } from '../data/i18n';
import { AI_SUGGESTED_PROMPTS } from '../data/ramadanData';
import type { ChatMessage, CitationRef, Language } from '../types';
import { Deen360Emblem } from './IslamicMotifs';

interface AiScholarChatProps {
  language: Language;
  messages: ChatMessage[];
  onAppendMessages: (msgs: ChatMessage[]) => void;
  onUpdateFeedback: (messageId: string, feedback: 'helpful' | 'reported') => void;
  onClearMessages: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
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
  onUpdateFeedback,
  onClearMessages,
}: AiScholarChatProps) {
  const isBn = language === 'bn';
  const t = getText(language);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [reportingMsgId, setReportingMsgId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  const streamRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());

  const showNotice = (text: string) => {
    setVoiceNotice(text);
    window.setTimeout(() => {
      setVoiceNotice((curr) => (curr === text ? null : curr));
    }, 4500);
  };

  useEffect(() => {
    const el = streamRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: messages.length > 1 ? 'smooth' : 'auto',
    });
  }, [messages.length, loading, errorMsg]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopTtsPlayback = () => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setTtsLoadingId(null);
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Failed to read audio'));
      reader.readAsDataURL(blob);
    });

  const startBrowserSpeechFallback = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showNotice(
        isBn
          ? 'আপনার ব্রাউজারে মাইক্রোফোন অনুমতি বা ভয়েস ইনপুট সমর্থিত নয়। অনুগ্রহ করে টাইপ করে প্রশ্ন করুন।'
          : 'Microphone permission or voice input is unavailable in this browser. Please type your question.'
      );
      return;
    }
    const recognition = new Ctor();
    recognition.lang = isBn ? 'bn-BD' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        setInput((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      showNotice(
        isBn
          ? 'মাইক্রোফোন চালু করা যায়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন অনুমতি দিন।'
          : 'Could not access microphone. Please allow microphone permission in browser settings.'
      );
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      showNotice(
        isBn ? 'ভয়েস রেকর্ডিং শুরু করা যায়নি।' : 'Unable to start voice recording.'
      );
    }
  };

  const toggleVoiceInput = async () => {
    if (transcribing) return;

    // Stop active recording if currently listening
    if (listening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        setListening(false);
        return;
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        setListening(false);
        return;
      }
      setListening(false);
      return;
    }

    // Prefer universal MediaRecorder -> Gemini 3.5 Transcribe (accurate Bengali/English/Arabic on all browsers)
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        audioChunksRef.current = [];

        const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : MediaRecorder.isTypeSupported('audio/mp4')
              ? 'audio/mp4'
              : '';

        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          stream.getTracks().forEach((tr) => tr.stop());
          mediaStreamRef.current = null;
          setListening(false);

          const blob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          audioChunksRef.current = [];
          if (blob.size < 400) {
            showNotice(
              isBn
                ? 'কথা খুব ছোট ছিল। মাইকে ট্যাপ করে পরিষ্কারভাবে বলুন।'
                : 'Recording was too short. Tap the mic and speak clearly.'
            );
            return;
          }

          setTranscribing(true);
          try {
            const audioBase64 = await blobToBase64(blob);
            const res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64,
                mimeType: blob.type || 'audio/webm',
                language,
              }),
            });
            const data = (await res.json()) as { transcript?: string; error?: string };
            if (res.ok && data.transcript) {
              setInput((prev) =>
                prev ? `${prev} ${data.transcript!.trim()}` : data.transcript!.trim()
              );
            } else {
              showNotice(
                data.error ||
                  (isBn
                    ? 'ভয়েস বুঝতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
                    : 'Could not transcribe voice. Please try again.')
              );
            }
          } catch {
            showNotice(
              isBn
                ? 'নেটওয়ার্ক সমস্যার কারণে ভয়েস রূপান্তর হয়নি।'
                : 'Network error while transcribing voice.'
            );
          } finally {
            setTranscribing(false);
          }
        };

        mediaRecorderRef.current = recorder;
        recorder.start();
        setListening(true);
        return;
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          showNotice(
            isBn
              ? 'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজার থেকে মাইক্রোফোন Allow করে আবার ট্যাপ করুন।'
              : 'Microphone permission was denied. Allow microphone access in your browser and try again.'
          );
          return;
        }
        // Fallback to native SpeechRecognition if MediaRecorder fails for device reasons
        startBrowserSpeechFallback();
        return;
      }
    }

    startBrowserSpeechFallback();
  };

  const toggleSpeak = async (msg: ChatMessage) => {
    if (speakingId === msg.id || ttsLoadingId === msg.id) {
      stopTtsPlayback();
      return;
    }

    stopTtsPlayback();

    const playWavUrl = async (url: string) => {
      if (!ttsAudioRef.current) {
        ttsAudioRef.current = new Audio();
        ttsAudioRef.current.setAttribute('playsinline', 'true');
      }
      const audio = ttsAudioRef.current;
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => {
        setSpeakingId(null);
        showNotice(isBn ? 'অডিও প্লে করা যায়নি।' : 'Audio playback failed.');
      };
      audio.src = url;
      setSpeakingId(msg.id);
      await audio.play();
    };

    const cachedUrl = ttsCacheRef.current.get(msg.id);
    if (cachedUrl) {
      try {
        await playWavUrl(cachedUrl);
      } catch {
        setSpeakingId(null);
      }
      return;
    }

    setTtsLoadingId(msg.id);
    try {
      const hasBengaliChars = /[\u0980-\u09FF]/.test(msg.content);
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: msg.content,
          language: hasBengaliChars ? 'bn' : language,
        }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };

      if (res.ok && data.audioBase64) {
        const binary = window.atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        ttsCacheRef.current.set(msg.id, url);
        setTtsLoadingId(null);
        await playWavUrl(url);
        return;
      }

      // Safe fallback: ONLY use speechSynthesis when a true matching language voice exists on device
      setTtsLoadingId(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        const targetPrefix = hasBengaliChars ? 'bn' : 'en';
        const matchingVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith(targetPrefix)
        );
        if (matchingVoice) {
          const cleanText = msg.content.replace(/[#*_`~>|]/g, ' ').replace(/\s+/g, ' ').trim();
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.voice = matchingVoice;
          utterance.lang = matchingVoice.lang;
          utterance.onend = () => setSpeakingId(null);
          utterance.onerror = () => setSpeakingId(null);
          setSpeakingId(msg.id);
          window.speechSynthesis.speak(utterance);
          return;
        }
      }

      showNotice(
        data.error ||
          (isBn
            ? 'বাংলা অডিও এই মুহূর্তে প্রস্তুত করা যায়নি। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।'
            : 'Audio voice could not be generated right now. Please try again shortly.')
      );
    } catch {
      setTtsLoadingId(null);
      showNotice(
        isBn
          ? 'অডিও লোড করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।'
          : 'Could not load audio. Please check your connection and try again.'
      );
    }
  };

  const submitInaccuracyReport = async (msg: ChatMessage) => {
    if (!reportReason.trim()) return;
    const msgIdx = messages.findIndex((m) => m.id === msg.id);
    const prevUser = msgIdx > 0 && messages[msgIdx - 1]?.role === 'user' ? messages[msgIdx - 1].content : '';
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: prevUser,
          answerSnippet: msg.content.slice(0, 480),
          reason: reportReason.trim(),
        }),
      });
      onUpdateFeedback(msg.id, 'reported');
      setReportingMsgId(null);
      setReportReason('');
      setReportNotice(
        isBn
          ? 'জাযাকাল্লাহু খাইরান — আপনার রিপোর্টটি পর্যালোচনার জন্য জমা হয়েছে।'
          : 'Thank you — your inaccuracy report has been logged for review.'
      );
      window.setTimeout(() => setReportNotice(null), 3500);
    } catch {
      setReportNotice(isBn ? 'রিপোর্ট পাঠানো যায়নি।' : 'Could not submit report.');
    }
  };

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
        let parsed: { reply?: string; citations?: CitationRef[]; error?: string } = {};
        try {
          parsed = JSON.parse(rawText) as {
            reply?: string;
            citations?: CitationRef[];
            error?: string;
          };
        } catch {
          parsed = {};
        }
        return { res, parsed, isJson: rawText.trim().startsWith('{') };
      };

      let result = await callChatApi();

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
            isBn
              ? 'সেশন মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পেজটি রিলোড করে আবার চেষ্টা করুন।'
              : 'Your session expired. Please reload and try again.'
          );
        } else if (response.status === 404 || response.status === 405) {
          setErrorMsg(
            isBn
              ? 'AI ব্যাকএন্ড সার্ভার পাওয়া যায়নি।'
              : 'The AI backend endpoint is unavailable on this host.'
          );
        } else {
          setErrorMsg(
            isBn
              ? 'সার্ভার সাময়িকভাবে ব্যস্ত আছে। কয়েক সেকেন্ড পর "আবার চেষ্টা করুন" ট্যাপ করুন।'
              : 'The AI server is temporarily busy. Please tap Retry in a few seconds.'
          );
        }
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        citations: Array.isArray(data.citations) ? data.citations : undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onAppendMessages([assistantMsg]);
    } catch (err) {
      setLastFailedPrompt(trimmed);
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      setErrorMsg(
        isOffline
          ? isBn
            ? 'ইন্টারনেট সংযোগ বন্ধ রয়েছে। অনলাইনে এসে আবার চেষ্টা করুন।'
            : 'You appear to be offline. Reconnect and tap Retry.'
          : isTimeout
            ? isBn
              ? 'উত্তর আসতে বেশি সময় লাগছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'The request timed out. Please try again.'
            : isBn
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
          <p className="mt-1 text-xs sm:text-sm text-[var(--d360-text-secondary)]">
            {t.ai.subtitle}
          </p>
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

      {reportNotice && (
        <p className="shrink-0 mt-2 rounded-xl bg-[var(--d360-emerald-soft)] px-3.5 py-2 text-xs font-medium text-[var(--d360-emerald)]">
          {reportNotice}
        </p>
      )}

      {voiceNotice && (
        <p
          role="status"
          className="shrink-0 mt-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-[var(--d360-text)]"
        >
          {voiceNotice}
        </p>
      )}

      {(listening || transcribing) && (
        <div
          role="status"
          className="shrink-0 mt-2 flex items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          <span className="inline-flex items-center gap-2">
            {transcribing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
            )}
            <span>
              {transcribing
                ? isBn
                  ? 'আপনার কথা লেখায় রূপান্তর হচ্ছে...'
                  : 'Transcribing your voice...'
                : isBn
                  ? 'শুনছি... কথা শেষ হলে মাইক বাটনে আবার ট্যাপ করুন।'
                  : 'Listening... tap the mic button again when finished.'}
            </span>
          </span>
          {listening && (
            <button
              type="button"
              onClick={() => void toggleVoiceInput()}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              {isBn ? 'শেষ করুন' : 'Stop'}
            </button>
          )}
        </div>
      )}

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
              <p className="font-quran text-2xl text-[var(--d360-gold)]">رَبِّ زِدْنِي عِلْمًا</p>
              <p className="text-sm text-[var(--d360-text-secondary)]">
                {isBn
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
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 space-y-3 ${
                    isUser
                      ? 'bg-[#064E3B] text-white'
                      : 'd360-card text-[var(--d360-text)]'
                  }`}
                >
                  <div className="whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed">
                    {isUser ? msg.content : renderFormattedText(msg.content)}
                  </div>

                  {/* Verified Source Citation Cards */}
                  {!isUser && msg.citations && msg.citations.length > 0 && (
                    <div
                      className="space-y-2 border-t border-[var(--d360-border-subtle)] pt-3"
                      data-testid="ai-citations"
                    >
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--d360-emerald)]">
                        <BookOpen className="h-3.5 w-3.5" />
                        {isBn ? 'যাচাইকৃত তথ্যসূত্র' : 'Verified References Retrieved'}
                      </p>
                      <div className="grid gap-2">
                        {msg.citations.map((cit, i) => (
                          <div
                            key={`${cit.reference}-${i}`}
                            className="rounded-xl border border-[var(--d360-border-subtle)] bg-[var(--d360-surface-muted)] px-3 py-2 text-xs"
                          >
                            <p className="font-semibold text-[var(--d360-text)]">
                              {cit.title}{' '}
                              <span className="font-mono-tabular font-normal text-[var(--d360-gold)]">
                                · {cit.reference}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[var(--d360-text-secondary)] line-clamp-2">
                              {cit.excerpt}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] ${
                      isUser ? 'text-emerald-100/80' : 'text-[var(--d360-text-muted)]'
                    }`}
                  >
                    <span className="font-mono-tabular">{msg.timestamp}</span>
                    {!isUser && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void toggleSpeak(msg)}
                          data-testid="ai-listen-button"
                          className="inline-flex items-center gap-1 hover:text-[var(--d360-emerald)] transition-colors"
                        >
                          {ttsLoadingId === msg.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--d360-emerald)]" />
                          ) : speakingId === msg.id ? (
                            <VolumeX className="h-3.5 w-3.5 text-[var(--d360-emerald)]" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {ttsLoadingId === msg.id
                              ? isBn
                                ? 'তৈরি হচ্ছে...'
                                : 'Loading...'
                              : speakingId === msg.id
                                ? isBn
                                  ? 'থামান'
                                  : 'Stop'
                                : isBn
                                  ? 'শুনুন'
                                  : 'Listen'}
                          </span>
                        </button>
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
                        <button
                          type="button"
                          onClick={() => onUpdateFeedback(msg.id, 'helpful')}
                          aria-label="Mark helpful"
                          className={`inline-flex items-center gap-1 transition-colors ${
                            msg.feedback === 'helpful'
                              ? 'text-[var(--d360-emerald)] font-semibold'
                              : 'hover:text-[var(--d360-emerald)]'
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReportingMsgId((curr) => (curr === msg.id ? null : msg.id))
                          }
                          aria-label="Report inaccuracy"
                          className={`inline-flex items-center gap-1 transition-colors ${
                            msg.feedback === 'reported'
                              ? 'text-amber-600 font-semibold'
                              : 'hover:text-amber-600'
                          }`}
                        >
                          <Flag className="h-3 w-3" />
                          <span>{isBn ? 'রিপোর্ট' : 'Report'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline Report Box */}
                  {!isUser && reportingMsgId === msg.id && (
                    <div className="mt-2 flex flex-col sm:flex-row gap-2 border-t border-[var(--d360-border-subtle)] pt-2.5">
                      <input
                        type="text"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder={
                          isBn
                            ? 'কোন তথ্য বা রেফারেন্সে অসংগতি আছে লিখুন...'
                            : 'Describe the citation or accuracy issue...'
                        }
                        className="flex-1 rounded-lg border border-[var(--d360-border)] bg-[var(--d360-surface-muted)] px-3 py-1.5 text-xs text-[var(--d360-text)]"
                      />
                      <button
                        type="button"
                        onClick={() => void submitInaccuracyReport(msg)}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        {isBn ? 'জমা দিন' : 'Submit'}
                      </button>
                    </div>
                  )}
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
                className="min-h-[38px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#064E3B] hover:bg-[#053E2F] px-3.5 text-xs font-semibold text-white transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isBn ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 pt-3 border-t border-[var(--d360-border)] flex items-center gap-2"
      >
        <button
          type="button"
          data-testid="ai-voice-button"
          onClick={() => void toggleVoiceInput()}
          disabled={transcribing}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          title={
            isBn
              ? listening
                ? 'রেকর্ডিং বন্ধ করুন'
                : 'ভয়েস দিয়ে প্রশ্ন করুন'
              : listening
                ? 'Stop voice input'
                : 'Ask by voice'
          }
          className={`min-h-[48px] min-w-[44px] inline-flex items-center justify-center rounded-xl border transition-colors ${
            listening
              ? 'border-rose-500 bg-rose-500/15 text-rose-600 animate-pulse'
              : transcribing
                ? 'border-[var(--d360-emerald)] bg-[var(--d360-emerald-soft)] text-[var(--d360-emerald)]'
                : 'border-[var(--d360-border)] bg-[var(--d360-surface)] text-[var(--d360-text-secondary)] hover:text-[var(--d360-emerald)]'
          }`}
        >
          {transcribing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : listening ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>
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
          className="min-h-[48px] min-w-[48px] sm:px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#064E3B] hover:bg-[#053E2F] text-sm font-semibold text-white disabled:opacity-45 transition-colors"
        >
          <SendHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">{t.ai.send}</span>
        </button>
      </form>
    </div>
  );
}
