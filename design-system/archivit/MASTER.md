# Design System Master File — ArchivIT

> **LOGIC:** When building a specific page, first check `design-system/archivit/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below and [`docs/design/ui-design-direction.md`](../../docs/design/ui-design-direction.md).

---

**Project:** ArchivIT — Cavite State University (CEIT) Capstone Repository
**Updated:** 2026-11-17
**Category:** University Digital Library / Scholarly Archive & Governance Portal (Non-SaaS)
**Styling Architecture:** Pure semantic CSS tokens + modular CSS (`client/src/styles/`)
**Design Dials:** Variance 4/10 (Balanced Editorial) | Motion 2/10 (Subtle 150–200ms) | Density 5/10 (Balanced Scholarly Rhythm)

---

## Global Rules

### Color Palette (*Institutional Archival Ledger*)

| Role | Hex | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `#F6F5F0` | `--bg-canvas` | Warm archival paper page background |
| Surface | `#FFFFFF` | `--bg-surface` | Primary reading sheets, study records, forms |
| Subtle Surface | `#EEECE4` | `--bg-subtle` | Filter rails, secondary strips, table headers |
| Surface Hover | `#E7E4DA` | `--bg-hover` | Subtle interactive row/control hover |
| Border Hairline | `#DAD7CC` | `--border-hairline` | Crisp `1px` structural dividers & card frames |
| Border Strong | `#BEB9A9` | `--border-strong` | Input borders, active edges |
| Primary Ink | `#161D17` | `--ink-primary` | Body & heading charcoal-forest ink (`>= 14:1` contrast) |
| Secondary Ink | `#354037` | `--ink-secondary` | Subheadings, table labels |
| Muted Ink | `#525E54` | `--ink-muted` | Metadata labels, helper copy (`>= 5.9:1` contrast) |
| CvSU Green | `#164E27` | `--cvsu-green` | Primary CTAs, active nav, institutional accent |
| CvSU Green Hover | `#0E381B` | `--cvsu-green-hover` | Hover/active state for primary actions |
| CvSU Green Soft | `#E9F2EC` | `--cvsu-green-soft` | Active nav tint, tag chip tint |
| CvSU Brass | `#A67C1E` | `--cvsu-brass` | Decorative hairline rules, seal accents |
| CvSU Brass Ink | `#78560D` | `--cvsu-brass-ink` | Accessible brass text on light backgrounds |
| Verified / Public | `#166534` / `#DCFCE7` | `--status-verified-*` | `Verified`, `Approved`, `Completed`, `PUBLIC_ARCHIVE` |
| Pending / Request | `#854D0E` / `#FEF3C7` | `--status-pending-*` | `Pending`, `REQUEST_ACCESS`, moderate similarity (`35–59%`) |
| Ongoing / Info | `#1E40AF` / `#DBEAFE` | `--status-info-*` | `Ongoing`, `Proposed` |
| Restricted / Danger | `#991B1B` / `#FEE2E2` | `--status-danger-*` | `Rejected`, destructive actions, high overlap (`>= 60%`) |

### Typography

- **Display & Thesis Titles:** `'Source Serif 4', Georgia, 'Times New Roman', serif` (`--font-serif`)
- **UI Controls, Forms & Body:** `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` (`--font-sans`)
- **Identifiers & Tabular Metrics:** `'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace` (`--font-mono`, `font-variant-numeric: tabular-nums`)

### Spacing & Z-Index Scale

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--space-1` | `0.25rem` (`4px`) | Tight badge/icon gaps |
| `--space-2` | `0.5rem` (`8px`) | Inline element spacing |
| `--space-3` | `0.75rem` (`12px`) | Compact control padding |
| `--space-4` | `1rem` (`16px`) | Standard stack gap |
| `--space-5` | `1.25rem` (`20px`) | Card inner padding |
| `--space-6` | `1.5rem` (`24px`) | Section padding |
| `--space-8` | `2rem` (`32px`) | Major section separation |
| `--z-sticky` | `20` | Sticky masthead & desktop filter rail |
| `--z-drawer` | `40` | Mobile navigation / filter drawer |
| `--z-modal` | `50` | Confirmation dialogs |

---

## Non-Negotiable Anti-Patterns (Anti-"AI Slop" & Anti-SaaS)

- No purple/indigo-to-cyan gradients, neon dark-mode glows, floating 3D blobs, or decorative mesh backgrounds.
- No SaaS marketing hero banners, fake testimonial/stat counters, or decorative dummy charts.
- No emojis as structural icons — use `lucide-react` vector icons with `aria-hidden="true"` beside text or explicit `aria-label` on icon-only controls.
- No heavy stacked `box-shadow` soup or colored `border-top` / `border-left` accent stripes — use uniform `1px` hairline borders (`--border-hairline`), layered warm archival paper depth (`--bg-canvas` with faint `24px` drafting dot texture), and subtle physical sheet elevation (`--shadow-sheet`).
- Keep the top masthead full-width (`CvSU CEIT / ArchivIT` wordmark + unboxed SVG folio crest, no SaaS rounded-square icon badges) with single-row desktop spacing.
- Always preserve `>= 4.5:1` text contrast, visible `:focus-visible` outlines, and `prefers-reduced-motion` support.
