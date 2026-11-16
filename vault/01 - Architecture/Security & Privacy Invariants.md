# Security & Privacy Invariants

Tags: #architecture #security #ra10173
Parent: [[00 - Home (MOC)]]

## Mandatory Rules (Never Relax)

1. **Institutional Domain Lock:**
   - Regex `/^[a-zA-Z0-9._%+-]+@cvsu\.edu\.ph$/` enforced in [[Users Schema]], `auth.routes.js`, and `client/src/utils/validators.js`.
   - `isVerified` defaults to `false`; users cannot log in or pass `requireVerifiedEmail` until OTP verification succeeds.
2. **Role Escalation Prevention:**
   - Roles are `Student`, `Faculty`, `Coordinator` (`roles.constants.js`).
   - `POST /api/v1/auth/register` hardcodes `role: ROLES.STUDENT`. Elevated accounts are created only via `seedCoordinators.js` or `PATCH /api/v1/coordinator/users/:userId/role`.
3. **Cookie-Only JWT Transport:**
   - `token.service.js` issues `HttpOnly`, `SameSite=Strict`, `Secure` (production) cookies named `token`.
   - Never persist JWTs in `localStorage` or expose them in response bodies.
4. **Confidential Field Masking (`select: false`):**
   - `User`: `passwordHash`, `verificationTokenHash`, `verificationTokenExpires`.
   - `Capstone`: `manuscriptStorage.githubFilePath`, `manuscriptStorage.githubFileSha`, `manuscriptStorage.fileName`, `githubRepoUrl`.
5. **15 MB PDF Vault Limit:**
   - `upload.middleware.js` enforces `multer.memoryStorage()`, `application/pdf` + `.pdf`, and `MAX_PDF_SIZE_MB=15`.
   - Client pre-validates via `validatePdfFile()` in `validators.js`.
6. **RA 10173 & IP Attestations:**
   - Registration requires `acceptedTermsAt`.
   - [[Capstones Schema]] requires `coAuthorsAndAdviserConsented === true` and `privacyPolicyAccepted === true`.
   - [[AccessRequests Schema]] requires `acceptedNonPlagiarismAgreement === true`.

## Connected Notes
- [[System Topology]]
- [[Routes & Middleware Pipeline]]
- [[GitHub Vault Gatekeeper]]
