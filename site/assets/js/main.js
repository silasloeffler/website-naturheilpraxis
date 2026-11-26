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

  // Mobile top-dropdown sheet (<dialog> opens downward below header)
  const drawer = document.getElementById("mobile-drawer");
  const openBtn = document.getElementById("drawer-open");
  if (!drawer || !openBtn) return;

  const sheet = drawer.querySelector(".drawer-sheet");
  const closeBtn = document.getElementById("drawer-close");
  if (!sheet || !closeBtn) return;

  function openDrawer() {
    if (!drawer.open) drawer.showModal();
    openBtn.setAttribute("aria-expanded", "true");
  }

  function closeDrawer() {
    if (drawer.open) drawer.close();
    openBtn.setAttribute("aria-expanded", "false");
  }

  openBtn.addEventListener("click", () => {
    if (drawer.open) closeDrawer();
    else openDrawer();
  });
  closeBtn.addEventListener("click", closeDrawer);

  drawer.addEventListener("close", () => {
    openBtn.setAttribute("aria-expanded", "false");
  });

  drawer.addEventListener("click", (event) => {
    if (!sheet.contains(event.target)) {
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
