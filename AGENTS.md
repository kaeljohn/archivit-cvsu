# AGENTS.md — ArchivIT (`archivit-cvsu`) Project Guide

This repository implements **ArchivIT**, a centralized capstone repository, duplicate-prevention engine, and access-controlled manuscript archiving portal for **Cavite State University (CvSU CEIT)**.

For a visual, interconnected map of every subsystem, schema, route, and session history, open `vault/` in Obsidian starting at [`vault/00 - Home (MOC).md`](vault/00%20-%20Home%20(MOC).md).

---

## 1. Tech Stack & Module Conventions

- **Monorepo Layout:**
  - `server/` — Node.js + Express (`CommonJS`: `require` / `module.exports`), Mongoose ODM, `@octokit/rest`, `natural`, `string-similarity`, `multer`, `nodemailer`, `express-validator`, Jest + Supertest.
  - `client/` — React 19 + Vite (`ES Modules`), `react-router-dom`, `axios` (`withCredentials: true`), `lucide-react`.
  - `docs/` — Mermaid diagrams (`docs/diagrams/`), REST JSON contracts (`docs/api-contracts/endpoints-spec.md`), and UI design direction (`docs/design/ui-design-direction.md`).
  - `vault/` — Obsidian knowledge vault for architecture topology and session logs.
- **API Base Path:** All backend routes are mounted under `/api/v1` (`auth`, `capstones`, `access-requests`, `coordinator`, plus `GET /api/v1/health`).

---

## 2. Non-Negotiable Domain & Security Invariants

Never relax or bypass these constraints during future edits:

1. **Institutional Domain & Email Verification:**
   - All user emails must match `/^[a-zA-Z0-9._%+-]+@cvsu\.edu\.ph$/` (enforced both in `User` Mongoose schema and `express-validator` / client `validators.js`).
   - Unverified accounts (`isVerified: false`) must NOT access protected resources; `requireVerifiedEmail` guards all authenticated routes beyond `/auth/*`.
2. **Role-Based Access Control (RBAC) & Privilege Escalation Prevention:**
   - Roles are strictly `['Student', 'Faculty', 'Coordinator']` (`server/src/constants/roles.constants.js`).
   - `POST /api/v1/auth/register` **always** creates accounts as `Student` — never accept `role` from the public registration payload. Elevated roles are created via `seedCoordinators.js` or coordinator management endpoints.
3. **Cookie-Based JWT Auth:**
   - Tokens are issued in `HttpOnly`, `SameSite=Strict` (or `Lax` in dev if cross-port), `Secure` (in production) cookies — never store JWTs in `localStorage`.
   - `client/src/api/axiosInstance.js` must always set `withCredentials: true`, and `server/src/config/cors.config.js` must enable `credentials: true` with an explicit `CLIENT_URL` origin.
4. **Confidential Field Masking:**
   - `User.passwordHash`, `User.verificationTokenHash`, `User.verificationTokenExpires` have `select: false`.
   - `Capstone.manuscriptStorage.{githubFilePath, githubFileSha, fileName}` and `Capstone.githubRepoUrl` have `select: false` and must only be resolved/exposed to authorized viewers based on `visibilityMode` (`ABSTRACT_ONLY`, `REQUEST_ACCESS`, `PUBLIC_ARCHIVE`), ownership (`submittedBy`), `approvedViewers`, or `Faculty`/`Coordinator` roles.
5. **15 MB PDF Vault Limit & Server-Side Streaming:**
   - `upload.middleware.js` uses `multer.memoryStorage()` with a strict `15 MB` (`MAX_PDF_SIZE_MB`) limit and MIME/extension validation (`application/pdf`, `.pdf`).
   - Never expose `GITHUB_PAT` or raw GitHub repository URLs to the client; stream PDFs exclusively through `GET /api/v1/capstones/:id/manuscript`.
6. **Legal & RA 10173 Attestations:**
   - Registration requires `acceptedTermsAt`.
   - Capstone submission requires `legalAttestation.coAuthorsAndAdviserConsented === true` and `legalAttestation.privacyPolicyAccepted === true`.
   - Access requests require `acceptedNonPlagiarismAgreement === true`.

---

## 3. Common Commands

| Task | Command |
| :--- | :--- |
| Run backend dev server | `npm run dev:server` |
| Run frontend dev server | `npm run dev:client` |
| Run backend Jest tests | `npm --prefix server test` |
| Build frontend for production | `npm --prefix client run build` |
| Seed coordinators | `npm run seed:coordinators` |
| Seed sample capstones | `npm run seed:capstones` |

---

## 4. CommonJS + `@octokit/rest` Note

`server/` uses **CommonJS** (`"type": "commonjs"`). Because newer versions of `@octokit/rest` ship as ESM-only:
- `server/src/config/octokit.config.js` uses lazy `import('@octokit/rest')` inside an async getter (`getOctokitClient()`), ensuring Jest unit tests run cleanly without ESM transform headaches and production code works seamlessly on Node 22+/26.

---

## 5. Frontend Design & Anti-"AI Slop" Standard

When styling or redesigning `client/`:
- Follow [`docs/design/ui-design-direction.md`](docs/design/ui-design-direction.md) (*Institutional Archival Ledger* palette in CvSU Forest Green `#164E27`, warm archival paper `#F6F5F0`, serif thesis titles, tabular monospace metrics).
- Strictly avoid generic AI templates (purple/cyan gradients, neon dark-mode glass cards, fake hero stat counters, or emoji-heavy chrome).

---

## 6. Updating Topology & Session History

When adding new routes, models, services, or frontend pages:
1. Update the corresponding note in `vault/` and append a brief entry in `vault/05 - Operations/Session Log.md`.
2. Keep `docs/api-contracts/endpoints-spec.md` in sync with any payload or endpoint changes.
3. Run `npm --prefix server test` and `npm --prefix client run build` before concluding work.
