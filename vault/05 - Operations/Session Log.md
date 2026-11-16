# Session Log

Tags: #operations #changelog
Parent: [[00 - Home (MOC)]]

## 2026-11-16 — Week 1 & Week 2 Bootstrap
- Created monorepo structure (`docs/`, `.github/`, `server/`, `client/`, `vault/`, `AGENTS.md`).
- **Backend (`server/`, CommonJS):**
  - Implemented `env.config.js`, `db.config.js`, `octokit.config.js` (lazy ESM import for `@octokit/rest`), `mailer.config.js`, `cors.config.js`.
  - Implemented exact Mongoose schemas: [[Users Schema]], [[Capstones Schema]], [[AccessRequests Schema]].
  - Implemented middlewares (`auth`, `rbac`, `upload` 15MB PDF, `validate`, `rateLimiter`, `error`), services (`token`, `email`, `similarity`, `githubVault`), controllers, `/api/v1/*` routes, seeds, and Jest tests (`similarity.test.js`, `auth.test.js`).
  - Scoped `natural` imports to CommonJS submodules (`tokenizers`, `stemmers`, `util`, `tfidf`) to avoid ESM `afinn-165` loading errors in Jest.
- **Frontend (`client/`, Vite + React 19):**
  - Implemented `axiosInstance.js` (`withCredentials: true`), API clients, `AuthContext.jsx` + `authStore.js`, route guards (`ProtectedRoute`, `RoleRoute`), `AppRoutes.jsx`, reusable components, and all 10 Week 2 core views.
- **Topology & Agent Context:**
  - Created root `AGENTS.md` and this Obsidian vault (`vault/`).
- **Hardening & Test Expansion:**
  - Added pre-upload Mongoose validation & duplicate-title check in `capstone.controller.js` to prevent orphaned GitHub PDFs.
  - Added SMTP failure rollback on registration + `POST /api/v1/auth/resend-otp` (and `Resend OTP` UI button in `RegisterPage.jsx`).
  - Added `?academicYear=` filter support to `getFallbackRequests` in `coordinator.controller.js`.
  - Added `server/tests/capstone.test.js` covering 3-tier visibility access control and route guards.
- **UI Design Planning (Next Session Prep):**
  - Created `docs/design/ui-design-direction.md` and [[UI Design Direction]] defining the *Institutional Archival Ledger* aesthetic (CvSU Green + Warm Paper + Editorial Serif/Mono) and explicit anti-"AI slop" guardrails, referenced in `AGENTS.md`.
