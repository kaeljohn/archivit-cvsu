# Routes & Auth Guards

Tags: #frontend #routing #react
Parent: [[00 - Home (MOC)]]
Sources: `client/src/routes/AppRoutes.jsx`, `ProtectedRoute.jsx`, `RoleRoute.jsx`

## Route Map
- **Public:** `/login` (`LoginPage`), `/register` (`RegisterPage`), `/terms` (`TermsPrivacyPage`)
- **Protected (`ProtectedRoute` — requires `isAuthenticated && isVerified`):**
  - `/` -> `ArchiveExplorerPage`
  - `/checker` -> `ProposalCheckerPage`
  - `/capstones/:id` -> `CapstoneDetailPage`
  - `/submit` & `/edit/:id` -> `SubmitEditCapstonePage`
  - `/my-projects` -> `AuthorDashboardPage`
- **Role-Guarded (`RoleRoute` — `Faculty` or `Coordinator`):**
  - `/coordinator-dash` -> `CoordinatorPortalPage`
- **Fallback:** `*` -> `NotFoundPage`

## Reusable Components (`client/src/components/`)
- `Layout.jsx`, `Navbar.jsx`, `CapstoneCard.jsx`, `SimilarityMatchCard.jsx`, `AccessRequestForm.jsx`, `StatusBadge.jsx`

## Connected Notes
- [[API Services & Hooks]]
- [[Routes & Middleware Pipeline]]
