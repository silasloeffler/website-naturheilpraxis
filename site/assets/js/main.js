(() => {
  // Desktop submenu toggle buttons (keyboard & click support alongside hover/focus-within)
  const navItems = document.querySelectorAll(".nav-item.has-children");
  const closeAllMenus = (except = null, dismissFocused = false) => {
    for (const item of navItems) {
      if (item === except) continue;
      item.classList.remove("is-open");
      if (dismissFocused) {
        item.classList.add("is-dismissed");
      }
      const btn = item.querySelector(".submenu-toggle");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
  };

  for (const item of navItems) {
    const btn = item.querySelector(".submenu-toggle");
    if (!btn) continue;
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      item.classList.remove("is-dismissed");
      const willOpen = !item.classList.contains("is-open");
      closeAllMenus(item);
      item.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });
    item.addEventListener("mouseleave", () => {
      item.classList.remove("is-dismissed");
    });
    item.addEventListener("focusout", (event) => {
      if (!item.contains(event.relatedTarget)) {
        item.classList.remove("is-dismissed");
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".nav-item.has-children")) {
      closeAllMenus(null, true);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const focusedParent = document.activeElement?.closest?.(".nav-item.has-children");
      closeAllMenus(null, true);
      if (focusedParent) {
        const btn = focusedParent.querySelector(".submenu-toggle");
        if (btn && !btn.contains(document.activeElement)) {
          btn.focus();
        }
      }
    }
  });

  // Mobile navigation drawer (<dialog> + scroll-snap swipe + IntersectionObserver)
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
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))
      );
    }
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }

  function closeDrawer() {
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }

  function onDrawerOpened() {
    openBtn.setAttribute("aria-expanded", "true");
  }

  function onDrawerClosed() {
    if (drawer.open) drawer.close();
    openBtn.setAttribute("aria-expanded", "false");
  }

  if (!CSS.supports("animation-timeline: scroll()")) {
    scroller.addEventListener("scroll", () => {
      const w = sheet.offsetWidth || 1;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / w));
      drawer.style.setProperty("--drawer-backdrop", String(ratio));
    });
  }

  const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      if (entry.intersectionRatio < visibleThreshold) onDrawerClosed();
      if (entry.intersectionRatio >= 0.99) onDrawerOpened();
    },
    { root: drawer, threshold: [visibleThreshold, 1] }
  );
  observer.observe(sheet);

  openBtn.addEventListener("click", openDrawer);
  closeBtn.addEventListener("click", closeDrawer);

  drawer.addEventListener("click", (event) => {
    if (!sheet.contains(event.target)) {
      closeDrawer();
    }
  });

  drawer.addEventListener("cancel", (event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeDrawer();
    }
  });

  // Close drawer when navigating via hash links on the same page
  sheet.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link && link.getAttribute("href")?.includes("#")) {
      closeDrawer();
    }
  });
})();
