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

  // Accessible downward mobile menu right below the header bar
  const toggleBtn = document.getElementById("menu-toggle");
  const panel = document.getElementById("mobile-menu");
  const header = toggleBtn?.closest(".site-header");
  if (!toggleBtn || !panel) return;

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
    if (prefersReduced) {
      finish();
    } else {
      closeTimer = setTimeout(finish, 230);
    }
    if (restoreFocus) toggleBtn.focus();
  }

  toggleBtn.addEventListener("click", () => {
    if (panel.hidden) openMenu();
    else closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (!panel.hidden && header && !header.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      closeMenu({ restoreFocus: true });
    }
  });

  panel.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link) closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 980 && !panel.hidden) {
      closeMenu();
    }
  });
})();
