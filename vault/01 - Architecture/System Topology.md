# System Topology

Tags: #architecture #topology
Parent: [[00 - Home (MOC)]]

## 4-Tier Architecture

```mermaid
flowchart LR
    SPA["Client Tier: React + Vite\nclient/src/"] -->|HTTPS + HttpOnly Cookie\n/api/v1/*| API["Application Tier: Express (CommonJS)\nserver/src/"]
    API -->|Mongoose ODM| DB[("Data Tier: MongoDB Atlas\nusers | capstones | accessrequests")]
    API -->|"@octokit/rest + PAT\n(<= 15MB PDF)"| Vault[("Storage Vault: Private GitHub Repo\narchivit-manuscript-vault")]
    API -->|Nodemailer SMTP| Mail["@cvsu.edu.ph OTP Mail"]
```

## Key Integration Boundaries
- **Client -> Server:** `axiosInstance.js` sends `withCredentials: true` to `VITE_API_URL` (`http://localhost:5000/api/v1`). See [[API Services & Hooks]].
- **Server -> MongoDB:** `db.config.js` connects via `MONGO_URI` and manages schemas documented in [[Users Schema]], [[Capstones Schema]], and [[AccessRequests Schema]].
- **Server -> GitHub Vault:** `octokit.config.js` + [[GitHub Vault Gatekeeper]] store and stream PDFs exclusively server-side.
- **Related:** [[Security & Privacy Invariants]], [[Routes & Middleware Pipeline]]
