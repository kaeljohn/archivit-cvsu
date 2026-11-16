# Users Schema

Tags: #database #model #auth
Parent: [[00 - Home (MOC)]]
Source: `server/src/models/user.model.js`

## Fields & Constraints

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `fullName` | `String` | `required`, `trim` |
| `universityId` | `String` | `required`, `unique`, `trim` |
| `email` | `String` | `required`, `unique`, `lowercase`, matches `@cvsu.edu.ph` |
| `isVerified` | `Boolean` | `default: false` |
| `passwordHash` | `String` | `required`, `select: false` (bcrypt hashed on `pre('save')`) |
| `department` | `String` | `DIT`, `DCS`, `DCE` |
| `role` | `String` | `Student` (default), `Faculty`, `Coordinator` |
| `acceptedTermsAt` | `Date` | `required` (RA 10173 timestamp) |
| `verificationTokenHash` | `String` | `select: false`, SHA-256 OTP hash |
| `verificationTokenExpires` | `Date` | `select: false` |

## Relationships
- Submits many [[Capstones Schema]] (`submittedBy`)
- Verifies many [[Capstones Schema]] (`verifiedBy`)
- Requests / reviews [[AccessRequests Schema]] (`requester`, `reviewedBy`)

## Connected Notes
- [[Security & Privacy Invariants]]
- [[Routes & Middleware Pipeline]]
