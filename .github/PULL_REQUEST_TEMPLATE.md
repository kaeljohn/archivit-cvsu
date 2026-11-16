## Summary
<!-- Briefly describe what this PR implements or fixes and link the related issue/milestone. -->

## Changes Made
- [ ] Backend (`server/`)
- [ ] Frontend (`client/`)
- [ ] Documentation / Vault (`docs/`, `vault/`)

## ArchivIT Security & Domain Checklist
- [ ] `@cvsu.edu.ph` domain restriction and `isVerified` checks remain intact.
- [ ] Role boundaries (`Student`, `Faculty`, `Coordinator`) are enforced server-side via RBAC middleware (no self-assigned elevated roles).
- [ ] Sensitive fields (`passwordHash`, `manuscriptStorage`, `githubRepoUrl`) remain hidden from unauthorized responses.
- [ ] PDF uploads strictly enforce `application/pdf` and the `15 MB` limit via Multer memory storage.
- [ ] No secrets, `.env` files, MongoDB URIs, or GitHub PATs are committed.

## Verification
- [ ] `npm --prefix server test` passes
- [ ] `npm --prefix client run build` succeeds
