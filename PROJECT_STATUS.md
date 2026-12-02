# Deen360 — Project Status & Honesty Matrix

**Version:** 2.0.0  
**Last Verified:** December 2026  
**Deployment Runtime:** React 19 + Vite 8 + Tailwind CSS v4 + Express 5 (`server.ts`, Node 22 native TypeScript) + PWA Service Worker

This document provides an honest, transparent status of every subsystem in Deen360—clearly distinguishing features that are **fully implemented & verified** from features that depend on **external APIs, browser OS permissions, or unprovisioned cloud services**.

---

## Feature Implementation Matrix

| Subsystem | Status | Persistence / Source | Notes & Honest Limitations |
| :--- | :--- | :--- | :--- |
| **Smart Home Dashboard** | Implemented & Verified | Client local calculation + `localStorage` | Tri-calendar (Hijri, Bangla Academy Bengali, Gregorian), live countdown, Tahajjud window, real `0`-initialized worship stats, Daily Ayah/Hadith/Dua. |
| **Prayer Times & Monthly Timetable** | Implemented & Verified | 100% offline astronomical math (`src/utils/islamicMath.ts`) | Supports GPS, 14 Bangladesh districts, 7 global cities, 6 calculation methods, Standard/Hanafi Asr, manual minute offsets, and full 30-day timetable. |
| **Web Adhan & Notifications** | Implemented with Browser Caveats | Browser `Notification` API | Modern mobile/desktop web browsers suspend background timers when tabs are closed; UI explicitly explains this limitation and never promises reliable background Adhan in a closed browser tab. |
| **Complete Quran (114 Surahs / 30 Juz)** | Implemented & Verified | Bundled fallback + `/api/quran/surah/:number` + IndexedDB | All 114 Surahs (6,236 ayahs) and 30 Juz indexed. Full Arabic (Tanzil Uthmani), Sahih International (EN), and Muhiuddin Khan (BN) fetched on demand and cached offline in IndexedDB. |
| **Quran Audio (EveryAyah)** | Implemented & Verified | EveryAyah CDN + `/api/quran-audio` proxy | Verse-by-verse playback, repeat toggle, 3 licensed reciters (Al-Afasy, Al-Husary, Abdul Basit). Offline audio download requires manual caching per-network; background lock-screen audio depends on mobile OS browser policy. |
| **Word-by-Word Quran & Deep Tafsir** | Partial / Scoped | Bundled summary notes + verified translations | Full classical Tafsir volumes (e.g., Ibn Kathir) and per-word morphology JSON are not bundled offline to keep bundle size fast; never AI-fabricated. |
| **Curated Hadith Library** | Implemented & Verified | Verified local dataset (`src/data/hadithData.ts`) | Authentic Sahih Bukhari, Sahih Muslim, Sunan, and Riyadh-us-Saliheen narrations with Arabic, BN, EN, narrator, and grading. |
| **Masnoon Duas (18+) & 99 Names** | Implemented & Verified | Verified local dataset (`src/data/islamicLibrary.ts`) | Categorized Duas with source references, bookmarks, copy, and complete 99 Names of Allah with Web Speech Arabic audio readout. |
| **Worship Guides (Wudu, Salah, Umrah/Hajj)** | Implemented & Verified | Verified local dataset (`src/data/islamicLibrary.ts`) | Step-by-step educational guides with Arabic duas and bilingual instructions. |
| **Zakat & Fitra Calculator** | Implemented & Verified | 100% client-side math (`src/utils/islamicMath.ts`) | Gold (87.48g) and Silver (612.36g) Nisab standards, debt deduction, 2.5% calculation, BDT/USD presets with editable metal rates (users must enter current local BAJUS/market prices). |
| **Qibla Compass & Tasbih Counter** | Implemented & Verified | Spherical bearing math + device orientation sensor + `localStorage` | Graceful manual fallback on desktop browsers without magnetometer hardware. |
| **Deen AI Assistant** | Implemented & Verified | Server-side Gemini API + local verified RAG (`POST /api/chat`) | Requires `GEMINI_API_KEY` on server. Includes citation cards, prompt-injection blocking, rate limiting, voice input (Web Speech), TTS listen, and inaccuracy reporting (`POST /api/reports`). |
| **Admin & Content Verification Console** | Implemented & Verified | Server-authenticated `/admin` (`scrypt` + HMAC Bearer) | Uses `ADMIN_PASSCODE` env var or one-time first-run claim. Reports and telemetry are held in server memory unless a persistent database is attached. |
| **Cloud Account Sync / Multi-Device Login** | Not Provisioned (Guest Local-First) | `localStorage` + IndexedDB + JSON Export | No cloud database (Firebase/Cloud SQL) was requested or provisioned. Users work immediately in private Guest Mode and can export a JSON backup from Profile. |
| **Native Android APK Build** | Not Built in Container | PWA Installable (`manifest.webmanifest`) | App is a full installable PWA (`Add to Home Screen`); generating a signed `.apk` requires an external Android SDK / Capacitor or Bubblewrap TWA build pipeline. |
