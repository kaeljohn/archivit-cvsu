# Capstones Schema

Tags: #database #model #capstone
Parent: [[00 - Home (MOC)]]
Source: `server/src/models/capstone.model.js`

## Fields & Indexes

| Field | Type | Notes |
| :--- | :--- | :--- |
| `title` | `String` | `required`, `unique`, weighted text index (`10`) |
| `abstract` | `String` | `required`, `minlength: 100`, weighted text index (`3`) |
| `authors` | `[String]` | Non-empty array of author names |
| `submittedBy` | `ObjectId` | Ref -> [[Users Schema]] |
| `adviser` | `String` | `required` |
| `department` | `String` | `DIT`, `DCS`, `DCE` |
| `academicYear` | `String` | Regex `/^\d{4}-\d{4}$/` |
| `projectStatus` | `String` | `Proposed`, `Ongoing`, `Completed` |
| `tags` | `[String]` | Normalized lowercase deduplicated keywords, text index (`5`) |
| `visibilityMode` | `String` | `ABSTRACT_ONLY`, `REQUEST_ACCESS`, `PUBLIC_ARCHIVE` |
| `verificationStatus` | `String` | `Pending` (default), `Verified`, `Rejected` |
| `verifiedBy` | `ObjectId` | Ref -> [[Users Schema]] |
| `manuscriptStorage` | `Object` | `{ githubFilePath, githubFileSha, fileName }` (`select: false`) |
| `githubRepoUrl` | `String` | `select: false`, exposed only to authorized viewers |
| `approvedViewers` | `[ObjectId]` | Ref -> [[Users Schema]] |
| `legalAttestation` | `Object` | `coAuthorsAndAdviserConsented: true`, `privacyPolicyAccepted: true` |

## Connected Notes
- [[Similarity Engine (TF-IDF)]]
- [[GitHub Vault Gatekeeper]]
- [[AccessRequests Schema]]
