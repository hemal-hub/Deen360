# Deen360 — Audit Report (Strict Critic Mode)

**Audit Date:** December 2026  
**Target Version:** Deen360 v2.0.0  
**Scope:** Full-stack audit of React 19 SPA, Express 5 (`server.ts`), Islamic datasets, astronomical/jurisprudential calculators, security posture, accessibility, SEO, and offline PWA capabilities.

---

## Executive Summary

A comprehensive line-by-line review of the original Deen360 codebase identified **4 Critical**, **6 High**, **6 Medium**, and **3 Low** defects across religious data completeness, hardcoded placeholder stats, security hardening, UI/UX accessibility, and feature gaps. All Critical and High issues—plus all Medium and Low defects feasible within the local-first + Express runtime—have been fixed in source code and verified via automated unit tests, TypeScript checks, production server smoke tests, and live Chromium Desktop/Mobile inspection.

---

## Findings by Severity

### Critical

1. **Incomplete Quran Coverage (Only 12 Excerpt Surahs Instead of All 114 Surahs & 30 Juz)**
   - **Impact:** Users could not read Surah Al-Kahf, Surah Al-Baqarah, or 102 other Surahs; no Juz/Para navigation existed.
   - **Fix Applied:** Added complete authentic 114-Surah & 30-Juz index (`src/data/surahMeta.ts`, verified 6,236 total ayahs), server-side verified proxy (`GET /api/quran/surah/:number`) fetching Tanzil Uthmani Arabic, Sahih International (EN), and Muhiuddin Khan (BN) via AlQuran.cloud with automatic Bismillah deduplication, bounded LRU cache, and client-side IndexedDB offline persistence (`src/utils/offlineDb.ts`).

2. **Fake / Hardcoded User Worship Statistics in Initial Store State**
   - **Impact:** New users saw fabricated default metrics (`versesReadToday.count = 14`, pre-logged Ramadan fasts `1..6`, pre-populated bookmarks) presenting synthetic data as real personal worship history.
   - **Fix Applied:** Purged all hardcoded demo metrics from `src/store/useDeenStore.ts`. Every counter now initializes strictly at `0` / empty and increments only from genuine user actions.

3. **Missing HTTP Security Headers, Rate Limiting, and Prompt-Injection Protection**
   - **Impact:** Express server exposed `X-Powered-By`, lacked CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, lacked per-IP rate limiting on `/api/chat` and `/api/quran`, and forwarded raw user prompts to Gemini without injection screening or verified-source grounding.
   - **Fix Applied:** Hardened `server.ts` with iframe-compatible CSP, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, disabled `x-powered-by`, added per-IP sliding-window rate limits with `X-RateLimit-*` headers, added prompt-injection blocking (`HTTP 400`), and implemented local verified-library RAG retrieval returning structured `citations` with every answer.

4. **Missing Server-Authenticated Admin & Content Verification Console**
   - **Impact:** No secure workflow existed to inspect real API telemetry, dataset versions, or user-submitted inaccuracy reports.
   - **Fix Applied:** Built `/admin` (`src/components/AdminDashboard.tsx`) backed by `scrypt`-hashed passcode verification (`ADMIN_PASSCODE` env or one-time first-run setup), HMAC-SHA256 Bearer tokens stored in React memory only (never `localStorage`/`sessionStorage`), server-side rate limiting on login attempts, and `noindex, nofollow` robots protection.

---

### High

5. **Missing Core Islamic Utility Modules (Zakat/Fitra, Masnoon Duas, 99 Names, Worship Guides)**
   - **Fix Applied:** Implemented `ZakatCalculator.tsx` (Gold 87.48g / Silver 612.36g Nisab, short-term debt deduction, 2.5% calculation, BDT/USD presets, Fitra calculator), `DuaLibrary.tsx` (18+ categorized authentic Masnoon Duas with Arabic/transliteration/BN/EN/source grading & bookmarks), `AsmaulHusnaView.tsx` (complete 99 Names of Allah with search & audio pronunciation via Web Speech API), and `WorshipGuidesView.tsx` (step-by-step Wudu, Salah, and Umrah/Hajj guides).

6. **Prayer Timetable Lacked Bangladesh District Coverage, Manual Offsets, Tahajjud Window, and Monthly View**
   - **Fix Applied:** Expanded `CITY_PRESETS` in `src/data/i18n.ts` to 14 Bangladesh divisions/districts + 7 global cities; added per-prayer minute offsets (`PrayerMinuteOffsets`), `calculateTahajjudWindow` (last third of night), 30-day `calculateMonthlyPrayerTimes` table inside `IslamicCalendar.tsx`, and honest web browser notification/background-audio disclosures in `SettingsView.tsx`.

7. **Home Dashboard Missing Bengali Calendar Date, Daily Dua, and Real Khatam Progress**
   - **Fix Applied:** Added Bangladesh Bangla Academy calendar converter (`gregorianToBengaliDate` — verified April 14 = 1 Boishakh), Tri-Calendar header (Hijri · Bengali · Gregorian), Tahajjud indicator on hero card, Daily Masnoon Dua card, and real Khatam Juz progress card.

8. **Deen AI Lacked Source Citation Cards, Voice Input, TTS Readout, and Inaccuracy Reporting**
   - **Fix Applied:** Upgraded `AiScholarChat.tsx` with verified citation cards (`Quran`, `Hadith`, `Dua`), Web Speech API microphone dictation, SpeechSynthesis audio playback, helpful thumbs-up feedback, and a modal/inline report form wired to `POST /api/reports`. Also prioritized fast `gemini-3.1-flash-lite` before fallback to eliminate 4+ second 503 latency stalls.

9. **Design System Palette, Fonts, and Accessibility Modes Needed Alignment**
   - **Fix Applied:** Standardized exact palette (`#064E3B`, `#D4AF37`, `#10B981`, `#F8FAFC`, `#071C18`, `#000000`), loaded `Hind Siliguri`, `Poppins`, `Amiri`, and `Scheherazade New` (Uthmani), added **Elderly Mode** (larger readable typography & touch targets) and **Low Data Mode** toggles in `SettingsView.tsx` and `src/index.css`.

10. **No Route-Level Code Splitting or Dynamic SEO Metadata**
    - **Fix Applied:** Converted heavy secondary views in `src/App.tsx` to `React.lazy` + `Suspense` skeleton fallbacks, added dynamic per-route `document.title` and `noindex, nofollow` on private routes (`/admin`, `/settings`, `/profile`), and added OpenGraph, Twitter Card, Schema.org JSON-LD, `/public/robots.txt`, and `/public/sitemap.xml`.

---

### Medium

11. **Quran Reader Missing Ayah Repeat, Khatam Planner, and Hifz Tracker** — Fixed in `QuranReader.tsx` and `useDeenStore.ts`.
12. **No Local Data Export / Backup Option** — Added JSON worship-progress export in `ProfileView.tsx`.
13. **Bengali RAG Token Matching Over-Weighted Generic Nouns (`সূরা`, `দোয়া`)** — Fixed in `server.ts` with Bengali stop-words and possessive suffix normalization (`-ের`, `-এর`).
14. **Quran Audio Fallback Resilience** — Preserved direct EveryAyah + server proxy (`/api/quran-audio/:reciter/:surah/:ayah`) fallback with single-tap mobile playback handling.
15. **Missing Dataset Attribution & Versioning Surface** — Added `DATASET_REGISTRY` visible in Settings and Admin, plus `DATA_SOURCES.md`.
16. **TypeScript Signature Consistency Across Calculators** — Aligned `calculateTahajjudWindow`, `calculateKhatamPlan`, `GOLD_NISAB_GRAMS`/`SILVER_NISAB_GRAMS`, and `JUZ_NAMES` types; verified 0 `tsc --noEmit` errors.

---

### Low

17. **Transient Dev-Only Build Warnings in `vite-plugin-pwa` Transitive `glob`/`minimatch` Packages** — Documented in `SECURITY_REPORT.md` (build-time devDependency only; 0 runtime vulnerabilities).
18. **External Font Fallback Resilience Offline** — Graceful system Arabic/Bengali/Latin font fallbacks configured in `src/index.css` when offline.
19. **Honest Browser Limitations Copy** — Explicitly documented Web Notification / background Adhan constraints in `SettingsView.tsx` and `PROJECT_STATUS.md`.
