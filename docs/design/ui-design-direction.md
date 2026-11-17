# ArchivIT Frontend UI Design Direction

> **Purpose:** Guide the Week 4 visual design and component polish of `client/` so ArchivIT looks and feels like an authentic **Cavite State University (CEIT) scholarly archive and governance portal** — crisp, purposeful, and strictly free of generic "AI slop" patterns.

---

## 1. Anti-"AI Slop" Guardrails (Do NOT Do These)

Future frontend sessions must avoid generic template clichés:
- **No purple/indigo-to-cyan gradients**, neon dark-mode glow borders, floating 3D blobs, or decorative mesh backgrounds.
- **No gratuitous SaaS marketing fluff** (fake stats banners like `"10,000+ researchers trust us"`, oversized empty hero sections pushing real tools below the fold, or decorative charts backed by static dummy numbers).
- **No emoji-stuffed headings/buttons** — use restrained `lucide-react` icons only where they clarify action or status.
- **No uniform cookie-cutter card grids everywhere** with heavy stacked drop shadows (`box-shadow` soup). Prefer crisp `1px` borders, subtle tonal surface shifts, and clear typographic hierarchy.
- **No pill/badge overload** — cap metadata badges per item cleanly and distinguish department/status/visibility clearly without turning cards into a wall of rainbow chips.

---

## 2. Aesthetic Direction: *"Institutional Archival Ledger"*

ArchivIT should evoke a modern university digital library (inspired by institutional thesis repositories, IEEE/ACM digital archives, and editorial print catalogs), anchored in **CvSU Green & Brass**.

### Color Tokens (Light-First Archival Palette)
| Token Role | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F6F5F0` | Warm archival paper page background |
| `--bg-surface` | `#FFFFFF` | Primary reading sheets, study records, forms |
| `--bg-subtle` | `#EEECE4` | Filter rails, secondary strips, table headers |
| `--border-hairline` | `#DAD7CC` | Crisp `1px` structural dividers & card frames |
| `--ink-primary` | `#161D17` | Deep charcoal-forest body & heading ink |
| `--ink-muted` | `#525E54` | Author lines, metadata labels, helper copy |
| `--cvsu-green` | `#164E27` | Primary CTAs, active navigation, institutional accent |
| `--cvsu-green-hover` | `#0E381B` | Hover/active state for primary actions |
| `--cvsu-brass` | `#A67C1E` | Subtle hairline rules, academic seal highlights |
| `--status-verified` | `#166534` / `#DCFCE7` | `Verified`, `Approved`, `PUBLIC_ARCHIVE` |
| `--status-pending` | `#854D0E` / `#FEF3C7` | `Pending`, `REQUEST_ACCESS`, moderate similarity |
| `--status-restricted` | `#991B1B` / `#FEE2E2` | `Rejected`, high duplicate match (`>= 60%`) |

### Typography & Scale
- **Display & Capstone Titles:** Editorial serif (e.g., `Newsreader` or `Source Serif 4`) so thesis titles read with academic weight and immediately separate study content from UI chrome.
- **UI Controls, Forms & Body:** Clean humanist sans (`Plus Jakarta Sans` or `Inter`) for legibility at dense table/filter sizes.
- **Identifiers & Metrics:** Monospace (`IBM Plex Mono` / `JetBrains Mono`) with `font-variant-numeric: tabular-nums` for `YYYY-YYYY` academic years, university IDs, `#tags`, and similarity percentages.

---

## 3. Page-by-Page Layout Blueprints

1. **Archive Explorer (`/`):**
   - Library catalog layout: compact faceted filter rail (left sidebar on desktop, collapsible drawer/bar on mobile) paired with clean, scannable study entries (Title in serif -> Authors / Adviser / Dept / AY -> 2–3 line abstract excerpt -> restrained `#tags` and visibility indicator).
2. **Proposal Duplicate Checker (`/checker`):**
   - Split-pane workspace on desktop (`Draft Title & Abstract` editor on the left; `Similarity Analysis` results column on the right).
   - Ranked matches display an explainable breakdown (`Overall %`, `Title Dice %`, `Abstract TF-IDF Cosine %`) with clear color thresholds (`< 35%` low, `35–59%` review recommended, `>= 60%` high overlap warning).
3. **Capstone Detail & Manuscript Viewer (`/capstones/:id`):**
   - Scholarly paper dossier layout with comfortable reading width (`68ch` max for abstract), structured bibliographic metadata grid, and an explicit **3-Tier Governance Banner** (`PUBLIC_ARCHIVE`, `REQUEST_ACCESS` + inline request form, or `ABSTRACT_ONLY`).
4. **Submit / Edit Capstone (`/submit`, `/edit/:id`):**
   - Numbered multi-section form (*1. Bibliographic Metadata*, *2. Visibility & Repository*, *3. Manuscript PDF (`<= 15 MB` dropzone)*, *4. RA 10173 & Co-Author Attestations*) with clear client-side validation feedback.
5. **Author Dashboard (`/my-projects`) & Coordinator Portal (`/coordinator-dash`):**
   - High-clarity operational queues using clean tabular/row layouts with single-click status filters and unmistakable **Verify / Reject / Approve** actions (with confirmation feedback and zero decorative clutter).
6. **Auth Views (`/login`, `/register`):**
   - Centered institutional card with `@cvsu.edu.ph` domain indicator, clear two-step OTP verification state + Resend OTP countdown/action, and accessible link to `/terms`.

---

## 4. Implementation Checklist (Completed 2026-11-17)

- [x] Load `Source Serif 4` / `Plus Jakarta Sans` / `IBM Plex Mono` (or local fallback stack) in `client/index.html` and define CSS custom properties in `client/src/styles/tokens.css` (imported by `client/src/index.css`).
- [x] Decided on pure semantic CSS tokens + modular CSS (`tokens.css`, `components.css`, `pages.css`) in `client/src/` (keeping bundle lean with zero extra dependencies).
- [x] Build responsive navigation (mobile menu drawer, active route indicator, role badge).
- [x] Add accessible focus-visible outlines, keyboard-navigable filter controls, skeleton/empty states, and inline feedback across every route.
- [x] Verify `npm --prefix client run lint` and `npm --prefix client run build` after visual refactor.
