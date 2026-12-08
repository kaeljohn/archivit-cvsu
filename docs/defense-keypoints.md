# ArchivIT (`archivit-cvsu`) — Defense Keypoints & Technical Reference

**System:** ArchivIT — Centralized Capstone Repository, Duplicate-Prevention Engine, and Access-Controlled Manuscript Archiving Portal  
**Target Institution:** Cavite State University — College of Engineering and Information Technology (CvSU CEIT: `DIT`, `DCS`, `DCE`)

---

## 1. Elevator Pitch (30-Second Opening)

**ArchivIT** is a centralized web portal built for CvSU CEIT to solve three recurring capstone problems:
1. **Proposal Duplication:** Prevents overlapping capstone proposals through an automated **hybrid NLP similarity engine** (TF-IDF Cosine + Domain Concept/Character N-gram + Title Dice scoring).
2. **Insecure / Scattered File Archiving:** Replaces ad-hoc cloud links with an **access-controlled manuscript vault** featuring 3-tier visibility (`PUBLIC_ARCHIVE`, `REQUEST_ACCESS`, `ABSTRACT_ONLY`), server-side PDF streaming, and page-limited front-matter previews.
3. **Institutional Accountability:** Enforces `@cvsu.edu.ph` domain verification, Role-Based Access Control (`Student`, `Faculty`, `Coordinator`), access audit logs, and RA 10173 Data Privacy attestations.

> **Key Architectural Highlight (Online → Offline Transition):**  
> ArchivIT was **originally engineered as an online cloud-native application** (MongoDB Atlas + Private GitHub Repository PDF Vault + SMTP Email). To guarantee zero-internet reliability for local campus deployment and live defense demonstrations, the system was **transitioned to support a full Offline Mode** (`OFFLINE_MODE=true` / `--offline`) backed by local MongoDB, local disk vault storage, offline OTP delivery, and a cloud-to-local sync script—without changing any API contracts or frontend workflows.

---

## 2. What Things Are Used to Work Within the App (Tech Stack)

### A. Frontend (Single Page Application — `client/`)
| Technology / Package | Role in ArchivIT |
| :--- | :--- |
| **React 19** (`react`, `react-dom` `^19.3.1`) | Component-based UI with Context API (`AuthContext`, `ToastContext`) and custom hooks (`useAuth`, `useDebounce`, `useToast`). |
| **Vite** (`^8.3.6`) + `@vitejs/plugin-react` | Fast ES-module bundler and dev server (`http://localhost:5173`) with code-split lazy routes (`React.lazy` + `Suspense`). |
| **React Router** (`react-router-dom` `^7.18.5`) | Client-side navigation guarded by `ProtectedRoute` (verified session check) and `RoleRoute` (`Faculty` / `Coordinator` gate). |
| **Axios** (`^1.21.1`) | HTTP client configured with `withCredentials: true` so `HttpOnly` JWT cookies are sent automatically on every API request. |
| **PDF.js** (`pdfjs-dist` `^6.5.438`) | Renders PDF manuscripts onto an HTML `<canvas>` page-by-page (`PdfPagePreview.jsx`) with zoom and arrow-key navigation, avoiding raw file URLs. |
| **Lucide React** (`lucide-react` `^1.73.0`) | Lightweight SVG icon system across navigation, badges, and dashboards. |
| **Custom CSS Design Tokens** (`tokens.css`, `components.css`, `pages.css`) | *Institutional Archival Ledger* design system (CvSU Forest Green, warm archival paper background, serif thesis titles, monospace metrics). |
| **Oxlint** (`^1.90.0`) | Fast static linting for frontend code quality. |

### B. Backend (REST API — `server/`, Node.js CommonJS)
| Technology / Package | Role in ArchivIT |
| :--- | :--- |
| **Express 5** (`^5.3.0`) | REST API framework serving `/api/v1` (`auth`, `capstones`, `access-requests`, `coordinator`, `health`). |
| **MongoDB + Mongoose** (`^9.12.1`) | Document database & ODM with strict schema validation, compound indexes, and weighted full-text indexing (`CapstoneTextIndex`: `title` 10, `tags` 5, `abstract` 3). |
| **JWT + Cookie Parser** (`jsonwebtoken` `^9.0.3`, `cookie-parser` `^1.4.7`) | Stateless authentication stored in `HttpOnly`, `SameSite=Strict` cookies (never stored in `localStorage`). |
| **Bcryptjs** (`^3.0.3`) + Node `crypto` | Salted password hashing (`genSalt(10)`) via Mongoose pre-save hook; SHA-256 hashing (`hashOtp`) for 6-digit verification OTPs. |
| **Helmet** (`^8.3.0`) & **CORS** (`^2.8.6`) | HTTP security headers and strict origin/credential whitelisting (`CLIENT_URL`). |
| **Express Rate Limit** (`^8.7.4`) | Protects auth endpoints (30 req / 15 min) and similarity checks (40 req / 5 min) from abuse. |
| **Express Validator** (`^7.3.2`) | Server-side validation for emails, academic years (`YYYY-YYYY`), abstracts (≥ 100 chars), and consent flags. |
| **Multer** (`^2.5.0`) | Handles PDF uploads in memory (`memoryStorage()`) with strict `.pdf` / `application/pdf` filtering and a **15 MB** max size cap. |
| **pdf-lib** (`^1.17.1`) | Server-side PDF manipulation (`slicePdfPreview`) that truncates restricted manuscripts (`?preview=true`) to front-matter pages (default 5, max 15) before streaming. |
| **Natural** (`^8.2.6`) | NLP toolkit (`WordTokenizer`, `PorterStemmer`, English `stopwords`, `TfIdf`) powering the duplicate-prevention engine. |
| **String Similarity** (`^4.0.4`) | Sørensen–Dice coefficient (`compareTwoStrings`) for title similarity matching. |
| **Octokit** (`@octokit/rest` `^22.0.1`) | *Online mode:* Stores and fetches PDF blobs in a private GitHub repository via Git Blobs/Contents API (dynamically imported in CommonJS). |
| **Nodemailer** (`^10.6.0`) | *Online mode:* Sends 6-digit OTPs and access request notifications via SMTP (`smtp.gmail.com`). |
| **Jest** (`^30.5.2`) & **Supertest** (`^7.3.2`) | Automated backend unit & integration testing (`auth`, `capstone`, `offline`, `similarity`, `workflow`). |

---

## 3. Transition from Online Architecture to Offline Usage

### Why We Transitioned
ArchivIT was **initially designed for online cloud deployment** so students and faculty could access the repository anywhere using managed cloud services. However, relying on external internet services creates single points of failure during **on-campus defense demos**, **restricted LAN environments**, or **internet outages**. To address this, we engineered a toggleable **Dual-Mode Storage & Messaging Abstraction** (`OFFLINE_MODE`).

### Online vs. Offline Comparison

| Subsystem | Original Online Architecture | Transitioned Offline Mode (`OFFLINE_MODE=true` / `--offline`) |
| :--- | :--- | :--- |
| **Database** | Cloud **MongoDB Atlas** (`MONGO_URI`) | Local **MongoDB** instance (`MONGO_URI_LOCAL = mongodb://127.0.0.1:27017/archivit_cvsu`) via `db.config.js`. |
| **Manuscript PDF Vault** | **Private GitHub Repository** via `@octokit/rest` (`createOrUpdateFileContents`, `git.getBlob`, `deleteFile`) | **Local Disk Vault** (`server/storage/vault/`, configurable via `LOCAL_VAULT_DIR`) in `githubVault.service.js`, keeping the same `manuscripts/<academicYear>/<id>-<file>.pdf` hierarchy, SHA-1 hash generation, and path-traversal protection (`resolveLocalVaultPath`). |
| **Email & OTP Delivery** | **SMTP Email** (`nodemailer` via Gmail SMTP) | **Local Console + Offline OTP Payload:** `email.service.js` logs OTPs to the server console, and `auth.controller.js` returns `offlineOtp` in non-production offline mode so `RegisterPage.jsx` displays the verification code on-screen to complete the OTP flow without internet. |
| **Runtime Env Validation** | Requires `MONGO_URI` + `JWT_SECRET` | `validateRuntimeEnv()` only requires `JWT_SECRET`, allowing startup with zero cloud credentials. |
| **Cloud-to-Offline Sync** | N/A | `npm run offline:sync` (`syncToOffline.js`) connects to both cloud and local MongoDB, upserts `users`, `capstones`, and `accessrequests`, downloads all PDFs from the private GitHub vault to `server/storage/vault/`, and rebuilds local indexes. |

### How Mode Switching Works Cleanly
- Controllers (`capstone.controller.js`, `auth.controller.js`, `accessRequest.controller.js`) **never contain online/offline `if` branches for storage or email**—all switching is encapsulated inside `db.config.js`, `githubVault.service.js`, and `email.service.js`.
- `GET /api/v1/health` dynamically reports the active mode (`"mode": "offline"` or `"mode": "online"`) and database connection state.
- Offline scripts in `package.json`:
  - `npm run offline:sync` — Mirror cloud database + GitHub PDFs to local machine while online
  - `npm run seed:coordinators:offline` / `npm run seed:capstones:offline` — Populate local MongoDB + sample PDFs offline
  - `npm run dev:server:offline` / `npm run start:server:offline` — Boot Express API in offline mode

---

## 4. Core Features & Algorithms (How the App Works Internally)

### 1. Hybrid Proposal Duplicate-Prevention Engine (`similarity.service.js` & `textNormalizer.js`)
Unlike simple exact-title checks, ArchivIT scores a student's draft title and abstract against all non-rejected studies using a **3-signal weighted hybrid formula**:
- **50% Lexical TF-IDF Cosine Similarity:** Tokenizes text, removes English stopwords, applies **Porter Stemming**, and computes TF-IDF cosine similarity against stored titles, abstracts, and tags.
- **25% Semantic Concept + Subword Similarity:** Projects text onto **10 curated CEIT domain concept clusters** (e.g., *Smart Agriculture & Irrigation*, *IoT & Sensor Telemetry*, *Energy & Power Management*, *RFID & Inventory*, *Computer Vision & ML*, *Academic Repository*, *Cybersecurity*, *Healthcare*, *Disaster Monitoring*) combined with **4-character n-gram cosine similarity** (`0.65 * conceptCosine + 0.35 * ngramCosine`, falling back to n-grams when no concept clusters overlap).
- **25% Title Dice Similarity:** Uses Sørensen–Dice string similarity (`string-similarity`) to catch reordered or slightly rephrased titles.
- **Real-Time Title Hinting:** `GET /api/v1/capstones/title-hint` runs a lightweight live title check as the student types before running the full abstract similarity check.
- **Explainable Output:** Returns `similarityPercentage`, component breakdowns (`titleSimilarity`, `abstractSimilarity`, `semanticSimilarity`), `matchedKeywords`, and `matchedConcepts`.

### 2. Three-Tier Manuscript Visibility & Server-Side Streaming
Every capstone specifies a governance tier:
1. **`PUBLIC_ARCHIVE`:** Verified users can view the abstract and stream the full PDF manuscript.
2. **`REQUEST_ACCESS`:** Users see metadata + a limited front-matter preview (`?preview=true`, sliced by `pdf-lib` to `previewPageLimit` pages). To read the full manuscript, they submit an access request with a purpose (15–500 chars) and accept a non-plagiarism attestation; once approved by the **author** or **Faculty/Coordinator**, their user ID is added to `approvedViewers`.
3. **`ABSTRACT_ONLY`:** Only metadata, abstract, and limited front-matter preview are exposed to general users; full PDF streaming is restricted to the submitting author and `Faculty`/`Coordinator` staff.

**Security Detail:** `manuscriptStorage` (`githubFilePath`, `githubFileSha`, `fileName`) and `githubRepoUrl` are marked `select: false` in Mongoose and never sent to the browser. PDF bytes are streamed exclusively through `GET /api/v1/capstones/:id/manuscript`, which records each view (`FULL_STREAM` or `FRONT_MATTER_PREVIEW`) in `accessAuditLogs` (capped to the latest 50 events).

### 3. Authentication, RBAC & Legal Compliance (RA 10173)
- **Institutional Domain Lock:** Regex `/^[a-zA-Z0-9._%+-]+@cvsu\.edu\.ph$/` enforced on both frontend (`validators.js`) and backend (`user.model.js` + `express-validator`).
- **Two-Step Verification Gate:** Registration creates an unverified account and dispatches a 6-digit OTP (15-minute expiry, stored as SHA-256 hash). `requireVerifiedEmail` middleware blocks unverified users from accessing archive endpoints.
- **Privilege Escalation Prevention:** Public `POST /api/v1/auth/register` **always** assigns `role: 'Student'` regardless of request payload. `Faculty` and `Coordinator` roles are assigned only via seeding or Coordinator-only management routes.
- **RA 10173 (Philippine Data Privacy Act) Attestations:**
  - Account registration records `acceptedTermsAt`.
  - Capstone submission requires `coAuthorsAndAdviserConsented === true` and `privacyPolicyAccepted === true`.
  - Access requests require `acceptedNonPlagiarismAgreement === true`.

### 4. Academic & Administrative Tools
- **Archive Explorer:** Multi-filter search across department (`DIT`, `DCS`, `DCE`), academic year, project status (`Proposed`, `Ongoing`, `Completed`), visibility mode, and sorting.
- **Archive Analytics (`/analytics`):** Visualizes research trends, topic saturation, and topic gaps across departments and academic years.
- **Citation Generator (`citationUtils.js`):** One-click **APA**, **IEEE**, and **BibTeX** citation generation and bibliography export.
- **Author Dashboard (`/my-projects`):** Track submission verification status, manage incoming manuscript access requests, and review saved bookmarks.
- **Coordinator & Faculty Portal (`/coordinator-dash`):** Approve/reject pending capstone submissions with remarks, act as fallback approvers for access requests (important when original student authors have graduated), and manage user roles (Coordinator-only).

---

## 5. Anticipated Defense Panel Questions & Quick Answers

1. **Q: Why did you choose MongoDB instead of a relational (SQL) database?**  
   **A:** Capstone records naturally contain nested arrays and variable metadata (`authors`, normalized `tags`, `approvedViewers`, `accessAuditLogs`, and `legalAttestation`). MongoDB + Mongoose lets us store these cohesively, enforce strict schema validation and unique constraints, and leverage built-in weighted text indexing (`CapstoneTextIndex`) without complex join tables.

2. **Q: Why did you originally use GitHub as a PDF vault, and how does offline mode replace it?**  
   **A:** In the online version, storing up to 15 MB PDFs in a private GitHub repository via `@octokit/rest` kept binary files out of the database while providing free, versioned private storage. For offline usage, `githubVault.service.js` switches via `OFFLINE_MODE` to store and stream those same PDFs from `server/storage/vault/` with SHA-1 hashing and path-traversal protection—plus `npm run offline:sync` mirrors cloud DB records and GitHub PDFs locally beforehand.

3. **Q: How do students verify their `@cvsu.edu.ph` email if there is no internet during offline mode?**  
   **A:** The verification security gate remains intact: the backend still generates a 6-digit hashed OTP with a 15-minute expiration, logs it to the server console, and in non-production `OFFLINE_MODE` passes `offlineOtp` in the registration response so the UI displays the code for immediate verification testing.

4. **Q: How does your duplicate checker detect similar proposals if someone paraphrases words?**  
   **A:** It doesn't rely on exact string matching. It uses a 3-layer hybrid score (`similarity.service.js`): 50% Porter-stemmed TF-IDF cosine similarity, 25% domain concept cluster + 4-character n-gram similarity (catching morphological variants and shared technical domains), and 25% Sørensen–Dice title similarity.

5. **Q: How do you stop unauthorized users from downloading or bypassing `ABSTRACT_ONLY` or `REQUEST_ACCESS` manuscripts?**  
   **A:** Storage paths and GitHub tokens never leave the backend (`select: false`). Every PDF request passes through `streamManuscript`, which checks user verification, role, ownership, visibility tier, and `approvedViewers`. If a user only qualifies for a preview (`?preview=true`), `pdf-lib` physically slices the PDF buffer on the server down to the allowed front-matter pages before sending bytes to `pdfjs-dist` on the client.

6. **Q: What happens to `REQUEST_ACCESS` manuscripts if the student authors already graduated and no longer check their accounts?**  
   **A:** `Faculty` and `Coordinator` accounts serve as **authorized fallback approvers** in `resolveAccessRequest`, allowing department staff to review the requester's stated purpose and grant access in the Coordinator Portal.
