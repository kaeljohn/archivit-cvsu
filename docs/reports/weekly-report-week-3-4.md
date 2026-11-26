Republic of the Philippines
**CAVITE STATE UNIVERSITY**
Don Severino delas Alas Campus
Indang, Cavite

**COLLEGE OF ENGINEERING AND INFORMATION TECHNOLOGY**

**PROJECT WEEKLY REPORT**

| Field | Details |
| :--- | :--- |
| **Team:** | Tipora, Pelia, Palines, Mendoza |
| **Task:** | Full-Stack Integration, Governance & Analytics Enhancements, Usability Polish, and Manual QA (ArchivIT) |
| **Week:** | 3-4 |
| **Date/s:** | 11/17/2026 - 11/24/2026 |

---

| TASK | TASK DESCRIPTION | STATUS |
| :--- | :--- | :--- |
| **Institutional UI Redesign & Dual-ID Auth** | Implementation of the *Institutional Archival Ledger* design system (`tokens.css`, `components.css`, `pages.css`) featuring CvSU Forest Green and Brass accents, `Source Serif 4` / `IBM Plex Mono` typography, official CvSU seal placement, dual-identifier login (`@cvsu.edu.ph` email or `universityId`), URL-synced catalog filters, and accessible confirmation/privacy modals. | Completed as of 11/24/2026 |
| **PDF Front-Matter Preview & Vault Seeding** | Integration of `pdfjs-dist` client-side abstract extraction and interactive PDF canvas viewer (with `Fit`/`125%`/`150%` zoom and arrow-key paging), paired with `pdf-lib` server-side front-matter truncation (`?preview=true`) so restricted studies expose only front pages through the abstract while keeping full chapters locked; seeded live sample manuscripts into MongoDB Atlas and the private GitHub Vault. | Completed as of 11/24/2026 |
| **Hybrid Duplicate Checker & Proposal Flow** | Upgrade of the duplicate-prevention engine to combine TF-IDF Cosine Similarity, domain concept-cluster matching, and subword character n-gram scoring with matched keyword and concept explanations; added proposal PDF upload directly on the Duplicate Checker and one-click draft carry-over to the Capstone Submission form. | Completed as of 11/24/2026 |
| **Research Trends, Citations & RRL Reading List** | Development of the `/analytics` Research Trends & Topic Gaps ledger (`GET /api/v1/capstones/analytics`) displaying department, academic year, and saturated vs. under-explored topic distributions; added clickable `#tag` filtering, one-click APA 7th / IEEE / BibTeX citation export, and a personal Saved RRL Reading List with bulk bibliography export. | Completed as of 11/24/2026 |
| **Coordinator Governance, Audit Trail & Role UI** | Implementation of `GET /api/v1/coordinator/users`, verification status filtering, manual account verification, and Coordinator user role management with self-demotion protection; added inline abstract inspection, review remark presets, batch submission verification, CSV archive export, and RA 10173 manuscript access audit logging (`GET /api/v1/coordinator/audit-logs`). | Completed as of 11/24/2026 |
| **Usability, Visual Craft & Print Polish** | Addition of live navbar pending action count badges, archive sorting (`Newest`, `Oldest`, `Title A–Z`, `Academic Year`), dismissible active filter chips, author chip input, live soft duplicate title hints, brass search-term highlighting, non-blocking action toast notifications, keyboard shortcuts (`/` search focus, `Esc` close), and print-ready dossier styling (`@media print`). | Completed as of 11/24/2026 |
| **Manual Functional & Cross-Device QA** | Execution of full team walkthroughs against the live MongoDB Atlas cluster and private GitHub Vault across Student, Faculty, and Coordinator accounts; verified 3-tier manuscript streaming/truncation, Coordinator approval and role-management flows, desktop (`1280px`) and mobile (`390px`) responsive layouts, and print-summary formatting. | Completed as of 11/24/2026 |

---

During Weeks 3 and 4, the development team completed full-stack integration, institutional governance refinements, academic productivity tools, and cross-device quality assurance for **ArchivIT: A Centralized Capstone Repository, Duplicate-Prevention, and Access-Controlled Archiving Portal for Cavite State University (CEIT)**. Building on the Week 1–2 foundation, the team redesigned the user interface around an *Institutional Archival Ledger* aesthetic incorporating Cavite State University branding, serif thesis typography, tabular monospace metrics, accessible dialog modals, and dual-identifier authentication accepting either `@cvsu.edu.ph` email addresses or university ID numbers.

To strengthen manuscript protection and repository usability, the team implemented server-side PDF front-matter slicing (`pdf-lib`) alongside a client-side `pdfjs-dist` manuscript reader supporting page navigation, zoom controls, and automatic abstract extraction during submission and proposal checking. The duplicate-prevention engine was expanded to a hybrid model blending TF-IDF Cosine Similarity, domain concept-cluster overlap, and subword n-gram scoring with transparent keyword and concept explanations, while adding direct draft carry-over from the Duplicate Checker to the Submission form, live title-overlap hints, and author chip management.

The team also introduced key academic and administrative workflows for students, faculty, and coordinators. Students can now explore campus research patterns and topic gaps via the Research Trends ledger, copy formatted APA 7th, IEEE, and BibTeX citations, bookmark studies into a personal Saved RRL Reading List with bulk bibliography export, and filter the catalog by clicking topic tags or sort options. For faculty and coordinators, the Coordinator Portal now supports inline abstract inspection, one-click review remark presets, batch submission verification, user role and email-verification management, CSV catalog export, and an RA 10173 manuscript access audit log.

Finally, the team conducted comprehensive manual functional and cross-device quality assurance against the live MongoDB Atlas database and private GitHub manuscript vault. All user journeys across Student, Faculty, and Coordinator roles—including registration, access requests, fallback approvals, 3-tier PDF preview versus full streaming, desktop and mobile layouts, and print-ready dossier output—were tested end-to-end and confirmed ready for the Week 5 defense and presentation.
