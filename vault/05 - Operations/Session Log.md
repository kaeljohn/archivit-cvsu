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

## 2026-11-23 — Week 3 & Week 4 Integration, Security Hardening & E2E Polish
- **Backend Security & Coordinator User Management (`server/`):**
  - Fixed `isAuthor()` in `capstone.controller.js` to handle populated `submittedBy` objects and added a verification guard in `getCapstoneById` so non-author students cannot access `Pending` or `Rejected` studies by direct ID.
  - Added `GET /api/v1/coordinator/users` (`Coordinator` only, searchable by name/email/universityId and filterable by role) and blocked coordinator self-demotion in `PATCH /api/v1/coordinator/users/:userId/role`.
  - Updated `seedSampleCapstones.js` to generate 6-page sample PDFs via `pdf-lib` and upload them to the private GitHub Vault for all 3 seeded visibility tiers (`PUBLIC_ARCHIVE`, `REQUEST_ACCESS`, `ABSTRACT_ONLY`).
  - Added `server/tests/workflow.test.js` covering capstone visibility guards, access request authorization/approvals, coordinator user RBAC/self-demotion, and proposal similarity scoring (`4/4` suites, `28/28` tests passing).
- **Frontend Coordinator UI & Browser E2E Fixes (`client/`):**
  - Added `fetchUsers` in `coordinator.api.js` and the **User Role Management** panel in `CoordinatorPortalPage.jsx` (`Coordinator` only, with search, role filter, and disabled self-role dropdown).
  - Fixed mobile PDF canvas stage sizing (`PdfPagePreview.jsx`, `components.css`) to eliminate horizontal scrollbars at `390x844`, widened `.compact-filter-field` (`245px`) to prevent placeholder clipping, and switched `SubmitEditCapstonePage.jsx` submit trigger to `type="button"` (`onClick={handleSubmit}`) so pressing `Enter` in `TagChipInput` creates tag chips without triggering premature form validation.
- **Verification & Docs:**
  - Seeded live MongoDB Atlas + private GitHub Vault (`seed:coordinators`, `seed:capstones`) and ran full desktop + mobile (`390x844`) browser E2E checks across `/login`, `/`, `/capstones/:id`, `/checker`, `/submit`, `/coordinator-dash`, `/my-projects`, and `/terms`.
  - Synced `docs/api-contracts/endpoints-spec.md`, `README.md`, and [[Milestones & Ownership]] (marking Week 3 and Week 4 `Completed`).
- **Flagship Academic & UX Enhancements:**
  - Upgraded `textNormalizer.js` + `similarity.service.js` to Hybrid Lexical TF-IDF + Semantic Concept-Cluster + Subword N-gram scoring with `matchedKeywords` and `matchedConcepts` explanations.
  - Added PDF-to-Checker abstract extraction + Checker-to-Submit draft carry-over (`ProposalCheckerPage.jsx` -> `SubmitEditCapstonePage.jsx`).
  - Added `CitationModal.jsx` (APA 7th, IEEE, BibTeX one-click copy) and clickable `#tag` filtering on `CapstoneCard.jsx` and `CapstoneDetailPage.jsx`.
  - Added `GET /api/v1/capstones/analytics` and `ArchiveAnalyticsPage.jsx` (`/analytics`, linked as `Trends` in `Navbar.jsx`) for department/year trends and topic-gap discovery.
  - Added Coordinator `verificationRemarks`, RA 10173 `accessAuditLogs` (`GET /api/v1/coordinator/audit-logs`), inline abstract inspection, and CSV Archive Export in `CoordinatorPortalPage.jsx`, plus expanded tests (`4/4` suites, `32/32` passing).
- **Full UX Maximization Suite (12 Enhancements across A/B/C):**
  - **Student & Researcher UX:** Added MongoDB-backed `User.savedCapstones` reading list (`GET /api/v1/capstones/saved`, `POST /api/v1/capstones/:id/bookmark`) with bulk APA/BibTeX export on `AuthorDashboardPage.jsx`, `AuthorChipInput.jsx` on `SubmitEditCapstonePage.jsx`, live debounced title hint (`GET /api/v1/capstones/title-check`), and Copy Link + approval context on `CapstoneDetailPage.jsx`.
  - **Faculty & Coordinator UX:** Added live Navbar pending action count badges (`GET /api/v1/capstones/action-counts`), one-click review remark presets, batch verify (`PATCH /api/v1/coordinator/capstones/batch-verify`), and `isVerified` filtering + manual user verification (`PATCH /api/v1/coordinator/users/:userId/verify`).
  - **All-User UX:** Added Archive Explorer sorting (`?sort=newest|oldest|title_asc|year_desc`), dismissible active filter chips, role-aware orientation strip, `/` search focus shortcut, `Escape` drawer/modal closing, and `PdfPagePreview.jsx` zoom (`Fit / 125% / 150%`) + `ArrowLeft`/`ArrowRight` paging (`37/37` Jest tests + live browser E2E verified).
- **Visual Craft & Brass Accent Polish:**
  - Added `HighlightText.jsx` for warm CvSU brass (`--cvsu-brass-soft`/`--cvsu-brass-ink`) keyword highlighting on `CapstoneCard.jsx`.
  - Added aligned card footers with public governance reading cues (`Full Text Open`, `Preview · Request Access`), activated `--cvsu-brass` accents on saved bookmarks and dossier seal framing, and added `@media print` + **Print Dossier** button on `CapstoneDetailPage.jsx`.
  - Added non-blocking `ToastContext.jsx` / `useToast.js` micro-toasts across bookmarking, link/citation copying, bibliography export, and CSV export, plus tightened `1280px` single-row navbar spacing and `keyup` `/` search focusing.

## 2026-11-26 — Offline Presentation Mode & Local MongoDB Integration
- **Local MongoDB & Offline Config (`server/src/config/env.config.js`, `db.config.js`):**
  - Added `OFFLINE_MODE` (via `OFFLINE_MODE=true` or `--offline` CLI flag), `MONGO_URI_LOCAL` (`mongodb://127.0.0.1:27017/archivit_cvsu`), and `LOCAL_VAULT_DIR` (`server/storage/vault/`).
  - Updated `validateRuntimeEnv()` and `connectDB()` to switch cleanly to local MongoDB in offline mode without requiring cloud `MONGO_URI`.
- **Local Manuscript Vault & Offline OTP (`githubVault.service.js`, `email.service.js`, `auth.controller.js`, `RegisterPage.jsx`):**
  - Added local disk storage backend in `githubVault.service.js` with path-traversal protection and SHA-1 digests so PDF upload, preview truncation, streaming, editing, and deletion work offline.
  - Updated `email.service.js` to bypass SMTP when `OFFLINE_MODE=true`, and surfaced `offlineOtp` in non-production offline registration/resend responses for live demo convenience.
  - Updated `GET /api/v1/health` to report active `mode` (`offline` / `online`) and `database` connection status.
- **Sync & Seed Tooling (`syncToOffline.js`, `package.json`, `server/tests/offline.test.js`):**
  - Created `npm run offline:sync` to mirror Atlas collections (`users`, `capstones`, `accessrequests`) and GitHub manuscript PDFs into local MongoDB + `server/storage/vault/`, plus `dev:server:offline`, `start:server:offline`, `seed:coordinators:offline`, and `seed:capstones:offline`.
  - Synced existing Atlas records + 3 PDFs into local MongoDB, seeded staff accounts offline, and added `server/tests/offline.test.js`.
- **Auth Route Redirect Fix (`AuthShell.jsx`):**
  - Added an authenticated-session guard in `AuthShell.jsx` so verified users with an active `HttpOnly` JWT session are redirected away from `/login` and `/register` (and waited on `loading` before rendering the auth form), eliminating the state where `/login` rendered alongside an authenticated navbar.
