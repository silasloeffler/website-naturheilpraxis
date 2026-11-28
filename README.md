# Naturheilpraxis Marion Lindenmayer – Statische Website & Fragebogen-Portal

Schlanke, wartungsfreie und datenschutzfreundliche Webpräsenz der **Naturheilpraxis Marion Lindenmayer** (Weißenburg i. Bay.) auf reiner **HTML5 / CSS3 / Vanilla-JavaScript**-Basis – ohne CMS, Datenbank oder Build-Prozess.

---

## Highlights & Architektur

* **Zero-Dependency & statisch:** Pure HTML5/CSS3/JS-Dateien unter [`site/`](site/), direkt lauffähig auf klassischem Webspace (IONOS Apache + `.htaccess`).
* **Datenschutz by Design (DSGVO-konform):**
  * **Selbst gehostete Schriften:** *Montserrat Alternates* und *Quicksand* (`.woff2`) werden lokal aus `site/assets/fonts/` geladen – keine Anfragen an Google Fonts.
  * **Keine Cookies & kein Tracking:** Kein Analytics, kein Cookie-Banner nötig.
  * **Lokale interaktive Anfahrtskarte (0 externe Requests):** Im Kontaktbereich wird eine auf OpenStreetMap-Geometrie basierende Vektor-Karte (`anfahrt-weissenburg.svg`) direkt vom eigenen Webspace geladen – verschiebbar und zoombar ohne Drittanbieter-Skripte, plus direkter Link zu Google Maps.
  * **Clientseitige Anamnese- & Fragebögen (`site/fragebogen/`):** Alle 5 Fragebögen (*Anamnese*, *Eltern*, *Jugendliche*, *Augenfunktion*, *Hörwahrnehmung*) erzeugen druckfertige PDFs über einen reinen JavaScript-PDF-Generator (`pdfBytes` in `bogen.js`) direkt im Browser – sensible Gesundheitsdaten verlassen zu keinem Zeitpunkt das Endgerät des Besuchers.
* **Moderne UI & Performance:**
  * Schwebender Floating-Glass-Header (`backdrop-filter: blur`) auf ruhiger Off-White-Fläche (`#fcfbfd`) mit Flieder-Akzenten.
  * Back-to-Top-Button mit dynamischem Scroll-Fortschrittsring (`prefers-reduced-motion` berücksichtigt).
  * Durchgehend auf `.webp` komprimierte Bild-Assets (`2,61 MB` gesamt) ohne EXIF-/GPS-Metadaten.

---

## Projektstruktur

```text
.
├── site/                             # Produktiver Webroot (wird nach IONOS deployed)
│   ├── index.html                    # Startseite inkl. interaktiver lokaler Anfahrtskarte
│   ├── kraftschmiede/                # Kraftschmiede & Lernunterstützung
│   ├── neurodivergenz/               # Begleitung neurodivergenter Menschen
│   ├── naturheilpraxis/              # Naturheilkunde & Komplementärmedizin
│   ├── diagnostik/                   # Diagnostik & Ablauf-Übersicht
│   ├── reflexintegration/            # Reflexintegration (Subseite)
│   ├── kinder-therapien/             # Kinder-Therapien & Klangpädagogik
│   ├── ueber-mich/                   # Werdegang & Qualifikationen
│   ├── fragebogen/                   # Clientseitiges PDF-Fragebogenportal + Blanko-PDFs
│   ├── impressum/, datenschutzerklaerung/, cookie-richtlinie-eu/
│   ├── assets/                       # CSS, JS, lokale WOFF2-Fonts & WebP-Bilder
│   └── .htaccess, robots.txt, sitemap.xml
├── .github/workflows/deploy-ionos.yml# Automatisches SFTP-Deployment von site/ zu IONOS
├── scripts/
│   └── pdf-erzeugen.mjs              # Erzeugt die 5 Blanko-PDFs in site/fragebogen/pdf/
├── design-proposals/                 # Dokumentierte Design-Entwürfe & Vergleichsseiten
├── .editorconfig & .gitattributes    # Einheitliche Formatierung & Binärdatei-Regeln
└── _private/                         # Lokal per .gitignore ausgeschlossen (Backups/Skripte)
```

---

## Lokale Vorschau & PDF-Erzeugung

Einen einfachen statischen Webserver im Projektverzeichnis starten:

```bash
python -m http.server 8765
```

Anschließend im Browser öffnen:
* **Website:** `http://localhost:8765/site/`
* **Fragebogen-Portal:** `http://localhost:8765/site/fragebogen/`

Falls Fragen in `site/fragebogen/*.html` geändert werden, lassen sich die 5 statischen Blanko-PDFs unter `site/fragebogen/pdf/` mit Node.js neu erzeugen:

```bash
node scripts/pdf-erzeugen.mjs
```

---

## Automatisches Deployment zu IONOS (GitHub Actions)

Der Workflow [`.github/workflows/deploy-ionos.yml`](.github/workflows/deploy-ionos.yml) überträgt bei jedem Push auf `main` (sobald Änderungen unter `site/` vorliegen) automatisch ausschließlich den Inhalt von [`site/`](site/) per SFTP (`lftp mirror --reverse --delete`) inklusive `.htaccess`.

Dazu im GitHub-Repository unter **Settings → Secrets and variables → Actions** folgende 4 Repository Secrets hinterlegen:

| Secret | Beschreibung / Beispiel |
|---|---|
| `IONOS_SFTP_HOST` | SFTP-Hostname aus dem IONOS-Kundencenter |
| `IONOS_SFTP_USER` | Zugehöriger SFTP-Benutzername |
| `IONOS_SFTP_PASSWORD` | SFTP-Passwort |
| `IONOS_REMOTE_DIR` | Zielordner auf dem Webspace (z. B. `/praxis-neu`) |

**Empfehlung für den Live-Test:** Zuerst in einen separaten Unterordner (z. B. `/praxis-neu`) deployen und vorübergehend über eine Subdomain testen; danach im IONOS-Kundencenter einfach das Domainziel von `www.praxis-lindenmayer.de` umschalten.

---

## Datenschutz & Urheberrecht

* `_private/`, Backups, lokale Logdateien und `*.zip`-Archive werden über [`.gitignore`](.gitignore) strikt ausgeschlossen und gelangen nicht ins Repository.
* Alle Inhalte, Texte, Markenelemente und eigenen Praxisaufnahmen sind Eigentum der **Naturheilpraxis Marion Lindenmayer**.
