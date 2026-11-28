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

  // 5. Interactive local OpenStreetMap SVG pan & zoom
  function parseVb(str, fallback) {
    const parts = (str || "").trim().split(/\s+/).map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
      return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
    }
    return { ...fallback };
  }

  document.querySelectorAll("[data-map-card]").forEach((card) => {
    const stage = card.querySelector("[data-map-stage]");
    const svgUrl = stage?.getAttribute("data-map-svg");
    if (!stage || !svgUrl) return;

    const btnIn = card.querySelector('[data-map-zoom="in"]');
    const btnOut = card.querySelector('[data-map-zoom="out"]');
    const btnOverview = card.querySelector("[data-map-overview]");
    const btnReset = card.querySelector("[data-map-reset]");

    fetch(svgUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(res.statusText))))
      .then((svgText) => {
        const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
        const parsed = doc.querySelector("svg");
        if (!parsed) return;

        const svg = document.importNode(parsed, true);
        svg.classList.add("contact-map-svg");
        svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
        svg.removeAttribute("role");
        svg.setAttribute("aria-hidden", "true");
        stage.replaceChildren(svg);

        const full = parseVb(svg.getAttribute("data-full-vb"), { x: 0, y: 0, w: 2400, h: 2200 });
        const rawDef = parseVb(
          svg.getAttribute("data-default-vb") || svg.getAttribute("viewBox"),
          { x: 1058, y: 993.5, w: 284, h: 213 }
        );
        const defCenterX = rawDef.x + rawDef.w / 2;
        const defCenterY = rawDef.y + rawDef.h / 2;
        const defArea = rawDef.w * rawDef.h;
        const minW = 120;

        const pin = svg.querySelector("#map-pin");
        const pinX = Number(pin?.getAttribute("data-pin-x")) || full.x + full.w / 2;
        const pinY = Number(pin?.getAttribute("data-pin-y")) || full.y + full.h / 2;

        function getAspect() {
          const rect = stage.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 ? rect.height / rect.width : full.h / full.w;
        }

        function getBounds(aspect) {
          return {
            aspect,
            minW,
            maxW: Math.max(minW, Math.min(full.w, full.h / aspect)),
          };
        }

        function getDefaultVb(aspect) {
          const { minW: lo, maxW: hi } = getBounds(aspect);
          const w = Math.max(lo, Math.min(hi, Math.sqrt(defArea / aspect)));
          const h = w * aspect;
          return { x: defCenterX - w / 2, y: defCenterY - h / 2, w, h };
        }

        function getOverviewVb(aspect) {
          const { maxW: hi } = getBounds(aspect);
          const h = hi * aspect;
          return {
            x: full.x + (full.w - hi) / 2,
            y: full.y + (full.h - h) / 2,
            w: hi,
            h,
          };
        }

        let vb = getDefaultVb(getAspect());
        let animId = 0;

        function clampVb(next) {
          const aspect = getAspect();
          const { minW: lo, maxW: hi } = getBounds(aspect);
          const w = Math.max(lo, Math.min(hi, next.w));
          const h = w * aspect;
          const x = Math.max(full.x, Math.min(full.x + full.w - w, next.x));
          const y = Math.max(full.y, Math.min(full.y + full.h - h, next.y));
          return { x, y, w, h };
        }

        function syncControls() {
          const aspect = getAspect();
          const { minW: lo, maxW: hi } = getBounds(aspect);
          const def = getDefaultVb(aspect);
          const ov = getOverviewVb(aspect);
          if (btnIn) btnIn.disabled = vb.w <= lo + 1;
          if (btnOut) btnOut.disabled = vb.w >= hi - 1;
          if (btnOverview) {
            btnOverview.disabled =
              Math.abs(vb.w - ov.w) < 3 &&
              Math.abs(vb.x - ov.x) < 3 &&
              Math.abs(vb.y - ov.y) < 3;
          }
          if (btnReset) {
            const atDefault =
              Math.abs(vb.w - def.w) < 2 &&
              Math.abs(vb.x - def.x) < 2 &&
              Math.abs(vb.y - def.y) < 2;
            btnReset.disabled = atDefault;
          }
        }

        function render(next) {
          vb = clampVb(next);
          svg.setAttribute(
            "viewBox",
            `${vb.x.toFixed(2)} ${vb.y.toFixed(2)} ${vb.w.toFixed(2)} ${vb.h.toFixed(2)}`
          );
          const zoomTier = vb.w < 580 ? "detail" : vb.w < 1180 ? "mid" : "wide";
          svg.setAttribute("data-zoom", zoomTier);
          if (pin) {
            const s = Math.pow(vb.w / rawDef.w, 0.85);
            pin.setAttribute(
              "transform",
              `translate(${pinX} ${pinY}) scale(${s.toFixed(3)}) translate(${-pinX} ${-pinY})`
            );
          }
          syncControls();
        }

        function cancelAnim() {
          if (animId) {
            cancelAnimationFrame(animId);
            animId = 0;
          }
        }

        function animateTo(target) {
          cancelAnim();
          const goal = clampVb(target);
          if (prefersReduced) {
            render(goal);
            return;
          }
          const start = { ...vb };
          const t0 = performance.now();
          const dur = 190;
          function step(now) {
            const p = Math.min(1, (now - t0) / dur);
            const e = 1 - Math.pow(1 - p, 3);
            render({
              x: start.x + (goal.x - start.x) * e,
              y: start.y + (goal.y - start.y) * e,
              w: start.w + (goal.w - start.w) * e,
            });
            if (p < 1) {
              animId = requestAnimationFrame(step);
            } else {
              animId = 0;
            }
          }
          animId = requestAnimationFrame(step);
        }

        function zoomAround(factor, fracX = 0.5, fracY = 0.5, animate = true) {
          const aspect = getAspect();
          const { minW: lo, maxW: hi } = getBounds(aspect);
          const nextW = Math.max(lo, Math.min(hi, vb.w * factor));
          const nextH = nextW * aspect;
          const anchorX = vb.x + vb.w * fracX;
          const anchorY = vb.y + vb.h * fracY;
          const next = {
            x: anchorX - nextW * fracX,
            y: anchorY - nextH * fracY,
            w: nextW,
          };
          if (animate) animateTo(next);
          else render(next);
        }

        render(vb);

        btnIn?.addEventListener("click", () => zoomAround(0.58));
        btnOut?.addEventListener("click", () => zoomAround(1 / 0.58));
        btnOverview?.addEventListener("click", () => animateTo(getOverviewVb(getAspect())));
        btnReset?.addEventListener("click", () => animateTo(getDefaultVb(getAspect())));

        const pointers = new Map();
        let dragStart = null;
        let pinchStart = null;

        function svgUnitsPerPx() {
          const rect = stage.getBoundingClientRect();
          return rect.width > 0 ? vb.w / rect.width : 1;
        }

        function twoPointerMetrics() {
          const pts = Array.from(pointers.values());
          const dx = pts[1].x - pts[0].x;
          const dy = pts[1].y - pts[0].y;
          return {
            dist: Math.hypot(dx, dy) || 1,
            midX: (pts[0].x + pts[1].x) / 2,
            midY: (pts[0].y + pts[1].y) / 2,
          };
        }

        stage.addEventListener("pointerdown", (event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          cancelAnim();
          pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
          try {
            stage.setPointerCapture(event.pointerId);
          } catch {
            // ignore capture edge cases
          }
          if (pointers.size === 1) {
            dragStart = { x: event.clientX, y: event.clientY, vb: { ...vb } };
            pinchStart = null;
            stage.classList.add("is-grabbing");
          } else if (pointers.size === 2) {
            dragStart = null;
            const m = twoPointerMetrics();
            pinchStart = { ...m, vb: { ...vb } };
          }
        });

        stage.addEventListener("pointermove", (event) => {
          if (!pointers.has(event.pointerId)) return;
          pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

          if (pointers.size === 2 && pinchStart) {
            const m = twoPointerMetrics();
            const scale = pinchStart.dist / m.dist;
            const rect = stage.getBoundingClientRect();
            const aspect = getAspect();
            const { minW: lo, maxW: hi } = getBounds(aspect);
            const fracX = rect.width ? (m.midX - rect.left) / rect.width : 0.5;
            const fracY = rect.height ? (m.midY - rect.top) / rect.height : 0.5;
            const nextW = Math.max(lo, Math.min(hi, pinchStart.vb.w * scale));
            const nextH = nextW * aspect;
            const anchorX = pinchStart.vb.x + pinchStart.vb.w * fracX;
            const anchorY = pinchStart.vb.y + pinchStart.vb.h * fracY;
            const shiftPxX = m.midX - pinchStart.midX;
            const shiftPxY = m.midY - pinchStart.midY;
            const unit = rect.width > 0 ? nextW / rect.width : 1;
            render({
              x: anchorX - nextW * fracX - shiftPxX * unit,
              y: anchorY - nextH * fracY - shiftPxY * unit,
              w: nextW,
            });
          } else if (pointers.size === 1 && dragStart) {
            const unit = svgUnitsPerPx();
            render({
              x: dragStart.vb.x - (event.clientX - dragStart.x) * unit,
              y: dragStart.vb.y - (event.clientY - dragStart.y) * unit,
              w: dragStart.vb.w,
            });
          }
        });

        function endPointer(event) {
          pointers.delete(event.pointerId);
          if (pointers.size === 1) {
            const remaining = pointers.values().next().value;
            dragStart = { x: remaining.x, y: remaining.y, vb: { ...vb } };
            pinchStart = null;
          } else if (pointers.size === 0) {
            dragStart = null;
            pinchStart = null;
            stage.classList.remove("is-grabbing");
          }
        }

        stage.addEventListener("pointerup", endPointer);
        stage.addEventListener("pointercancel", endPointer);

        stage.addEventListener("dblclick", (event) => {
          const rect = stage.getBoundingClientRect();
          const fracX = rect.width ? (event.clientX - rect.left) / rect.width : 0.5;
          const fracY = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
          zoomAround(0.7, fracX, fracY);
        });

        stage.addEventListener(
          "wheel",
          (event) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            cancelAnim();
            const rect = stage.getBoundingClientRect();
            const fracX = rect.width ? (event.clientX - rect.left) / rect.width : 0.5;
            const fracY = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
            const factor = event.deltaY < 0 ? 0.88 : 1 / 0.88;
            zoomAround(factor, fracX, fracY, false);
          },
          { passive: false }
        );

        stage.addEventListener("keydown", (event) => {
          const step = vb.w * 0.12;
          switch (event.key) {
            case "+":
            case "=":
              event.preventDefault();
              zoomAround(0.72);
              break;
            case "-":
            case "_":
              event.preventDefault();
              zoomAround(1 / 0.72);
              break;
            case "0":
              event.preventDefault();
              animateTo(getDefaultVb(getAspect()));
              break;
            case "ArrowLeft":
              event.preventDefault();
              render({ x: vb.x - step, y: vb.y, w: vb.w });
              break;
            case "ArrowRight":
              event.preventDefault();
              render({ x: vb.x + step, y: vb.y, w: vb.w });
              break;
            case "ArrowUp":
              event.preventDefault();
              render({ x: vb.x, y: vb.y - step, w: vb.w });
              break;
            case "ArrowDown":
              event.preventDefault();
              render({ x: vb.x, y: vb.y + step, w: vb.w });
              break;
          }
        });

        if ("ResizeObserver" in window) {
          let prevAspect = getAspect();
          new ResizeObserver(() => {
            const nextAspect = getAspect();
            if (Math.abs(nextAspect - prevAspect) > 0.01) {
              const cx = vb.x + vb.w / 2;
              const cy = vb.y + vb.h / 2;
              const area = vb.w * vb.h;
              const { minW: lo, maxW: hi } = getBounds(nextAspect);
              const w = Math.max(lo, Math.min(hi, Math.sqrt(area / nextAspect)));
              const h = w * nextAspect;
              prevAspect = nextAspect;
              render({ x: cx - w / 2, y: cy - h / 2, w, h });
            }
          }).observe(stage);
        }
      })
      .catch(() => {
        // Fallback static <img> stays visible on file:// or offline errors
      });
  });
})();
