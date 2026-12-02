# Deen360 — Security Report

**Audit Date:** December 2026  
**Target:** Deen360 v2.0.0 (`server.ts` + React SPA)

---

## 1. HTTP Security Headers

Configured globally in `server.ts` before static and API routes:

- **`Content-Security-Policy`**: Restricts scripts, styles, fonts, images, media, and network origins (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, explicit allowlists for Google Fonts, `api.alquran.cloud`, and `everyayah.com`). Deliberately omits `frame-ancestors 'none'` and `X-Frame-Options: DENY` so embedded preview environments continue functioning cleanly.
- **`Strict-Transport-Security`**: `max-age=31536000; includeSubDomains` enabled in production and behind HTTPS proxies (`x-forwarded-proto: https`).
- **`X-Content-Type-Options`**: `nosniff`.
- **`Referrer-Policy`**: `strict-origin-when-cross-origin`.
- **`Permissions-Policy`**: `camera=(), microphone=(self), geolocation=(self), payment=(), usb=()` — explicitly permits only same-origin geolocation (prayer/Qibla) and microphone (voice search), disabling unneeded hardware surfaces.
- **`X-Powered-By`**: Disabled via `app.disable('x-powered-by')`.
- **`Cache-Control`**: `no-store` applied to all dynamic `/api/*` routes (overridden only to `public, max-age=86400` for immutable public Quran text/audio proxy responses).

---

## 2. API Security, Rate Limiting & AI Safety

- **Zero Exposed Secrets**: `GEMINI_API_KEY` and `ADMIN_PASSCODE` are read strictly on the server via `process.env` and never bundled into client assets or returned in API responses.
- **Per-IP Sliding-Window Rate Limiting** (`server.ts`):
  - `POST /api/chat`: 20 requests / 60s per IP (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After` on `429`).
  - `GET /api/quran/surah/:number`: 60 requests / 60s per IP.
  - `POST /api/reports`: 15 requests / 10m per IP.
  - `POST /api/admin/login` & `/api/admin/setup`: 8 attempts / 15m per IP to mitigate brute-force guessing.
- **Prompt-Injection & Payload Guard**:
  - JSON body capped at `512kb` with clean JSON error middleware (no stack traces leaked).
  - User chat queries are stripped of control characters, capped at 1,800 chars, and screened against prompt-override/system-extraction patterns (`HTTP 400` rejection).
  - System instruction enforces non-fatwa educational grounding, source citations, and scholarly referral.
- **Strict Parameter Validation**:
  - Quran Surah and audio proxy endpoints validate integer bounds (`1..114`, `1..286`) and allowlisted reciter keys (`alafasy`, `husary`, `abdulbasit`), preventing SSRF or path traversal.

---

## 3. Admin Authentication Hardening (`/admin`)

- **Password Storage**: Passcodes are hashed with Node `crypto.scryptSync` + 16-byte random salt and verified with `crypto.timingSafeEqual`.
- **Session Tokens**: Short-lived HMAC-SHA256 signed tokens with server-side expiration and revocation (`POST /api/admin/logout`).
- **Client Token Handling**: Admin Bearer tokens are kept strictly in React component memory (`useState`) and are **never** written to `localStorage` or `sessionStorage`.
- **Private Route Indexing**: `/admin`, `/settings`, and `/profile` dynamically set `<meta name="robots" content="noindex, nofollow" />`, and `/admin` is disallowed in `/public/robots.txt`.

---

## 4. Dependency Vulnerability Audit

Executed `bun audit` against `package.json` / `bun.lock`:

- **Runtime Dependencies:** **0 critical, 0 high, 0 moderate vulnerabilities.**
- **Build-Time DevDependencies:** 3 moderate advisories solely inside transitive build tooling (`vite-plugin-pwa > workbox-build > glob@11.1.0 / minimatch`). These packages execute only during local/CI static asset bundling and are never shipped to the browser or Express production server.

---

## 5. Known Production Recommendations

1. Set a strong `ADMIN_PASSCODE` (16+ characters) and `GEMINI_API_KEY` in your hosting platform's environment variables before deploying.
2. When scaling beyond a single Node instance, replace the in-memory rate-limit map and report queue in `server.ts` with Redis and a persistent database (e.g., PostgreSQL or Firestore).
