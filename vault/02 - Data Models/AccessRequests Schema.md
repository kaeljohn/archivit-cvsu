# AccessRequests Schema

Tags: #database #model #governance
Parent: [[00 - Home (MOC)]]
Source: `server/src/models/accessRequest.model.js`

## Purpose
Manages requests from verified CvSU users seeking full-text PDF access to capstones set to `REQUEST_ACCESS`. Supports both author approval and Faculty/Coordinator fallback approval for graduated cohorts.

## Fields & Indexes
- `capstoneId` (`ObjectId` ref [[Capstones Schema]])
- `requester` (`ObjectId` ref [[Users Schema]])
- `purpose` (`String`, 15–500 chars)
- `acceptedNonPlagiarismAgreement` (`Boolean`, must be `true`)
- `reviewedBy` (`ObjectId` ref [[Users Schema]])
- `status`: `Pending` | `Approved` | `Rejected`
- `respondedAt`: `Date`
- Compound index: `{ capstoneId: 1, requester: 1 }`

## Connected Notes
- [[Security & Privacy Invariants]]
- [[Routes & Middleware Pipeline]]
