# GitHub Vault Gatekeeper

Tags: #backend #octokit #storage
Parent: [[00 - Home (MOC)]]
Sources: `server/src/config/octokit.config.js`, `server/src/services/githubVault.service.js`, `server/src/middlewares/upload.middleware.js`

## Design
- **CommonJS + ESM Bridge:** `octokit.config.js` lazily loads `@octokit/rest` via `await import('@octokit/rest')` inside `getOctokitClient()` so the CommonJS server and Jest tests run cleanly.
- **Upload Flow:** `uploadManuscript` (`multer.memoryStorage()`, `<= 15 MB`, `application/pdf` + `.pdf`) -> `uploadManuscriptToVault()` pushes Base64 content to `manuscripts/{academicYear}/{capstoneId}-{filename}` -> stores `githubFilePath`, `githubFileSha`, `fileName` (`select: false`).
- **Authorized Streaming Flow:** `GET /api/v1/capstones/:id/manuscript` evaluates `canAccessManuscript(capstone, req.user)` (author, `Faculty`/`Coordinator`, `PUBLIC_ARCHIVE`, or `approvedViewers` under `REQUEST_ACCESS`), then fetches via `octokit.git.getBlob` / `repos.getContent` and streams `application/pdf`.

## Connected Notes
- [[Security & Privacy Invariants]]
- [[Capstones Schema]]
- [[System Topology]]
