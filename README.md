# Naturheilpraxis Marion Lindenmayer – Static Website & Client-Side Questionnaire Portal

Static, zero-dependency **HTML5 / CSS3 / Vanilla JavaScript** migration and modernization of [`praxis-lindenmayer.de`](https://www.praxis-lindenmayer.de/), replacing a fragile WordPress/Elementor setup with fast, maintenance-free, DSGVO-friendly static web pages.

---

## Project Goals & Technical Highlights

* **Zero Runtime Dependencies:** Pure HTML5, modern CSS3, and Vanilla JS — no database, no PHP runtime, no CMS plugin updates, and no build step required.
* **Privacy & DSGVO by Design:**
  * **Self-hosted typography:** `Montserrat Alternates` and `Quicksand` (`.woff2`) served directly from `site/assets/fonts/` — zero requests to external font CDNs.
  * **Client-side PDF questionnaires (`site/fragebogen/`):** Five interactive patient intake forms (*Anamnesebogen*, *Eltern*, *Jugendliche*, *Augenfunktion*, *Hörwahrnehmung*) built with a dependency-free binary PDF writer (`pdfBytes` in `bogen.js`), keeping sensitive health data strictly inside the visitor's browser without server storage or cookies.
* **Modern Accessible Web Patterns:**
  * Scroll-snap `<dialog>` mobile navigation drawer with `IntersectionObserver` state tracking, `@supports (animation-timeline: scroll())` backdrop fade, and progressive JS fallbacks.
  * Native `<details>` disclosure accordions with `::details-content` transitions and `prefers-reduced-motion` support.
  * Clean semantic landmarks, keyboard-navigable dropdowns/tabs, and high-contrast lilac/rose palette (`#938BC2`, `#CE9CB5`, `#4A4450`).

---

## Repository Structure

```text
.
├── site/                     # Deployable webroot (Phase 1: 1:1 static HTML copy + Fragebögen)
│   ├── index.html            # Homepage
│   ├── kraftschmiede/        # Kraftschmiede & learning support
│   ├── neurodivergenz/       # Neurodivergent support
│   ├── naturheilpraxis/      # Naturopathy & complementary therapies
│   ├── diagnostik/           # Diagnostics & anamnesis
│   ├── ueber-mich/           # Vita & qualifications
│   ├── fragebogen/           # Existing client-side PDF questionnaire portal
│   ├── assets/               # Shared CSS, JS, local WOFF2 fonts & optimized images
│   ├── impressum/, datenschutzerklaerung/, cookie-richtlinie-eu/
│   ├── .htaccess, robots.txt, sitemap.xml
├── design-proposals/         # Phase 2: 4 interactive redesign concepts for review
│   ├── index.html            # Side-by-side comparison overview
│   ├── vorschlag-1-ruhe-minimal/       # Editorial minimalism & calm whitespace
│   ├── vorschlag-2-praxis-wegweiser/   # Interactive topic guide & low-cognitive-load UX
│   ├── vorschlag-3-moderne-harmonie/   # Card-based Bento design matching fragebogen/
│   └── vorschlag-4-liquid-glass/       # Flat minimalism (V1) + floating Gaussian-blur header & seamless frageboegen.html subpage
├── scripts/
│   └── pdf-erzeugen.mjs      # Regenerates blank printable PDFs in site/fragebogen/pdf/
└── _private/                 # Gitignored local backups, raw exports & helper scripts
```

---

## Local Preview

Run any static HTTP server from the repository root:

```bash
python -m http.server 8080
```

Then open in your browser:
* **Phase 1 (1:1 HTML Copy):** `http://localhost:8080/site/`
* **Questionnaire Portal:** `http://localhost:8080/site/fragebogen/`
* **Phase 2 Design Proposals Comparison:** `http://localhost:8080/design-proposals/`

### Regenerating Blank Printable PDFs

If questions in `site/fragebogen/*.html` are updated, regenerate the static PDF templates under `site/fragebogen/pdf/` with Node.js:

```bash
node scripts/pdf-erzeugen.mjs
```

---

## Deployment (IONOS Webspace)

1. Upload the contents of `site/` into the IONOS target directory (or upload into a new folder and switch the domain target in the IONOS Control Center).
2. `site/.htaccess` handles HTTPS/`www` canonicalization, 301 redirects for legacy `/fragebogen-fuer-eltern*` URLs, security headers, and static asset caching.

---

## Note Before Publishing to GitHub

1. Keep the repository **private** on GitHub while legal/content reviews are still in progress, and verify that `_private/` remains untracked before publishing.
2. Git author metadata for this repository is configured to `silasloeffler <silas-loeffler@web.de>`. You can switch to your GitHub noreply address anytime via:

```bash
git config user.email "your-github-id+silasloeffler@users.noreply.github.com"
```
