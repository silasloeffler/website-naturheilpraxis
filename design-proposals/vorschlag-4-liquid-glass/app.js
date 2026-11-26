(() => {
  // 1. Live embedded questionnaire switcher & automatic height sync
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

  const tablist = document.getElementById("qb-tablist");
  const frame = document.getElementById("fragebogen-frame");
  const qbDesc = document.getElementById("qb-desc");
  const qbPdf = document.getElementById("qb-pdf-link");

  let timerId = 0;
  function syncIframeHeight() {
    if (!frame) return;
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
      if (frame.style.height !== next) {
        frame.style.height = next;
      }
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

  let frameObserver = null;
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

  if (frame) {
    frame.addEventListener("load", attachIframeObservers);
    window.addEventListener("resize", scheduleHeightSync);
  }

  if (tablist && frame) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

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
  }

  // 2. Accessible mobile drawer (<dialog>)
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
  sheet.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (link && link.getAttribute("href")?.includes("#")) {
      closeDrawer();
    }
  });
})();
