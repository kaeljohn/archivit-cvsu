# Routes & Middleware Pipeline

Tags: #backend #express #api
Parent: [[00 - Home (MOC)]]
Source: `server/src/app.js`, `server/src/routes/index.routes.js`

## Global Middleware Stack (`app.js`)
1. `helmet()`
2. `corsMiddleware` (`cors.config.js` — `credentials: true` for `CLIENT_URL`)
3. `express.json({ limit: '1mb' })` & `express.urlencoded`
4. `cookieParser()`
5. `/api/v1` master router (`index.routes.js`)
6. Express 5 catch-all 404 middleware -> `ApiError(404)`
7. Centralized `errorHandler` (`error.middleware.js`)

## Route Groups (`/api/v1/*`)
- `/health` — Public health check
- `/auth/*` (`auth.routes.js`) — `authRateLimiter` + `express-validator` -> `auth.controller.js`
- `/capstones/*` (`capstone.routes.js`) — `verifyToken`, `requireVerifiedEmail`, `uploadManuscript`, `similarityRateLimiter` -> [[Similarity Engine (TF-IDF)]] & [[GitHub Vault Gatekeeper]]
- `/access-requests/*` (`accessRequest.routes.js`) — `verifyToken`, `requireVerifiedEmail` -> [[AccessRequests Schema]]
- `/coordinator/*` (`coordinator.routes.js`) — `authorizeRoles('Faculty', 'Coordinator')`

## Connected Notes
- [[Security & Privacy Invariants]]
- [[API Services & Hooks]]
