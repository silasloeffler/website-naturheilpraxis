# Naturheilpraxis Marion Lindenmayer

A fast, zero-dependency static website and client-side patient intake portal for **Naturheilpraxis & Kraftschmiede Marion Lindenmayer** (Weißenburg i. Bay., Germany), built purely with **HTML5, CSS3, and Vanilla JavaScript** — no CMS, database, cookies, or third-party tracking.

**Live Website:** [www.praxis-lindenmayer.de](https://www.praxis-lindenmayer.de/) · **Deployment Status:** [GitHub Actions (IONOS SFTP)](https://github.com/silasloeffler/website-naturheilpraxis/actions/workflows/deploy-ionos.yml)

---

![Naturheilpraxis Marion Lindenmayer Website Preview](docs/preview.png)

---

## Architecture & Privacy-by-Design

```mermaid
flowchart LR
    Repo["GitHub Repo (main)"] -->|push / workflow_dispatch| Actions["GitHub Actions\n(.github/workflows/deploy-ionos.yml)"]
    Actions -->|"SFTP Mirror (site/)"| Ionos["IONOS Webspace\n(Apache + .htaccess)"]
    Ionos -->|HTTPS Static Delivery| Browser["Visitor Browser"]

    subgraph Local ["100% Local in Browser (Zero External Requests)"]
        Fonts["Self-Hosted Fonts\n(.woff2)"]
        Map["Interactive OSM SVG Map\n(Pan, Zoom & 3 LOD Tiers)"]
        Forms["5 Intake Forms\n(Client-Side PDF via bogen.js)"]
    end

    Browser --> Local
```

### Key Highlights

* **Zero Dependencies & Static Hosting:** Plain HTML5, CSS3, and Vanilla JS inside [`site/`](site/), served directly via Apache + [`.htaccess`](site/.htaccess) with long-lived cache headers and clean URLs.
* **Privacy by Design (GDPR / DSGVO Compliant):**
  * **Zero Cookies & Zero Tracking:** No analytics scripts, no external trackers, and no cookie consent banner required.
  * **Self-Hosted Webfonts:** *Montserrat Alternates* and *Quicksand* (`.woff2`) load exclusively from [`site/assets/fonts/`](site/assets/fonts/).
  * **Local Multi-Scale OpenStreetMap Vector Map:** [`anfahrt-weissenburg.svg`](site/assets/img/anfahrt-weissenburg.svg) is pre-generated from OpenStreetMap geometry with smooth client-side pan & zoom, three automatic detail levels (`detail`, `mid`, `wide`), and an external link to Google Maps — zero third-party map requests or embeds.
  * **Client-Side Intake Forms (`site/fragebogen/`):** Five interactive questionnaires (*Anamnese*, *Eltern*, *Jugendliche*, *Augenfunktion*, *Hörwahrnehmung*) generate print-ready PDFs directly inside the visitor's browser (`pdfBytes` in [`bogen.js`](site/assets/js/bogen.js)); sensitive health data never touches the web server.
* **Modern Editorial UI & Performance:**
  * Floating translucent Gaussian-blur navigation bar (`backdrop-filter: blur`), off-white editorial surface (`#fcfbfd`), collapsible topic cards with hash deep-linking, and a circular scroll-progress back-to-top button.
  * All photography compressed to stripped `.webp` (EXIF/GPS metadata removed) alongside explicit aspect-ratio sizing.

---

## Project Structure

```text
.
├── site/                               # Production webroot deployed to IONOS
│   ├── index.html                      # Homepage & interactive local vector map
│   ├── kraftschmiede/                  # Kraftschmiede & learning support
│   ├── neurodivergenz/                 # Neurodivergence counseling & approach
│   ├── naturheilpraxis/                # Naturopathy, infusions, acupuncture & Sanum
│   ├── diagnostik/                     # Lab diagnostics, workflow & kinesiology
│   ├── reflexintegration/              # Reflex integration subpage
│   ├── kinder-therapien/               # Child therapy & sound pedagogy
│   ├── ueber-mich/                     # Background, qualifications & certifications
│   ├── fragebogen/                     # Browser PDF intake forms + blank PDFs
│   ├── impressum/, datenschutzerklaerung/, cookie-richtlinie-eu/
│   ├── assets/                         # CSS, Vanilla JS, local WOFF2 fonts & WebP images
│   └── .htaccess, robots.txt, sitemap.xml
├── .github/workflows/deploy-ionos.yml  # Automated SFTP deployment (site/ -> IONOS)
├── scripts/
│   └── pdf-erzeugen.mjs                # Regenerates the 5 static blank PDFs
├── design-proposals/                   # Visual design iterations & comparisons
├── docs/                               # Repository documentation assets
└── _private/                           # Gitignored local backups & build helpers
```

---

## Local Development & Blank PDF Generation

Start a static local server from the repository root:

```bash
python -m http.server 8765
```

Then open in a browser:
* **Website:** `http://localhost:8765/site/`
* **Patient Intake Portal:** `http://localhost:8765/site/fragebogen/`

Whenever questionnaire fields change in `site/fragebogen/*.html`, regenerate all 5 static blank PDFs in `site/fragebogen/pdf/` via Node.js:

```bash
node scripts/pdf-erzeugen.mjs
```

---

## Automated Deployment to IONOS (GitHub Actions)

The workflow [`.github/workflows/deploy-ionos.yml`](.github/workflows/deploy-ionos.yml) automatically mirrors [`site/`](site/) (including `.htaccess`) to your IONOS webspace via SFTP (`lftp mirror --reverse --delete`) on every push to `main` touching `site/` or when triggered manually via **Actions → Deploy Website to IONOS → Run workflow**.

Configure the following 4 repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Description / Example |
|---|---|
| `IONOS_SFTP_HOST` | SFTP hostname from IONOS Hosting settings (without `sftp://`) |
| `IONOS_SFTP_USER` | SFTP username |
| `IONOS_SFTP_PASSWORD` | SFTP password |
| `IONOS_REMOTE_DIR` | Dedicated target folder on webspace (e.g., `/praxis-neu`) |

> [!NOTE]
> Use a dedicated target folder such as `/praxis-neu` and point your domain's webspace directory to it in IONOS Hosting settings. `lftp mirror --reverse --delete` removes any files inside `IONOS_REMOTE_DIR` that do not exist in `site/`.

---

## Privacy & Copyright

* `_private/`, local backups, logs, and `*.zip` archives are excluded via [`.gitignore`](.gitignore).
* All copy, branding elements, and practice photography are property of **Naturheilpraxis Marion Lindenmayer**.
