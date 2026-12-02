# Deen360

A bilingual (Bengali & English) Islamic companion web application and installable Progressive Web App (PWA) built with React 19, Vite 8, Tailwind CSS v4, and Express 5 (`server.ts`).

---

## Key Capabilities

- **Smart Home Dashboard:** Tri-calendar date header (Hijri · Bangladesh Bangla Academy Bengali · Gregorian), live next-prayer countdown, Tahajjud last-third window, genuine personal worship tracker (zero fake defaults), and Daily Ayah, Hadith, and Masnoon Dua.
- **Prayer Times & Monthly Timetable:** 100% offline astronomical calculations supporting GPS, 14 Bangladesh districts, 7 global cities, 6 calculation conventions, Hanafi & Standard Asr, manual minute offsets, and 30-day timetables.
- **Complete Al-Quran (114 Surahs & 30 Juz):** Authentic Uthmani Arabic (`Tanzil`), Bengali (`Muhiuddin Khan`), and English (`Sahih International`) loaded via `/api/quran/surah/:number`, cached offline in IndexedDB, with EveryAyah verse-by-verse playback, repeat toggle, Khatam planner, and Hifz tracker.
- **Authentic Islamic Library:** Curated Hadith collection, 18+ Masnoon & Quranic Duas with grading/bookmarks, 99 Names of Allah (Asmaul Husna) with audio pronunciation, and step-by-step Wudu, Salah, and Umrah/Hajj Worship Guides.
- **Zakat & Fitra Calculator:** Gold (87.48g) and Silver (612.36g) Nisab calculation with editable BDT/USD metal rates, short-term debt deduction, and household Sadaqatul Fitra calculation.
- **Deen AI Assistant:** Server-side Gemini integration grounded with local verified-source RAG citations, voice input, TTS listen, helpful feedback, inaccuracy reporting (`POST /api/reports`), prompt-injection screening, and per-IP rate limiting.
- **Accessibility & Themes:** Light, Dark, and pure-black AMOLED themes, plus **Elderly Mode** (enlarged readable typography & touch targets) and **Low Data Mode**.
- **Admin & Content Verification Console (`/admin`):** Server-authenticated (`scrypt` + memory-only HMAC Bearer token) dashboard for live metrics, dataset versions, and resolving user-submitted content reports.

---

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env` and configure:

```env
GEMINI_API_KEY=your_server_side_gemini_api_key
ADMIN_PASSCODE=your_strong_admin_passcode_min_8_chars
```

> If `ADMIN_PASSCODE` is omitted, `/admin` offers a one-time first-run passcode setup screen locked immediately after claim.

### 2. Install & Run

```bash
npm install
npm run dev       # Development server on http://localhost:3000
```

### 3. Build, Test & Production Run

```bash
npx tsx --test src/utils/islamicMath.test.ts   # Unit tests (12/12)
npm run lint                                   # TypeScript check (tsc --noEmit)
npm run build                                  # Production Vite bundle -> dist/
npm start                                      # Node 22 native TS server (node server.ts)
```

---

## Documentation

- [`AUDIT_REPORT.md`](./AUDIT_REPORT.md) — Severity-classified audit findings and fixes
- [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) — Honest feature & browser limitation matrix
- [`SECURITY_REPORT.md`](./SECURITY_REPORT.md) — HTTP headers, rate limits, admin auth, and audit results
- [`DATA_SOURCES.md`](./DATA_SOURCES.md) — Religious dataset attributions and versions
- [`CHANGELOG.md`](./CHANGELOG.md) — Version history
