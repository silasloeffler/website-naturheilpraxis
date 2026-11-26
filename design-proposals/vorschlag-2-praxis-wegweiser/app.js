(() => {
  const recommendations = {
    alle: {
      title: "Alle Praxisbereiche im Überblick",
      text: "Wählen Sie oben Ihr Anliegen aus, um direkt die passenden Schwerpunkte und den richtigen Vorab-Fragebogen hervorgehoben zu sehen.",
      ctaLabel: "Alle Fragebögen ansehen",
      ctaHref: "../../site/fragebogen/",
    },
    kraftschmiede: {
      title: "Empfehlung für Kraftschmiede & Lernen",
      text: "Für Kinder & Jugendliche empfiehlt sich vorab der Erhebungsbogen für Eltern bzw. für Jugendliche sowie ein kurzer Blick auf Reflexintegration und Audio-/Visualtraining.",
      ctaLabel: "Erhebungsbogen Eltern öffnen",
      ctaHref: "../../site/fragebogen/eltern.html",
    },
    neurodivergenz: {
      title: "Empfehlung bei Neurodivergenz (ADHS, Autismus, Hochsensibilität)",
      text: "Unser Ansatz heißt „Verstehen vor Bewerten“. Für Erwachsene und Jugendliche passt der allgemeine Anamnesebogen oder der Bogen zur Augen-/Hörwahrnehmung.",
      ctaLabel: "Anamnesebogen öffnen",
      ctaHref: "../../site/fragebogen/anamnese.html",
    },
    naturheilpraxis: {
      title: "Empfehlung für Naturheilpraxis & Labordiagnostik",
      text: "Als sinnvolle Ergänzung zur Schulmedizin starten wir mit einem ausführlichen Erstgespräch. Bitte füllen Sie vorab den allgemeinen Anamnesebogen aus.",
      ctaLabel: "Anamnesebogen ausfüllen",
      ctaHref: "../../site/fragebogen/anamnese.html",
    },
    ersttermin: {
      title: "Vorbereitung auf Ihren Ersttermin",
      text: "Alle Fragebögen laufen direkt in Ihrem Browser – es werden keine Daten gespeichert. Einfach ausfüllen, PDF herunterladen und per E-Mail an die Praxis senden.",
      ctaLabel: "Zum Fragebogen-Portal",
      ctaHref: "../../site/fragebogen/",
    },
  };

  const pills = document.querySelectorAll(".filter-pill");
  const cards = document.querySelectorAll(".topic-card");
  const recTitle = document.getElementById("rec-title");
  const recText = document.getElementById("rec-text");
  const recBtn = document.getElementById("rec-btn");

  function selectCategory(cat) {
    for (const btn of pills) {
      btn.setAttribute("aria-pressed", String(btn.dataset.filter === cat));
    }
    for (const card of cards) {
      const tags = (card.dataset.tags || "").split(",");
      const match = cat === "alle" || tags.includes(cat);
      card.classList.toggle("is-highlighted", cat !== "alle" && match);
      card.classList.toggle("is-dimmed", cat !== "alle" && !match);
    }
    const rec = recommendations[cat] || recommendations.alle;
    if (recTitle) recTitle.textContent = rec.title;
    if (recText) recText.textContent = rec.text;
    if (recBtn) {
      recBtn.textContent = rec.ctaLabel;
      recBtn.setAttribute("href", rec.ctaHref);
    }
  }

  for (const pill of pills) {
    pill.addEventListener("click", () => selectCategory(pill.dataset.filter || "alle"));
  }

  // Mobile drawer
  const drawer = document.getElementById("mobile-drawer");
  const openBtn = document.getElementById("drawer-open");
  if (!drawer || !openBtn) return;

  const scroller = drawer.querySelector(".drawer-scroller");
  const sheet = drawer.querySelector(".drawer-sheet");
  const closeBtn = document.getElementById("drawer-close");
  if (!scroller || !sheet || !closeBtn) return;

  async function openDrawer() {
    drawer.showModal();
    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }

  function closeDrawer() {
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }

  if (!CSS.supports("animation-timeline: scroll()")) {
    scroller.addEventListener("scroll", () => {
      const w = sheet.offsetWidth || 1;
      drawer.style.setProperty("--drawer-backdrop", String(Math.max(0, Math.min(1, 1 - scroller.scrollLeft / w))));
    });
  }

  const threshold = 1 / Math.max(window.innerWidth, 320);
  const obs = new IntersectionObserver(
    (entries) => {
      const last = entries[entries.length - 1];
      if (!last) return;
      if (last.intersectionRatio < threshold) {
        if (drawer.open) drawer.close();
        openBtn.setAttribute("aria-expanded", "false");
      } else if (last.intersectionRatio >= 0.99) {
        openBtn.setAttribute("aria-expanded", "true");
      }
    },
    { root: drawer, threshold: [threshold, 1] }
  );
  obs.observe(sheet);

  openBtn.addEventListener("click", openDrawer);
  closeBtn.addEventListener("click", closeDrawer);
  drawer.addEventListener("click", (e) => {
    if (!sheet.contains(e.target)) closeDrawer();
  });
  drawer.addEventListener("cancel", (e) => {
    if (e.cancelable) {
      e.preventDefault();
      closeDrawer();
    }
  });
})();
