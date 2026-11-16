# ArchivIT — Knowledge Topology (MOC)

> **Project:** ArchivIT: Centralized Capstone Repository, Duplicate-Prevention, and Access-Controlled Archiving Portal for Cavite State University (CEIT)
> **Course:** DCIT 26 • **Section:** BSIT 3-4 • **Instructor:** Railey Andrei O. Acosta

---

## 1. Architecture & Security
- [[System Topology]] — 4-tier communication flow (React SPA -> Express API -> MongoDB Atlas + Private GitHub Vault)
- [[Security & Privacy Invariants]] — `@cvsu.edu.ph` gate, `HttpOnly` JWT cookies, RBAC, 15 MB PDF limit, RA 10173 attestations

## 2. Data Models (Mongoose)
- [[Users Schema]] — `server/src/models/user.model.js`
- [[Capstones Schema]] — `server/src/models/capstone.model.js`
- [[AccessRequests Schema]] — `server/src/models/accessRequest.model.js`

## 3. Backend API (`server/`)
- [[Routes & Middleware Pipeline]] — `/api/v1/*`, Helmet, CORS, Rate Limiter, Auth/RBAC, Multer, Error Handler
- [[Similarity Engine (TF-IDF)]] — `similarity.service.js` + `textNormalizer.js` (`natural` + `string-similarity`)
- [[GitHub Vault Gatekeeper]] — `githubVault.service.js` + `octokit.config.js` (`@octokit/rest` lazy ESM import)

## 4. Frontend SPA (`client/`)
- [[Routes & Auth Guards]] — `AppRoutes.jsx`, `ProtectedRoute.jsx`, `RoleRoute.jsx`, 10 core pages
- [[API Services & Hooks]] — `axiosInstance.js`, `AuthContext.jsx`, `useAuth`, `useDebounce`, `validators.js`
- [[UI Design Direction]] — Institutional Archival Ledger aesthetic & anti-"AI slop" guardrails (`docs/design/ui-design-direction.md`)

## 5. Operations & Delivery
- [[Milestones & Ownership]] — Team matrix (Tipora, Palines, Pelia, Mendoza) & Week 1–5 roadmap
- [[Session Log]] — Chronological engineering log across sessions
