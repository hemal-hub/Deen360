# Changelog

All notable changes to Deen360 are documented here.

## [2.0.0] — Strict Critic Mode Production Upgrade

### Added
- **Complete 114-Surah & 30-Juz Quran System:** Added full 114-Surah metadata (`6,236` verified ayahs), 30-Juz index, server-side verified proxy (`GET /api/quran/surah/:number`) with automatic Bismillah deduplication, client-side IndexedDB offline caching, Ayah repeat mode, 30-Juz Khatam planner, and Hifz memorization tracker.
- **Zakat & Fitra Calculator (`ZakatCalculator.tsx`):** Gold (87.48g) and Silver (612.36g) Nisab calculation, short-term debt deduction, BDT/USD currency presets, and household Fitra calculator.
- **Masnoon Dua Library (`DuaLibrary.tsx`):** 18+ authenticated Duas with categories, search, Arabic script, transliteration, Bengali/English translations, source grading, copy, and bookmarks.
- **99 Names of Allah (`AsmaulHusnaView.tsx`):** Complete Asmaul Husna directory with search and Web Speech Arabic pronunciation.
- **Worship Guides (`WorshipGuidesView.tsx`):** Step-by-step bilingual guides for Wudu, Salah, and Umrah & Hajj.
- **Bangladesh Calendar & Enhanced Prayer System:** Added Bangla Academy Bengali date conversion (1 Boishakh = April 14), 14 Bangladesh districts + 7 global cities, manual per-prayer minute offsets, Tahajjud last-third calculation, and 30-day monthly timetable.
- **Upgraded Deen AI Assistant:** Added server-side verified-source RAG retrieval with Bengali stop-word/suffix normalization, structured Citation Cards, Web Speech voice input, TTS readout, thumbs-up feedback, and inaccuracy reporting (`POST /api/reports`).
- **Admin & Content Verification Console (`/admin`):** Server-authenticated (`scrypt` + memory-only HMAC Bearer token) panel for telemetry, dataset versions, and resolving user reports.
- **Accessibility, Performance & SEO:** Added Elderly Mode, Low Data Mode, `React.lazy` route code splitting, dynamic route `document.title` and `noindex` tags, Schema.org JSON-LD, `robots.txt`, and `sitemap.xml`.
- **Documentation Suite:** Added `AUDIT_REPORT.md`, `PROJECT_STATUS.md`, `SECURITY_REPORT.md`, `DATA_SOURCES.md`, `README.md`, and `CHANGELOG.md`.

### Changed
- Standardized design tokens to Emerald (`#064E3B`), Islamic Gold (`#D4AF37`), Accent Green (`#10B981`), Light (`#F8FAFC`), Dark (`#071C18`), and AMOLED (`#000000`) with `Hind Siliguri`, `Poppins`, `Amiri`, and `Scheherazade New` fonts.
- Purged all hardcoded demo/placeholder worship statistics from initial state so every user starts cleanly from `0`.
- Prioritized fast `gemini-3.1-flash-lite` before fallback in `/api/chat` to eliminate 503 latency spikes.

### Security
- Added iframe-compatible CSP, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and disabled `X-Powered-By`.
- Enforced per-IP sliding-window rate limits on `/api/chat`, `/api/quran/surah/:number`, `/api/reports`, and `/api/admin/*`.
- Added prompt-injection detection (`HTTP 400`) and strict input bounds validation across all API endpoints.
