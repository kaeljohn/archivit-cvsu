# API Services & Hooks

Tags: #frontend #api #hooks
Parent: [[00 - Home (MOC)]]
Sources: `client/src/api/`, `client/src/context/`, `client/src/hooks/`, `client/src/utils/`

## Modules
- `axiosInstance.js` — `baseURL` from `VITE_API_URL`, `withCredentials: true`, `extractApiError()`
- `auth.api.js` — `registerUser`, `verifyEmailOtp`, `loginUser`, `logoutUser`, `fetchCurrentUser`
- `capstone.api.js` — `fetchCapstones`, `fetchCapstoneById`, `createCapstone`, `updateCapstone`, `deleteCapstone`, `checkProposalSimilarity`, `getManuscriptStreamUrl`
- `accessRequest.api.js` — `createAccessRequest`, `fetchIncomingRequests`, `fetchSentRequests`, `resolveAccessRequest`
- `coordinator.api.js` — `fetchPendingCapstones`, `verifyCapstoneSubmission`, `fetchFallbackRequests`, `updateUserRole`
- `authStore.js` + `AuthContext.jsx` + `useAuth.js` — Global auth session state
- `useDebounce.js` — Debounces search queries on `ArchiveExplorerPage`
- `validators.js` — `isValidCvsuEmail`, `validatePdfFile` (`<= 15 MB`, `application/pdf`), `isValidAcademicYear`

## Connected Notes
- [[Routes & Auth Guards]]
- [[System Topology]]
