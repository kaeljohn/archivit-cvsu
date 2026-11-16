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
