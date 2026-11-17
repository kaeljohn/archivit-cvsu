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

## 2026-11-17 — Institutional Archival Ledger UI Implementation
- Installed `ui-ux-pro-max-cli` and initialized `.agents/skills/` for Antigravity; persisted `design-system/archivit/MASTER.md` with the non-SaaS *Institutional Archival Ledger* tokens.
- Loaded `Source Serif 4`, `Plus Jakarta Sans`, and `IBM Plex Mono` in `client/index.html`.
- Modularized `client/src/index.css` into `client/src/styles/tokens.css`, `components.css`, and `pages.css` (pure semantic CSS tokens, zero extra dependencies, `focus-visible`, `prefers-reduced-motion`).
- Redesigned shell (`Layout.jsx`, `Navbar.jsx` with active route states and responsive mobile drawer) and all 10 views (`ArchiveExplorerPage` faceted filter rail, `ProposalCheckerPage` split-pane workspace, `CapstoneDetailPage` 68ch scholarly dossier & 3-tier governance banner, `SubmitEditCapstonePage` 4-section editorial form + PDF dropzone, `AuthorDashboardPage` & `CoordinatorPortalPage` operational queues, and `LoginPage`/`RegisterPage`/`TermsPrivacyPage`/`NotFoundPage`).
- **UX & PDF Preview Enhancements:**
  - Added reusable accessible `Modal.jsx`, `PrivacyPolicyModal.jsx`, and `FeedbackModal.jsx` across registration, submission, capstone detail access requests, author dashboard, coordinator portal, and footer policy links.
  - Removed redundant `.section-number` pills from `SubmitEditCapstonePage.jsx`, `ProposalCheckerPage.jsx`, and `pages.css`.
  - Added `pdfjs-dist` client-side abstract extraction + live front-page-to-abstract preview (`PdfPagePreview.jsx`, `pdfUtils.js`) and `pdf-lib` server-side page truncation (`previewPageLimit` + `GET /api/v1/capstones/:id/manuscript?preview=true`) so restricted studies expose front pages through the abstract while keeping Chapters 1–5 locked on the server.
  - Added URL-synced filters (`useSearchParams`) in `ArchiveExplorerPage.jsx`, `React.lazy` route splitting + styled guard fallbacks, per-route document titles, and `?academicYear=` filtering on `CoordinatorPortalPage.jsx`.
- **Navbar, Brand & Canvas Depth Refinements:**
  - Remodeled `Navbar.jsx` & `components.css` into a full-width single-row GitHub-style header (`CvSU CEIT / ArchivIT` wordmark with unboxed monochrome SVG folio mark) with tighter outer padding and right-aligned user controls.
  - Removed all `3px` colored accent `border-top` stripes from `.navbar`, `.modal-sheet`, `.dossier-sheet`, `.auth-card`, and `.legal-dossier`.
  - Added layered warm archival paper gradient, top daylight wash, `24px` drafting dot texture, and two-layer sheet elevation (`--shadow-sheet` / `--shadow-sheet-hover`) in `tokens.css` and `pages.css`.
- **Auth Glow-Up, CvSU Seal Placement & Dual-Identifier Login:**
  - Added the official Cavite State University (1906) seal (`client/public/cvsu-seal.png`) as browser favicon, auth split-panel emblem (`AuthShell.jsx`), subtle footer seal (`Layout.jsx`), and dossier institutional crest (`CapstoneDetailPage.jsx`).
  - Redesigned `LoginPage.jsx` & `RegisterPage.jsx` around an asymmetric split-panel (`#164E27` CvSU Forest Green institutional plate + `#FFFFFF` form sheet with `Sign In` / `Create Account` mode tabs and password show/hide toggles), and removed redundant unauthenticated login/register buttons from `Navbar.jsx`.
  - Updated `POST /api/v1/auth/login` (`auth.routes.js`, `auth.controller.js`, `validators.js`, `endpoints-spec.md`, `auth.test.js`) to authenticate via either `@cvsu.edu.ph` email or `universityId`.
- **De-Slop Cleanup & Tag Pill Input:**
  - Replaced navbar brand with CvSU seal + `ArchivIT`, removed redundant unauthenticated navbar links, converted `AuthShell.jsx` to a persistent centered layout route, and added space-separated `TagChipInput.jsx` on `SubmitEditCapstonePage.jsx`.
  - Stripped AI/vibecoded tropes across `client/`: removed `<Sparkles />`, pastel circular icon bubbles, auth feature-pitch bullets, redundant uppercase `.page-eyebrow` kickers, duplicate `.summary-strip` stat cards, badge overload on `CapstoneCard` / `AuthorDashboardPage`, dot-grid/frosted-glass CSS tropes, ad-hoc inline `style={{ ... }}` patches, and leftover Vite template assets (`hero.png`, `react.svg`, `vite.svg`, `favicon.svg`, `icons.svg`).
- **Campus Backdrop Shimmer, `.auth-scope-note` Fix & App-Wide Micro-Animations:**
  - Fixed unreadable `<code>` tag inside `.auth-scope-note` by adding translucent dark-green pill styling in `.auth-brand-panel code`.
  - Added `client/public/cvsu-campus.jpg` as a green-tinted backdrop inside `.auth-brand-panel` with a slow `9.5s` diagonal shimmer sweep (`campusSlowShimmer`).
  - Added cohesive motion tokens (`--ease-out-quart`, `--ease-spring`) and animations across buttons (lift, active scale press-down, primary diagonal sheen, icon micro-shift), cards (staggered entrance & hover lift), tag pills (`pillPopIn`), alerts (`alertSlideIn`), modals (`modalFadeIn`/`modalSheetIn`), and page stacks (`pageFadeIn`), respecting `prefers-reduced-motion`.
