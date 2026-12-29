# DBC Cinema Wrapped 2026

**Presented by Deep Breathe Cinema**

An interactive, viral consumer web experience where moviegoers trace the 2026 releases they watched across Tamil and world cinema, unlock cinema milestones, discover their personalized Cinema Personality, relive their year through a 10-slide animated story report, and export `1080×1920` PNG cards ready for Instagram Stories and WhatsApp.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Zustand (LocalStorage persistence), React Router v7, TanStack React Query, Lucide React, `html-to-image` + Canvas 2D fallback, `canvas-confetti`, IndexedDB catalogue caching.
- **Backend:** Node.js, Express.js, TypeScript, TMDB REST API v3, Zod validation, in-memory TTL API caching, `express-rate-limit`, Helmet, CORS.
- **Database:** SQLite (`node:sqlite` built-in `DatabaseSync`) for local development, with seamless PostgreSQL (`pg`) support via `DATABASE_URL` for production deployments.
- **Testing:** Vitest, Supertest, React Testing Library, Playwright.

---

## Project Structure

```text
dbc-cinema-wrapped/
  client/
    e2e/                  # Playwright end-to-end tests (mobile + desktop)
    public/               # Favicon and social OG preview asset
    src/
      components/         # MoviePoster, BrandMark, AboutModal, AchievementToast, ErrorBoundary
      features/
        landing/          # Screen 1 — Immersive poster collage landing page
        onboarding/       # Screen 2 — Personalization & Screen 4 — Mode selection
        languages/        # Screen 3 — Multi-language selector with native scripts
        movie-selection/  # Screen 5 — Poster grid, batch navigation, global search
        swipe/            # Screen 5b — Tinder-style swipe card stack (Left=Watched, Right=Not Watched)
        favourites/       # Screen 6 — Favourite film, Top 3 & Favourite Tamil picker
        wrapped/          # Screen 7 — 10-slide animated storytelling report
        share/            # Screen 8 — 1080x1920 Story Studio & 5 export templates
      hooks/              # TanStack React Query hooks
      services/           # Typed REST API client with IndexedDB offline fallback
      store/              # Zustand persisted state & multi-step Undo stack
      styles/             # Tailwind CSS v4 tokens, typography, grain & halftone textures
      types/              # Shared TypeScript interfaces
      utils/              # Report calculation, personality engine, achievements, story export
  server/
    src/
      config/             # Zod env loader, language metadata, genre map, catalogueOverrides.json
      controllers/        # REST endpoints + secure TMDB poster proxy
      database/           # SQLite & PostgreSQL adapters + labelled dev fixture generator
      middleware/         # Helmet, CORS, rate limiter, admin secret guard, error handler
      routes/             # /api routes
      scripts/            # syncMovies.ts CLI (npm run sync:movies)
      services/           # TMDB client (rate-limited + retries), sync engine, catalogue queries
      utils/              # In-memory TTL cache
  .env.example
  package.json
  README.md
```

---

## Setup & Environment Variables

1. Copy `.env.example` to `.env` at the project root:
   ```bash
   cp .env.example .env
   ```
2. Configure environment variables in `.env`:
   - `TMDB_API_KEY`: Your TMDB v3 API key (kept strictly server-side; never exposed to the frontend).
   - `ADMIN_SYNC_SECRET`: Secret header value (`x-admin-secret`) for `POST /api/admin/sync`.
   - `PORT`: Backend API port (default `4000`).
   - `SQLITE_DB_PATH`: Local SQLite file path (default `./data/cinema-wrapped.db`).
   - `DATABASE_URL`: Optional PostgreSQL connection string for production.
   - `CATALOGUE_TARGET_YEAR`: Target release year (default `2026`).
   - `SYNC_LIMIT_ML`, `SYNC_LIMIT_TE`, `SYNC_LIMIT_HI`, `SYNC_LIMIT_EN`, `SYNC_LIMIT_KN`, `SYNC_LIMIT_KO`, `SYNC_LIMIT_JA`, `SYNC_LIMIT_FR`, `SYNC_LIMIT_ES`, `SYNC_LIMIT_OTHER`: Configurable per-language caps (Tamil `ta` fetches all available pages).
   - `CLIENT_ORIGIN`: Allowed CORS origin(s) in production.
   - `VITE_APP_URL`, `VITE_DBC_INSTAGRAM_URL`, `VITE_DBC_YOUTUBE_URL`, `VITE_DBC_X_URL`: Public app URL and optional Deep Breathe Cinema social links.

3. Install dependencies:
   ```bash
   npm install
   ```

---

## Movie Synchronization

### Live TMDB Sync
Once `TMDB_API_KEY` is set in `.env`:
```bash
npm run sync:movies
```
Supports incremental updates (`npm run sync:movies --workspace=server -- --incremental`) and manual inclusion, exclusion, popularity overrides, and review flags via `server/src/config/catalogueOverrides.json`.

### Development Fixture Mode
When `TMDB_API_KEY` is not configured, you can seed a clearly-labelled 525-movie development fixture catalogue:
```bash
npm run sync:fixture
```
When running in fixture mode, the API sets `isFixtureData: true` and the UI clearly displays a **Dev Fixture Mode** badge so fixture entries are never presented as live TMDB data.

---

## Local Development, Testing & Production Build

- **Run full stack (API + Vite client):**
  ```bash
  npm run dev
  ```
  Client runs on `http://localhost:5173` (proxying `/api` to `http://localhost:4000`).
- **Typecheck & Lint:**
  ```bash
  npm run typecheck
  npm run lint
  ```
- **Run Unit & Integration Tests:**
  ```bash
  npm test
  ```
- **Run Playwright E2E Tests:**
  ```bash
  npm run test:e2e --workspace=client
  ```
- **Production Build & Start:**
  ```bash
  npm run build
  npm start
  ```

---

## Deployment Instructions

1. **Backend (Render / Railway / Fly.io / VPS):**
   - Set `NODE_ENV=production`, `TMDB_API_KEY`, `ADMIN_SYNC_SECRET`, `DATABASE_URL` (PostgreSQL), and `CLIENT_ORIGIN` (your frontend URL).
   - Run `npm run build` and `npm run sync:movies` (or trigger `POST /api/admin/sync` with `x-admin-secret`).
   - Start with `npm start`.
2. **Frontend (Vercel):**
   - Root directory: `client` (or build command `npm run build --workspace=client`, output `client/dist`).
   - Configure `/api/*` rewrite or proxy to your backend origin and set `VITE_APP_URL` to your production domain.

---

## TMDB Attribution

> This product uses the TMDB API but is not endorsed or certified by TMDB.

All movie metadata and poster artwork fetched via TMDB are cached on the backend and attributed in the application footer and About dialog.

---

## Known Limitations

- In development without a `TMDB_API_KEY`, the server runs in labelled **Development Fixture Mode** with stylized typographic poster placeholders instead of live TMDB photography.
- Watching dates are not collected; Slide 7 reports the **release month** of watched films rather than the date the user watched them.
- Movies missing TMDB runtime metadata are excluded from runtime summation and the report explicitly labels partial totals as **Known watch time**.
- Instagram does not allow third-party web apps to publish Stories automatically; users download the generated `1080×1920` PNG or use the native Web Share sheet on supported mobile browsers.
