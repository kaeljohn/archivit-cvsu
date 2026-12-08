<div align="center">

# ArchivIT (`archivit-cvsu`)

**Centralized Capstone Repository, Duplicate-Prevention Engine, and Access-Controlled Manuscript Archiving Portal**  
*Cavite State University — College of Engineering and Information Technology (CEIT)*

[![Server CI](https://github.com/kaeljohn/archivit-cvsu/actions/workflows/ci-server.yml/badge.svg)](https://github.com/kaeljohn/archivit-cvsu/actions/workflows/ci-server.yml)
[![Client CI](https://github.com/kaeljohn/archivit-cvsu/actions/workflows/ci-client.yml/badge.svg)](https://github.com/kaeljohn/archivit-cvsu/actions/workflows/ci-client.yml)

[Problem & Scope](#problem-statement--objectives) · [Features](#core-features) · [Architecture](#system-architecture) · [API Overview](#rest-api-overview) · [Setup](#getting-started) · [Testing](#testing--verification)

</div>

---

## Problem Statement & Objectives

### The Institutional Need
Within the College of Engineering and Information Technology (CEIT) at Cavite State University (`DIT`, `DCS`, `DCE`), completed and ongoing undergraduate capstones have historically been scattered across personal drives, physical bindings, and informal links. This creates three recurring challenges:

1. **Duplicate Proposals:** Students lack a centralized, searchable reference of past studies when drafting titles and abstracts, leading to overlapping proposals and wasted adviser review cycles.
2. **Uncontrolled Manuscript Sharing:** Full thesis PDFs are often shared via unrestricted links without author consent tracking, front-matter previews, or institutional access logs.
3. **Lack of Verification & Continuity:** Graduating student authors become unreachable, leaving future researchers unable to request legitimate reference access to restricted manuscripts.

### Objectives & Scope
- **Centralize** verified CEIT capstone metadata, tags, and manuscripts into one searchable repository with weighted full-text indexing.
- **Prevent duplication early** using an automated hybrid NLP similarity engine before students submit formal proposals.
- **Enforce 3-tier manuscript governance** (`PUBLIC_ARCHIVE`, `REQUEST_ACCESS`, `ABSTRACT_ONLY`) with server-side PDF slicing and RA 10173 (Philippine Data Privacy Act) consent and audit logging.
- **Support dual deployment modes:** Cloud-hosted infrastructure (MongoDB Atlas, private GitHub PDF vault, SMTP email) and an **Offline Presentation Mode** for restricted campus LANs or zero-internet environments.

---

## Target Users & Role Matrix

Access is restricted to verified `@cvsu.edu.ph` institutional accounts via 6-digit OTP verification and `HttpOnly` JWT cookie sessions.

| Role | Account Creation | Capabilities & Permissions |
| :--- | :--- | :--- |
| **Student** | Public registration (`@cvsu.edu.ph`) + OTP | Search & filter verified archive, run duplicate checks, view research trends, submit/edit/delete own capstones, bookmark RRL reading lists, export citations (`APA`, `IEEE`, `BibTeX`), request access to restricted manuscripts, and approve/reject incoming requests on own studies. |
| **Faculty** | Assigned by Coordinator or seed script | All Student capabilities, plus reviewing pending submissions (`Verified` / `Rejected` with remarks), viewing restricted manuscripts, acting as fallback approver for access requests on graduated authors' studies, and inspecting access audit logs. |
| **Coordinator** | Assigned by seed script or Coordinator | All Faculty capabilities, plus managing user roles (`Student` / `Faculty` / `Coordinator` with self-demotion protection), manually verifying accounts, and running batch submission verifications. |

---

## Core Features

### 1. Hybrid Proposal Duplicate Checker
Evaluates draft titles and abstracts against all non-rejected repository studies using a weighted 3-signal scoring pipeline:
- **50% Lexical TF-IDF Cosine Similarity** (`natural` WordTokenizer, stopword removal, and Porter Stemming)
- **25% Domain Concept & Subword N-gram Similarity** (10 CEIT domain concept clusters paired with 4-character n-grams to catch paraphrased technical terms)
- **25% Title Sørensen–Dice Similarity** (`string-similarity`)
- Includes live debounced title-overlap hints (`GET /api/v1/capstones/title-check`) while typing and one-click draft carry-over to the submission form.

### 2. Three-Tier Manuscript Governance & PDF Streaming
Storage paths and upstream repository URLs are masked (`select: false`) and never exposed to the browser. All manuscripts stream through `GET /api/v1/capstones/:id/manuscript`:
- **`PUBLIC_ARCHIVE`:** Full PDF streaming for any verified CvSU user.
- **`REQUEST_ACCESS`:** Visitors receive a server-sliced front-matter preview (`?preview=true`, sliced by `pdf-lib` to `previewPageLimit` pages) and must submit a stated purpose (15–500 chars) plus a non-plagiarism attestation to unlock full chapters.
- **`ABSTRACT_ONLY`:** Public front-matter preview only; full manuscript streaming is restricted to the submitting author, Faculty, and Coordinators.
- Every preview and full stream logs user identity, role, action type, and timestamp to `accessAuditLogs`.

### 3. Academic Discovery, Citations & Responsive UI
- **Archive Explorer (`/`):** Faceted filter rail (keyword search with `/` shortcut, department, project status, academic year, clickable `#tags`, sorting, pagination) with skeleton loaders, active filter chips, and empty/error states.
- **Research Trends (`/analytics`):** Department coverage, academic year distribution, and saturated vs. under-explored topic insights.
- **Dossier & Inline PDF Reader (`/capstones/:id`):** Client-side `pdfjs-dist` canvas renderer with zoom (`Fit`, `125%`, `150%`), keyboard paging, print stylesheet (`@media print`), and one-click `APA`, `IEEE`, and `BibTeX` citation copying.
- **Mobile-Ready Layout:** Collapsible navigation drawer, mobile filter toggle, and responsive single-column stacking down to `390px` viewports.

---

## System Architecture

```mermaid
flowchart LR
    Client["React 19 + Vite SPA<br/>(Axios withCredentials, PDF.js)"]
    API["Express 5 REST API<br/>(/api/v1, JWT HttpOnly, RBAC, Multer)"]
    NLP["Similarity Engine<br/>(natural TF-IDF + Dice + Concepts)"]
    PDF["pdf-lib Slicer<br/>(Front-Matter Preview)"]

    subgraph Storage["Dual-Mode Persistence"]
        OnlineDB["Cloud: MongoDB Atlas"]
        OnlineVault["Cloud: Private GitHub Vault (@octokit/rest)"]
        OfflineDB["Offline: Local MongoDB (127.0.0.1:27017)"]
        OfflineVault["Offline: Local Disk Vault (server/storage/vault)"]
    end

    Client <-->|"JSON & PDF Stream"| API
    API --> NLP
    API --> PDF
    API <--> OnlineDB
    API <--> OnlineVault
    API <--> OfflineDB
    API <--> OfflineVault
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`client/`)** | React 19, Vite 8, React Router 7, Axios (`withCredentials: true`), `pdfjs-dist`, `lucide-react`, custom CSS design tokens, Oxlint |
| **Backend (`server/`)** | Node.js (CommonJS), Express 5, Mongoose 9, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `express-validator`, `multer`, `pdf-lib` |
| **NLP & Integrations** | `natural`, `string-similarity`, `@octokit/rest` (private PDF vault), `nodemailer` (SMTP OTP & access notifications) |
| **Database & Testing** | MongoDB / MongoDB Atlas, Jest 30, Supertest 7 |

---

## Repository Structure

```text
archivit-cvsu/
├── .github/
│   ├── workflows/              # CI pipelines (ci-client.yml, ci-server.yml)
│   └── PULL_REQUEST_TEMPLATE.md
├── client/                     # React + Vite Single Page Application
│   └── src/
│       ├── api/                # Axios instance & resource clients
│       ├── components/         # Reusable UI, modals, PDF canvas reader, badges
│       ├── context/            # AuthContext & ToastContext providers
│       ├── hooks/              # useAuth, useDebounce, useToast
│       ├── pages/              # Route views (Explorer, Checker, Dossier, Portals, 404)
│       ├── routes/             # AppRoutes, ProtectedRoute, RoleRoute
│       ├── styles/             # Design tokens, component styles, responsive rules
│       └── utils/              # Validators, citation formatters, PDF text extraction
├── docs/                       # System documentation
│   ├── api-contracts/          # REST endpoint specifications
│   ├── design/                 # UI design direction & typography/color rules
│   ├── diagrams/               # Mermaid ERD & workflow topology diagrams
│   └── reports/                # Project weekly progress reports
├── server/                     # Node.js + Express REST API
│   ├── src/
│   │   ├── config/             # Env, CORS, MongoDB, Mailer, Octokit loaders
│   │   ├── constants/          # Roles, departments, visibility & status enums
│   │   ├── controllers/        # Auth, Capstone, Similarity, AccessRequest, Coordinator
│   │   ├── middlewares/        # JWT auth, RBAC, Multer 15 MB PDF guard, rate limiter
│   │   ├── models/             # User, Capstone (weighted text index), AccessRequest
│   │   ├── routes/             # /api/v1 route definitions & express-validator rules
│   │   ├── seeds/              # Staff/capstone seeders & cloud-to-offline sync
│   │   ├── services/           # Vault storage, email, JWT tokens, similarity scoring
│   │   └── utils/              # ApiError, ApiResponse, asyncHandler, textNormalizer
│   └── tests/                  # Jest + Supertest automated test suites
└── package.json                # Root workspace scripts
```

---

## REST API Overview

All endpoints are mounted under `/api/v1`. Full payload schemas are documented in [`docs/api-contracts/endpoints-spec.md`](docs/api-contracts/endpoints-spec.md).

| Group | Key Endpoints | Auth / Role Guard |
| :--- | :--- | :--- |
| **Health** | `GET /health` | Public (reports service status, mode, DB connection) |
| **Auth** | `POST /auth/register`, `POST /auth/verify-email`, `POST /auth/resend-otp`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Public for register/login/OTP; JWT cookie for `/logout`, `/me` |
| **Capstones** | `GET /capstones`, `GET /capstones/:id`, `POST /capstones`, `PUT /capstones/:id`, `DELETE /capstones/:id`, `GET /capstones/:id/manuscript` | Verified `@cvsu.edu.ph` user; Author or Coordinator for edit/delete |
| **Discovery & RRL** | `POST /capstones/check-similarity`, `GET /capstones/title-check`, `GET /capstones/analytics`, `GET /capstones/saved`, `POST /capstones/:id/bookmark` | Verified `@cvsu.edu.ph` user |
| **Access Requests** | `POST /access-requests`, `GET /access-requests/my-incoming`, `GET /access-requests/my-sent`, `PATCH /access-requests/:requestId` | Verified user; Author or Faculty/Coordinator fallback to resolve |
| **Coordinator** | `GET /coordinator/pending-capstones`, `PATCH /coordinator/capstones/:id/verify`, `PATCH /coordinator/capstones/batch-verify`, `GET /coordinator/fallback-requests`, `GET /coordinator/audit-logs`, `GET /coordinator/users`, `PATCH /coordinator/users/:userId/verify`, `PATCH /coordinator/users/:userId/role` | `Faculty` or `Coordinator` (`/users*` routes are `Coordinator`-only) |

---

## Getting Started

### 1. Prerequisites
- **Node.js** `v20+` (CI runs Node `22`) and `npm`
- **MongoDB** (MongoDB Atlas URI for online mode, or local MongoDB on `127.0.0.1:27017` for offline mode)

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure Environment Variables
Copy the example environment files and populate your values:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Key variables in `server/.env`:
- `PORT` (`5000`), `CLIENT_URL` (`http://localhost:5173`)
- `OFFLINE_MODE` (`false` for cloud, `true` for local MongoDB + local disk PDF vault)
- `MONGO_URI` / `MONGO_URI_LOCAL`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `GITHUB_PAT`, `GITHUB_VAULT_OWNER`, `GITHUB_VAULT_REPO`, `GITHUB_VAULT_BRANCH`, `MAX_PDF_SIZE_MB` (`15`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` *(if omitted in development, OTP codes print to the server console)*

### 4. Seed Initial Data & Run Development Servers
```bash
# Seed Coordinator & Faculty staff accounts and sample capstones with PDFs
npm run seed:coordinators
npm run seed:capstones

# Start backend API (http://localhost:5000) and frontend SPA (http://localhost:5173)
npm run dev:server
npm run dev:client
```

### 5. Offline Presentation Mode (Zero-Internet Setup)
To run entirely against local MongoDB (`mongodb://127.0.0.1:27017/archivit_cvsu`) and local disk PDF storage (`server/storage/vault/`):
```bash
# Optional: mirror cloud MongoDB & GitHub PDFs locally while online
npm run offline:sync

# Or seed fresh local sample records offline
npm run seed:coordinators:offline
npm run seed:capstones:offline

# Boot API in offline mode + Vite client
npm run dev:server:offline
npm run dev:client
```

---

## Testing & Verification

### Automated Test Suites, Linting & Build
```bash
# Backend unit & Supertest integration suites (auth, RBAC, similarity, offline mode, CRUD & error handling)
npm --prefix server test

# Frontend static lint (Oxlint) and production bundle check (Vite)
npm --prefix client run lint
npm --prefix client run build
```

### Live API Smoke Checks (`curl`)
```bash
# 1. Verify API health & database connection
curl -s http://localhost:5000/api/v1/health

# 2. Verify validation error on non-institutional email (400)
curl -s -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Test","universityId":"2026001","email":"user@gmail.com","password":"Password123","department":"DIT","acceptedTerms":true}'

# 3. Verify auth guard on protected archive endpoint (401)
curl -s http://localhost:5000/api/v1/capstones
```

---

## Project Team

**Course:** DCIT 26 — Cavite State University (CEIT, BSIT 3-4)  
**Developers:** Tipora, Pelia, Palines, Mendoza
