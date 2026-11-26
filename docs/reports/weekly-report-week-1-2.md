Republic of the Philippines
**CAVITE STATE UNIVERSITY**
Don Severino delas Alas Campus
Indang, Cavite

**COLLEGE OF ENGINEERING AND INFORMATION TECHNOLOGY**

**PROJECT WEEKLY REPORT**

| Field | Details |
| :--- | :--- |
| **Team:** | Tipora, Pelia, Palines, Mendoza |
| **Task:** | Project Scaffolding, Core Frontend Views & Routing, and Backend API Integration (ArchivIT) |
| **Week:** | 1-2 |
| **Date/s:** | 11/14/2026 - 11/16/2026 |

---

| TASK | TASK DESCRIPTION | STATUS |
| :--- | :--- | :--- |
| **Monorepo & Architecture Documentation** | Setup of the project directory structure (`client/`, `server/`, `docs/`, `.github/`), CI workflows, Mermaid workflow/ERD diagrams, and REST API endpoint contracts. | Completed as of 11/16/2026 |
| **Database Schema & Atlas Integration** | Implementation of Mongoose schemas (`Users`, `Capstones`, `AccessRequests`), weighted text indexes, seed scripts, and connection to MongoDB Atlas. | Completed as of 11/16/2026 |
| **Institutional Auth & RBAC Middleware** | Implementation of `@cvsu.edu.ph` email validation, 6-digit OTP verification, `HttpOnly` JWT cookie sessions, and `Student`/`Faculty`/`Coordinator` role guards. | Completed as of 11/16/2026 |
| **Proposal Duplicate Checker Engine** | Development of the automated similarity service using TF-IDF Cosine Similarity and title string-distance scoring against archived CvSU capstones. | Completed as of 11/16/2026 |
| **Private GitHub Manuscript Vault** | Integration of `@octokit/rest` with a strict 15 MB PDF upload limit and server-side streaming enforced by 3-tier visibility rules (`ABSTRACT_ONLY`, `REQUEST_ACCESS`, `PUBLIC_ARCHIVE`). | Completed as of 11/16/2026 |
| **React Components, Views & Routing** | Development of the Vite + React SPA, Axios API layer, `AuthContext`, protected/role routes, and all 10 core application pages including Coordinator verification and access request workflows. | Completed as of 11/16/2026 |
| **Automated & Functional Testing** | Execution of backend Jest unit/route tests (18/18 passing), frontend linter/build checks, and end-to-end manual verification of auth, upload, verification, and manuscript streaming. | Completed as of 11/16/2026 |

---

During Weeks 1 and 2, the development team established the full monorepo foundation and core functional modules of **ArchivIT: A Centralized Capstone Repository, Duplicate-Prevention, and Access-Controlled Archiving Portal for Cavite State University**. The team began by organizing the repository topology, GitHub Actions CI workflows, system workflow and ERD Mermaid diagrams, and REST API specifications to guide parallel frontend and backend development.

On the backend, the team configured the Node.js and Express application and connected it to MongoDB Atlas using Mongoose schemas for `Users`, `Capstones`, and `AccessRequests`. Institutional security controls were implemented, including `@cvsu.edu.ph` email domain validation, OTP-based email verification with terminal fallback for local development, `HttpOnly` JWT cookie authentication, RA 10173 legal attestations, and Role-Based Access Control (`Student`, `Faculty`, and `Coordinator`). Furthermore, the team built the automated proposal duplicate checker powered by TF-IDF Cosine Similarity and integrated `@octokit/rest` to securely upload, manage, and stream PDF manuscripts up to 15 MB from a private GitHub repository based on each capstone's three-tier visibility setting.

On the frontend, the team initialized the React and Vite single-page application with Axios credentialed requests, global authentication context, protected and role-restricted routing, and reusable UI components covering all core views: Archive Explorer, Proposal Duplicate Checker, Capstone Detail and Manuscript Viewer, Submission/Edit Form, Author Dashboard, Coordinator Verification Portal, and Login/Registration with OTP verification. Finally, the team verified the system through automated backend Jest test suites, frontend linting and production builds, and live end-to-end testing of account registration, OTP verification, coordinator approval, GitHub vault uploads, and manuscript access workflows.
