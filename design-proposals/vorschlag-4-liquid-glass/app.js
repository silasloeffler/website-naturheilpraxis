(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Gentle scroll reveals matching Vorschlag 1
  const revealItems = document.querySelectorAll("[data-reveal]");
  if (!prefersReduced && "IntersectionObserver" in window && revealItems.length) {
    document.documentElement.classList.add("js-ready");
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    for (const el of revealItems) revealObs.observe(el);
  }

  // 2. Logical downward mobile dropdown directly under floating glass header
  const toggleBtn = document.getElementById("menu-toggle");
  const panel = document.getElementById("mobile-menu");
  const headerWrap = toggleBtn?.closest(".glass-header-wrap");
  if (toggleBtn && panel) {
    let closeTimer = 0;

    function openMenu() {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = 0;
      }
      panel.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      toggleBtn.setAttribute("aria-label", "Menü schließen");
      requestAnimationFrame(() => panel.classList.add("is-open"));
    }

    function closeMenu({ restoreFocus = false } = {}) {
      if (panel.hidden) return;
      panel.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.setAttribute("aria-label", "Menü öffnen");
      const finish = () => {
        if (!panel.classList.contains("is-open")) panel.hidden = true;
      };
      if (prefersReduced) finish();
      else closeTimer = setTimeout(finish, 230);
      if (restoreFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener("click", () => {
      if (panel.hidden) openMenu();
      else closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!panel.hidden && headerWrap && !headerWrap.contains(event.target)) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) {
        closeMenu({ restoreFocus: true });
      }
    });

    panel.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1020 && !panel.hidden) closeMenu();
    });
  }

  // 3. Seamless questionnaire switcher & height sync on frageboegen.html
  const tablist = document.getElementById("qb-tablist");
  const frame = document.getElementById("fragebogen-frame");
  if (!tablist || !frame) return;

  const forms = {
    anamnese: {
      src: "../../site/fragebogen/anamnese.html?embed=1",
      pdf: "../../site/fragebogen/pdf/Anamnesebogen.pdf",
      desc: "Allgemeiner Gesundheitsfragebogen für Kinder & Erwachsene – läuft lokal im Browser ohne Server-Speicherung.",
    },
    eltern: {
      src: "../../site/fragebogen/eltern.html?embed=1",
      pdf: "../../site/fragebogen/pdf/Erhebungsbogen-Eltern.pdf",
      desc: "Erhebungsbogen für Eltern über Schwangerschaft, Geburt und frühkindliche Entwicklung.",
    },
    jugendliche: {
      src: "../../site/fragebogen/jugendliche.html?embed=1",
      pdf: "../../site/fragebogen/pdf/Erhebungsbogen-Jugendliche.pdf",
      desc: "Erhebungsbogen für Jugendliche und junge Erwachsene (frühkindliche Reflexe, Du-Form).",
    },
    sehtraining: {
      src: "../../site/fragebogen/sehtraining.html?embed=1",
      pdf: "../../site/fragebogen/pdf/Fragebogen-Augenfunktion.pdf",
      desc: "Fragebogen zur visuellen Wahrnehmung, Sehen, Lesen und Schulalltag (Visualtraining).",
    },
    paedaudiologie: {
      src: "../../site/fragebogen/paedaudiologie.html?embed=1",
      pdf: "../../site/fragebogen/pdf/Fragebogen-Hoerwahrnehmung.pdf",
      desc: "Fragebogen zur auditiven Verarbeitung und Hörwahrnehmung bei Kindern (Pädaudiologie).",
    },
  };

  const qbDesc = document.getElementById("qb-desc");
  const qbPdf = document.getElementById("qb-pdf-link");
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

  let timerId = 0;
  let frameObserver = null;

  function syncIframeHeight() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const page = doc.querySelector(".page");
      let h;
      if (page) {
        h = Math.ceil(page.getBoundingClientRect().height + 24);
      } else {
        frame.style.height = "1px";
        h = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
      }
      const next = `${Math.max(h, 480)}px`;
      if (frame.style.height !== next) frame.style.height = next;
    } catch {
      // Fallback height already defined in CSS
    }
  }

  function scheduleHeightSync() {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = 0;
      syncIframeHeight();
    }, 16);
  }

  function disconnectIframeObserver() {
    if (frameObserver) {
      frameObserver.disconnect();
      frameObserver = null;
    }
  }

  function attachIframeObservers() {
    disconnectIframeObserver();
    syncIframeHeight();
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      frameObserver = new MutationObserver(scheduleHeightSync);
      frameObserver.observe(doc.body, { childList: true, subtree: true, attributes: true });
      doc.addEventListener("click", scheduleHeightSync);
      doc.addEventListener("input", scheduleHeightSync);
      doc.fonts?.ready.then(scheduleHeightSync);
    } catch {
      // Ignore if cross-origin
    }
  }

  frame.addEventListener("load", attachIframeObservers);
  window.addEventListener("resize", scheduleHeightSync);

  function selectForm(tab) {
    const key = tab.dataset.form;
    const info = forms[key];
    if (!info) return;

    tabs.forEach((t) => {
      const active = t === tab;
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
    });

    if (frame.getAttribute("src") !== info.src) {
      disconnectIframeObserver();
      frame.setAttribute("src", info.src);
    }
    if (qbDesc) qbDesc.textContent = info.desc;
    if (qbPdf) qbPdf.setAttribute("href", info.pdf);
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => selectForm(tab));
    tab.addEventListener("keydown", (event) => {
      let next = null;
      if (event.key === "ArrowRight") next = (idx + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next !== null) {
        event.preventDefault();
        selectForm(tabs[next]);
        tabs[next].focus();
      }
    });
  });
})();
