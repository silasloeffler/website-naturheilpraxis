(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Gentle scroll reveal via IntersectionObserver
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

  // 2. Header elevation & Back-to-Top progress button
  const glassWrap = document.querySelector(".glass-header-wrap");
  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "back-to-top";
  backBtn.setAttribute("aria-label", "Nach oben scrollen");
  backBtn.setAttribute("title", "Nach oben");
  const ringCircumference = 2 * Math.PI * 21;
  backBtn.innerHTML =
    '<svg class="back-to-top-ring" viewBox="0 0 48 48" aria-hidden="true">' +
    '<circle class="back-to-top-track" cx="24" cy="24" r="21" />' +
    '<circle class="back-to-top-fill" cx="24" cy="24" r="21" />' +
    '</svg>' +
    '<svg class="back-to-top-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m18 15-6-6-6 6" />' +
    '</svg>';
  document.body.appendChild(backBtn);
  const progressCircle = backBtn.querySelector(".back-to-top-fill");
  if (progressCircle) {
    progressCircle.style.strokeDasharray = ringCircumference.toFixed(2);
    progressCircle.style.strokeDashoffset = ringCircumference.toFixed(2);
  }

  let scrollTicking = false;
  function updateScrollUi() {
    scrollTicking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    if (glassWrap) glassWrap.classList.toggle("is-scrolled", y > 24);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, y / maxScroll));
    backBtn.classList.toggle("is-visible", y > 360);
    if (progressCircle) {
      progressCircle.style.strokeDashoffset = (ringCircumference * (1 - progress)).toFixed(2);
    }
  }
  updateScrollUi();
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollUi);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateScrollUi, { passive: true });
  backBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  });

  // 3. Mobile downward dropdown below floating glass header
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

  // 3. Expand / Collapse All buttons (Invoker Commands + fallback + toggle sync)
  function getAccordionCards(container) {
    return Array.from(container.querySelectorAll("details.topic-card, details"));
  }

  function getToggleAllContainers() {
    const containers = new Set(
      document.querySelectorAll(".topic-accordion[id], .therapy-stack[id]")
    );
    for (const btn of document.querySelectorAll('button[command="--toggle-all"][commandfor]')) {
      const targetId = btn.getAttribute("commandfor");
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) containers.add(targetEl);
    }
    return containers;
  }

  function syncAccordionButton(container) {
    if (!container || !container.id) return;
    const cards = getAccordionCards(container);
    const allOpen = cards.length > 0 && cards.every((card) => card.open);
    const escapedId = typeof CSS !== "undefined" && CSS.escape
      ? CSS.escape(container.id)
      : container.id.replace(/([^\w-])/g, "\\$1");
    const buttons = document.querySelectorAll(
      `button[command="--toggle-all"][commandfor="${escapedId}"]`
    );
    for (const btn of buttons) {
      btn.setAttribute("aria-expanded", String(allOpen));
    }
  }

  function syncAllAccordions() {
    for (const container of getToggleAllContainers()) {
      syncAccordionButton(container);
    }
  }

  function handleToggleAll(container) {
    if (!container) return;
    const cards = getAccordionCards(container);
    if (!cards.length) return;
    const allOpen = cards.every((card) => card.open);
    const nextOpen = !allOpen;
    for (const card of cards) {
      card.open = nextOpen;
    }
    syncAccordionButton(container);
  }

  document.addEventListener(
    "command",
    (event) => {
      if (event.command !== "--toggle-all") return;
      handleToggleAll(event.target);
    },
    { capture: true }
  );

  if (!Object.hasOwn(HTMLButtonElement.prototype, "commandForElement")) {
    document.addEventListener("click", (event) => {
      const btn = event.target.closest?.('button[command="--toggle-all"][commandfor]');
      if (!btn) return;
      const targetId = btn.getAttribute("commandfor");
      if (!targetId) return;
      handleToggleAll(document.getElementById(targetId));
    });
  }

  document.addEventListener(
    "toggle",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement)) return;
      const container = target.closest(".topic-accordion[id], .therapy-stack[id]");
      if (container) {
        syncAccordionButton(container);
        return;
      }
      for (const el of getToggleAllContainers()) {
        if (el.contains(target)) syncAccordionButton(el);
      }
    },
    { capture: true }
  );

  syncAllAccordions();

  // 4. Hash deep-link <details> auto-opener
  function decodeHashId(rawHash) {
    if (!rawHash || rawHash === "#") return "";
    const rawId = rawHash.startsWith("#") ? rawHash.slice(1) : rawHash;
    if (!rawId) return "";
    try {
      return decodeURIComponent(rawId);
    } catch {
      return rawId;
    }
  }

  function openTargetForHash(rawHash, { scroll = false } = {}) {
    if (!rawHash || rawHash === "#") return;
    const rawId = rawHash.startsWith("#") ? rawHash.slice(1) : rawHash;
    const id = decodeHashId(rawHash);
    if (!id) return;

    const target = document.getElementById(id) || document.getElementById(rawId);
    if (!target) return;

    let didOpen = false;
    let node = target;
    while (node && node !== document.body) {
      if (node.tagName === "DETAILS" && !node.open) {
        node.open = true;
        didOpen = true;
      }
      node = node.parentElement;
    }

    if (target.classList.contains("anchor-alias")) {
      let sibling = target.nextElementSibling;
      while (sibling && sibling.classList.contains("anchor-alias")) {
        sibling = sibling.nextElementSibling;
      }
      if (sibling) {
        const detail =
          sibling.tagName === "DETAILS"
            ? sibling
            : sibling.querySelector("details");
        if (detail && !detail.open) {
          detail.open = true;
          didOpen = true;
        }
      }
    }

    if (didOpen) {
      syncAllAccordions();
    }

    if (scroll || didOpen) {
      const behavior = prefersReduced ? "auto" : "smooth";
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior, block: "start" });
      });
      if (didOpen && !prefersReduced) {
        setTimeout(() => {
          const rect = target.getBoundingClientRect();
          if (rect.top < 70 || rect.top > window.innerHeight * 0.65) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 320);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      syncAllAccordions();
      if (location.hash) openTargetForHash(location.hash, { scroll: true });
    });
  } else if (location.hash) {
    openTargetForHash(location.hash, { scroll: true });
  }

  window.addEventListener("hashchange", () => {
    if (location.hash) openTargetForHash(location.hash, { scroll: true });
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    const sameHash = decodeHashId(location.hash) === decodeHashId(href);
    openTargetForHash(href, { scroll: sameHash });
  });

  document.querySelectorAll("[data-map-load]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest("[data-map-card]");
      if (!card) return;
      const src = card.getAttribute("data-map-src");
      const title = card.getAttribute("data-map-title") || "Google Maps Standort";
      const extHref = card.getAttribute("data-map-link") || "";
      if (!src) return;
      const iframe = document.createElement("iframe");
      iframe.className = "contact-map-iframe";
      iframe.src = src;
      iframe.title = title;
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.allowFullscreen = true;
      card.innerHTML = "";
      card.classList.add("is-loaded");
      card.appendChild(iframe);
      if (extHref) {
        const bar = document.createElement("div");
        bar.className = "contact-map-bar";
        const link = document.createElement("a");
        link.className = "text-link";
        link.href = extHref;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "In Google Maps öffnen ↗";
        bar.appendChild(link);
        card.appendChild(bar);
      }
    });
  });
})();
