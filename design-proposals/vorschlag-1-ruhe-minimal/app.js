(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    for (const el of revealItems) {
      revealObs.observe(el);
    }
  }

  // Accessible mobile drawer (<dialog>)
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
