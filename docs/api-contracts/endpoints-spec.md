# ArchivIT REST API Contracts (`/api/v1`)

## Standard Response Envelopes

### Success (`ApiResponse`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation successful",
  "data": {}
}
```

### Error (`ApiError`)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Must be a valid @cvsu.edu.ph email" }]
}
```

---

## 1. Health Check
- `GET /api/v1/health` (Public)
  - `200 OK`: `{ status: "ok", service: "archivit-server", mode: "online" | "offline", database: "connected" | "disconnected", timestamp }`

---

## 2. Authentication (`/api/v1/auth`)

| Method | Endpoint | Guard | Request Body | Response `data` |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | `{ fullName, universityId, email, password, department, acceptedTerms }` | `{ user: { _id, fullName, email, universityId, department, role, isVerified } }` |
| `POST` | `/auth/verify-email` | Public | `{ email, otp }` | `{ verified: true }` |
| `POST` | `/auth/resend-otp` | Public | `{ email }` | `{ sent: true }` |
| `POST` | `/auth/login` | Public | `{ identifier, password }` (`identifier`: `@cvsu.edu.ph` email or `universityId`; legacy `{ email, password }` also accepted) | `{ user }` + sets `HttpOnly` `token` cookie |
| `POST` | `/auth/logout` | Authenticated | — | `{}` + clears `token` cookie |
| `GET` | `/auth/me` | Authenticated | — | `{ user }` |

---

## 3. Capstones & Similarity (`/api/v1/capstones`)

| Method | Endpoint | Guard | Payload / Query | Response `data` |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/capstones/check-similarity` | Verified User | `{ draftTitle, draftAbstract }` | `{ highestScore, matches: [{ capstoneId, title, academicYear, department, projectStatus, similarityPercentage, titleSimilarity, abstractSimilarity, semanticSimilarity, matchedKeywords, matchedConcepts }] }` |
| `GET` | `/capstones/action-counts` | Verified User | — | `{ incomingRequests, pendingCapstones, fallbackRequests }` |
| `GET` | `/capstones/title-check` | Verified User | `?title=&excludeId=` | `{ matches: [{ _id, title, department, academicYear, verificationStatus, overlapScore }] }` |
| `GET` | `/capstones/saved` | Verified User | — | `{ items: [...] }` |
| `POST` | `/capstones/:id/bookmark` | Verified User | — | `{ saved, savedCapstones }` |
| `GET` | `/capstones/analytics` | Verified User | — | `{ totals, byDepartment, byAcademicYear, byStatus, topTags, recentVerified }` |
| `GET` | `/capstones` | Verified User | `?keyword=&department=&academicYear=&projectStatus=&verificationStatus=&tags=&sort=newest&page=1&limit=12` | `{ items: [...], pagination: { total, page, limit, totalPages } }` |
| `GET` | `/capstones/:id` | Verified User | — | `{ capstone, access: { canViewManuscript, hasManuscript, hasPendingRequest } }` |
| `POST` | `/capstones` | Verified User | `multipart/form-data`: metadata fields (including optional `previewPageLimit` `1..15`) + optional `manuscript` (PDF `<= 15MB`) | `{ capstone }` (`201 Created`) |
| `PUT` | `/capstones/:id` | Author / Coordinator | `multipart/form-data` or JSON fields (including optional `previewPageLimit`) + optional `manuscript` PDF | `{ capstone }` |
| `DELETE` | `/capstones/:id` | Author / Coordinator | — | `{ deletedId }` |
| `GET` | `/capstones/:id/manuscript` | Verified / Authorized Viewer | `?preview=true` (optional; returns front pages `1..previewPageLimit` for verified restricted studies) | Binary `application/pdf` stream (`Content-Disposition: inline`) |

---

## 4. Access Requests (`/api/v1/access-requests`)

| Method | Endpoint | Guard | Request Body | Response `data` |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/access-requests` | Verified User | `{ capstoneId, purpose, acceptedNonPlagiarismAgreement }` | `{ accessRequest }` (`201 Created`) |
| `GET` | `/access-requests/my-incoming` | Verified User (Author) | `?status=Pending` | `{ requests: [...] }` |
| `GET` | `/access-requests/my-sent` | Verified User | — | `{ requests: [...] }` |
| `PATCH` | `/access-requests/:requestId` | Author / Coordinator | `{ decision: "Approved" | "Rejected" }` | `{ accessRequest }` |

---

## 5. Coordinator & Faculty Portal (`/api/v1/coordinator`)

| Method | Endpoint | Guard | Payload / Query | Response `data` |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/coordinator/pending-capstones` | Faculty / Coordinator | `?department=&page=1&limit=20` | `{ items: [...], total }` |
| `PATCH` | `/coordinator/capstones/batch-verify` | Faculty / Coordinator | `{ ids: string[], verificationStatus: "Verified" | "Rejected", remarks?: string }` | `{ modifiedCount }` |
| `PATCH` | `/coordinator/capstones/:id/verify` | Faculty / Coordinator | `{ verificationStatus: "Verified" | "Rejected", remarks?: string }` | `{ capstone }` |
| `GET` | `/coordinator/fallback-requests` | Faculty / Coordinator | `?academicYear=` | `{ requests: [...] }` |
| `GET` | `/coordinator/audit-logs` | Faculty / Coordinator | `?limit=25` | `{ logs: [...] }` |
| `GET` | `/coordinator/users` | Coordinator | `?search=&role=&isVerified=&page=1&limit=20` | `{ items: [...], pagination: { total, page, limit, totalPages } }` |
| `PATCH` | `/coordinator/users/:userId/verify` | Coordinator | — | `{ user }` |
| `PATCH` | `/coordinator/users/:userId/role` | Coordinator | `{ role: "Student" | "Faculty" | "Coordinator" }` | `{ user }` |
