# ArchivIT (`archivit-cvsu`)

Centralized Capstone Repository, Duplicate-Prevention Engine, and Access-Controlled Manuscript Archiving Portal for **Cavite State University — CEIT** (DCIT 26 • BSIT 3-4).

---

## Key Capabilities

- **Institutional Domain & Verification Gate:** Restricts accounts to `@cvsu.edu.ph` emails with 6-digit OTP verification and `HttpOnly` JWT cookies (`Student`, `Faculty`, `Coordinator` roles).
- **Proposal Duplicate Checker:** Scores draft titles and abstracts against existing studies using TF-IDF Cosine Similarity (`natural`) and title Dice similarity (`string-similarity`).
- **3-Tier Manuscript Governance:** Supports `PUBLIC_ARCHIVE`, `REQUEST_ACCESS` (with RA 10173 non-plagiarism attestation & author/coordinator fallback approval), and `ABSTRACT_ONLY` studies.
- **Private GitHub PDF Vault:** Stores uploaded PDFs (up to `15 MB`) in a private GitHub repository via `@octokit/rest`, streaming full PDFs only to authorized viewers and truncating restricted studies to front-matter pages (`?preview=true`) via `pdf-lib`.
- **Faculty & Coordinator Portal:** Provides pending submission verification, academic-year-filtered fallback access approvals, and Coordinator-only user role management.

---

## Project Structure

- `server/` — Node.js + Express (`CommonJS`), Mongoose ODM, Jest + Supertest
- `client/` — React 19 + Vite, React Router, Axios, `pdfjs-dist`, `oxlint`
- `docs/` — Mermaid architecture/ERD diagrams, REST API contracts (`docs/api-contracts/endpoints-spec.md`), and UI design direction (`docs/design/ui-design-direction.md`)
- `vault/` — Obsidian knowledge vault (`vault/00 - Home (MOC).md`)

---

## Local Setup & Commands

1. **Install dependencies:**
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
2. **Configure environment (`server/.env`):**
   Copy `server/.env.example` to `server/.env` and set `MONGO_URI`, `JWT_SECRET`, `GITHUB_PAT`, `GITHUB_VAULT_OWNER`, and `GITHUB_VAULT_REPO`. (If `SMTP_USER`/`SMTP_PASS` are omitted in development, OTP codes are printed to the server console.)
3. **Seed staff accounts & sample capstones (with sample PDFs):**
   ```bash
   npm run seed:coordinators
   npm run seed:capstones
   ```
4. **Run development servers:**
   ```bash
   npm run dev:server   # Express API on http://localhost:5000
   npm run dev:client   # Vite SPA on http://localhost:5173
   ```
5. **Run tests, lint, and production build:**
   ```bash
   npm --prefix server test
   npm --prefix client run lint
   npm --prefix client run build
   ```

---

## Offline Presentation Mode (No Internet Required)

When presenting without internet access, ArchivIT can run entirely against a local MongoDB instance (`mongodb://127.0.0.1:27017/archivit_cvsu`), a local disk manuscript vault (`server/storage/vault/`), and local OTP display/console logging:

1. **Sync cloud data & PDFs into local MongoDB (while online before the presentation):**
   ```bash
   npm run offline:sync
   npm run seed:coordinators:offline
   ```
   *(Or seed fresh local sample data anytime offline with `npm run seed:coordinators:offline` and `npm run seed:capstones:offline`.)*
2. **Start the backend in Offline Mode:**
   ```bash
   npm run dev:server:offline   # or set OFFLINE_MODE=true in server/.env
   npm run dev:client
   ```
