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
  const ringCircumference = 2 * Math.PI * 19.8;
  backBtn.innerHTML =
    '<svg class="back-to-top-ring" viewBox="0 0 42 42" aria-hidden="true">' +
    '<circle class="back-to-top-track" cx="21" cy="21" r="19.8" />' +
    '<circle class="back-to-top-fill" cx="21" cy="21" r="19.8" />' +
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

  // 6. Seasonal Winter Snowfall (Dec 1 – Dec 31, yearly)
  (() => {
    const params = new URLSearchParams(window.location.search);
    const winterParam = params.get("winter");
    const now = new Date();
    const inSeason = now.getMonth() === 11; // 01.12. – 31.12. jedes Jahr automatisch

    if (winterParam === "0" || (winterParam !== "1" && !inSeason)) {
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.className = "winter-snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return;

    document.body.classList.add("winter-snow-active");
    document.body.prepend(canvas);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "winter-snow-toggle";
    toggleBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="butt" stroke-linejoin="miter" aria-hidden="true">' +
      '<path d="M12 2v20M4.93 7l14.14 10M19.07 7 4.93 17" />' +
      '<path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2M4.8 9.8l2.7-.2.9-2.6M19.2 14.2l-2.7.2-.9 2.6M19.2 9.8l-2.7-.2-.9-2.6M4.8 14.2l2.7.2.9 2.6" />' +
      '<line class="snow-slash" x1="4" y1="20" x2="20" y2="4" stroke-width="2" />' +
      "</svg>";
    document.body.appendChild(toggleBtn);

    let isPaused = false;
    const speedScale = prefersReduced ? 0.55 : 1;
    const swayScale = prefersReduced ? 0.55 : 1;
    const countScale = prefersReduced ? 0.65 : 1;

    function syncToggleUi() {
      canvas.classList.toggle("is-paused", isPaused);
      toggleBtn.classList.toggle("is-paused", isPaused);
      const label = isPaused ? "Schneefall einschalten" : "Schneefall pausieren";
      toggleBtn.setAttribute("aria-label", label);
      toggleBtn.setAttribute("title", label);
    }
    syncToggleUi();

    // Harmonized Flieder & Altrosa + crisp white star sprites (5 varied styles)
    const PALETTE = [
      "#938bc2",
      "#7d75b5",
      "#b5aedc",
      "#ce9cb5",
      "#be84a1",
      "#ddb4c8",
    ];
    const SPRITE_SIZE = 80;
    const HALF = SPRITE_SIZE / 2;
    const SPRITE_STYLES = 5;
    const isWhiteStyle = (style) => style === 2 || style === 4;

    function drawStarPolygon(g, points, outerR, innerR) {
      g.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (i * Math.PI) / points - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    }

    function drawHexagon(g, radius) {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        const x = Math.cos(a) * radius;
        const y = Math.sin(a) * radius;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
    }

    function drawWhiteOutlinedStar(g, points, outerR, innerR, lineWidth) {
      g.miterLimit = 6;
      drawStarPolygon(g, points, outerR, innerR);

      g.save();
      g.shadowColor = "rgba(114, 108, 168, 0.24)";
      g.shadowBlur = 5;
      g.shadowOffsetY = 1;
      g.fillStyle = "#ffffff";
      g.fill();
      g.restore();

      g.shadowColor = "transparent";
      g.lineWidth = lineWidth;
      g.stroke();
    }

    function createCrystalSprite(style, color) {
      const off = document.createElement("canvas");
      off.width = SPRITE_SIZE;
      off.height = SPRITE_SIZE;
      const g = off.getContext("2d");
      if (!g) return off;

      g.translate(HALF, HALF);
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineCap = "butt";
      g.lineJoin = "miter";
      g.miterLimit = 4;

      if (style === 0) {
        // Style 0: Zackiger 6-Arm-Schneekristall (Flieder/Altrosa)
        const r = HALF * 0.78;
        g.lineWidth = 2.1;
        for (let i = 0; i < 6; i++) {
          g.save();
          g.rotate((i * Math.PI) / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -r);
          g.stroke();

          const yBase = r * 0.52;
          const span = r * 0.24;
          g.lineWidth = 1.85;
          g.beginPath();
          g.moveTo(-span, -(yBase + span * 0.92));
          g.lineTo(0, -yBase);
          g.lineTo(span, -(yBase + span * 0.92));
          g.stroke();
          g.restore();
        }
      } else if (style === 1) {
        // Style 1: Geometrischer 6-Zacken-Stern mit innerem Sechseck (Flieder/Altrosa)
        drawStarPolygon(g, 6, HALF * 0.78, HALF * 0.3);
        g.lineWidth = 2.0;
        g.stroke();
        g.lineWidth = 1.5;
        drawHexagon(g, HALF * 0.16);
        g.stroke();
      } else if (style === 2) {
        // Style 2: Weißer 5-Zacken-Stern mit Flieder-/Altrosa-Kontur
        const outerR = HALF * 0.72;
        drawWhiteOutlinedStar(g, 5, outerR, outerR * 0.4, 2.0);
      } else if (style === 3) {
        // Style 3: 8-Zacken-Polarstern / Weihnachtsstern (Flieder/Altrosa)
        const outerR = HALF * 0.8;
        const midR = HALF * 0.5;
        const innerR = HALF * 0.2;
        g.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8 - Math.PI / 2;
          const r = i % 4 === 0 ? outerR : i % 4 === 2 ? midR : innerR;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.closePath();
        g.lineWidth = 1.9;
        g.stroke();
      } else {
        // Style 4: Weißer 4-Zacken-Funkelstern mit Flieder-/Altrosa-Kontur
        drawWhiteOutlinedStar(g, 4, HALF * 0.76, HALF * 0.24, 1.9);
      }

      return off;
    }

    const sprites = Array.from({ length: SPRITE_STYLES }, (_, style) =>
      PALETTE.map((color) => createCrystalSprite(style, color))
    );

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();

    function rand(min, max) {
      return min + Math.random() * (max - min);
    }

    function pickLayer() {
      const r = Math.random();
      if (r < 0.35) return 0;
      if (r < 0.8) return 1;
      return 2;
    }

    // Dynamic Text-Safe Breathing Zone: hide flakes gently behind text blocks, keep crisp in margins/whitespace
    const TEXT_ZONE_SELECTOR =
      "main p, main h1, main h2, main h3, main h4, main ul, main ol, main blockquote, main .eyebrow";
    const ZONE_FEATHER = 38;
    let textZones = [];
    let zoneMeasureRaf = 0;

    function measureTextZones() {
      zoneMeasureRaf = 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const next = [];
      const nodes = document.querySelectorAll(TEXT_ZONE_SELECTOR);
      for (let i = 0; i < nodes.length; i++) {
        const rect = nodes[i].getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) continue;
        next.push({
          left: rect.left - 12,
          right: rect.right + 12,
          top: rect.top + scrollY - 8,
          bottom: rect.bottom + scrollY + 8,
        });
      }
      textZones = next;
    }

    function scheduleZoneMeasure() {
      if (zoneMeasureRaf) return;
      zoneMeasureRaf = requestAnimationFrame(measureTextZones);
    }

    function textZoneVisibility(x, docY) {
      let minDist = ZONE_FEATHER;
      for (let i = 0; i < textZones.length; i++) {
        const z = textZones[i];
        const dx = x < z.left ? z.left - x : x > z.right ? x - z.right : 0;
        const dy = docY < z.top ? z.top - docY : docY > z.bottom ? docY - z.bottom : 0;
        if (dx === 0 && dy === 0) return 0;
        if (dx >= minDist || dy >= minDist) continue;
        const d = Math.hypot(dx, dy);
        if (d < minDist) minDist = d;
      }
      if (minDist >= ZONE_FEATHER) return 1;
      const t = minDist / ZONE_FEATHER;
      return t * t * (3 - 2 * t);
    }

    measureTextZones();
    requestAnimationFrame(measureTextZones);
    window.addEventListener("load", scheduleZoneMeasure, { passive: true });
    document.fonts?.ready?.then?.(scheduleZoneMeasure);
    document.addEventListener("toggle", scheduleZoneMeasure, true);
    const mainEl = document.querySelector("main");
    if (mainEl && "ResizeObserver" in window) {
      new ResizeObserver(scheduleZoneMeasure).observe(mainEl);
    }

    function createFlake(spawnInView) {
      const layer = pickLayer();
      const style = Math.floor(Math.random() * SPRITE_STYLES);
      const colorIdx = Math.floor(Math.random() * PALETTE.length);

      let size;
      let speed;
      let alpha;
      let rotSpeed;
      if (layer === 0) {
        size = rand(16, 20);
        speed = rand(12, 18) * speedScale;
        alpha = rand(0.26, 0.36);
        rotSpeed = rand(-0.18, 0.18) * speedScale;
      } else if (layer === 1) {
        size = rand(20, 26);
        speed = rand(18, 26) * speedScale;
        alpha = rand(0.3, 0.42);
        rotSpeed = rand(-0.28, 0.28) * speedScale;
      } else {
        size = rand(26, 33);
        speed = rand(24, 33) * speedScale;
        alpha = rand(0.3, 0.42);
        rotSpeed = rand(-0.35, 0.35) * speedScale;
      }

      const x = rand(-20, vw + 20);
      const y = spawnInView ? rand(-20, vh + 20) : rand(-60, -size);
      const scrollY = window.scrollY || window.pageYOffset || 0;

      return {
        layer,
        style,
        colorIdx,
        size,
        speed,
        alpha,
        x,
        y,
        vx: 0,
        vy: 0,
        swayAmp: rand(8, 22) * swayScale,
        swayFreq: rand(0.35, 0.75),
        phase: rand(0, Math.PI * 2),
        angle: rand(0, Math.PI * 2),
        rotSpeed,
        spinBoost: 0,
        vis: textZoneVisibility(x, y + scrollY),
      };
    }

    function targetFlakeCount() {
      return Math.round(Math.min(32, Math.max(14, vw / 44)) * countScale);
    }

    const flakes = [];
    const burstFlakes = [];
    const MAX_BURST = 30;

    function syncFlakeCount() {
      const target = targetFlakeCount();
      while (flakes.length < target) flakes.push(createFlake(true));
      if (flakes.length > target) flakes.length = target;
    }
    syncFlakeCount();

    // Smooth pointer breeze tracking
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    let lastPtrX = 0;
    let lastPtrY = 0;
    let lastPtrTime = 0;

    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        const nowTs = performance.now();
        if (pointer.active) {
          const dtMs = Math.max(8, nowTs - lastPtrTime);
          const rawVx = ((event.clientX - lastPtrX) / dtMs) * 16;
          const rawVy = ((event.clientY - lastPtrY) / dtMs) * 16;
          pointer.vx = Math.max(-28, Math.min(28, pointer.vx * 0.5 + rawVx * 0.5));
          pointer.vy = Math.max(-28, Math.min(28, pointer.vy * 0.5 + rawVy * 0.5));
        }
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = true;
        lastPtrX = event.clientX;
        lastPtrY = event.clientY;
        lastPtrTime = nowTs;
      },
      { passive: true }
    );

    // Playful "Wunsch-Flocken" bloom when clicking empty background
    window.addEventListener(
      "pointerdown",
      (event) => {
        if (isPaused || event.button > 0) return;
        const target = event.target;
        if (
          target?.closest?.(
            "a, button, input, textarea, select, label, summary, details, [role='button'], [data-map-card], .card, .hero-frame, .glass-bar, .notice-box, .winter-snow-toggle, .back-to-top"
          )
        ) {
          return;
        }
        const originX = event.clientX;
        const originY = event.clientY;
        for (let i = 0; i < 5; i++) {
          if (burstFlakes.length >= MAX_BURST) burstFlakes.shift();
          const angle = (Math.PI * 2 * i) / 5 + rand(-0.35, 0.35);
          const speed = rand(26, 56);
          burstFlakes.push({
            style: Math.floor(Math.random() * SPRITE_STYLES),
            colorIdx: Math.floor(Math.random() * PALETTE.length),
            size: rand(15, 22),
            x: originX,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 18,
            angle: rand(0, Math.PI * 2),
            rotSpeed: rand(-1.6, 1.6),
            life: 0,
            maxLife: rand(2.4, 3.1),
            alpha: rand(0.45, 0.62),
          });
        }
      },
      { passive: true }
    );

    // Gentle scroll parallax
    let lastScrollY = window.scrollY || window.pageYOffset || 0;
    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY || window.pageYOffset || 0;
        const delta = y - lastScrollY;
        lastScrollY = y;
        if (isPaused || Math.abs(delta) > 400) return;
        for (const f of flakes) {
          f.y -= delta * (0.05 + f.layer * 0.07);
          if (f.y < -f.size * 2) f.y += vh + f.size * 3;
          else if (f.y > vh + f.size * 2) f.y -= vh + f.size * 3;
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "resize",
      () => {
        resizeCanvas();
        syncFlakeCount();
        scheduleZoneMeasure();
      },
      { passive: true }
    );

    let rafId = 0;
    let lastFrameTime = 0;
    let elapsed = 0;

    function tick(nowTs) {
      rafId = 0;
      if (isPaused || document.hidden) return;

      const dt = lastFrameTime ? Math.min(0.05, (nowTs - lastFrameTime) / 1000) : 0.016;
      lastFrameTime = nowTs;
      elapsed += dt;

      // Decay pointer velocity when idle
      pointer.vx *= Math.pow(0.05, dt);
      pointer.vy *= Math.pow(0.05, dt);

      ctx.clearRect(0, 0, vw, vh);

      const currentScrollY = window.scrollY || window.pageYOffset || 0;
      const breezeRadius = 140;
      const breezeRadiusSq = breezeRadius * breezeRadius;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (pointer.active) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < breezeRadiusSq && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / breezeRadius;
            const push = falloff * (0.65 + f.layer * 0.25);
            f.vx += (pointer.vx * 1.4 + (dx / dist) * 18) * push * dt;
            f.vy += (pointer.vy * 0.9 - 14) * push * dt;
            f.spinBoost = Math.min(1.4, f.spinBoost + falloff * 0.9 * dt);
          }
        }

        // Viscous damping back to calm descent
        const damp = Math.pow(0.18, dt);
        f.vx *= damp;
        f.vy *= damp;
        f.spinBoost *= Math.pow(0.25, dt);

        const sway = Math.cos(elapsed * f.swayFreq + f.phase) * f.swayAmp;
        f.x += (sway + f.vx) * dt;
        f.y += (f.speed + f.vy) * dt;
        f.angle += (f.rotSpeed + f.spinBoost) * dt;

        if (f.y > vh + f.size * 1.5) {
          f.y = -f.size * 1.5;
          f.x = rand(-20, vw + 20);
          f.vx = 0;
          f.vy = 0;
          f.vis = textZoneVisibility(f.x, f.y + currentScrollY);
        }
        if (f.x < -40) f.x = vw + 35;
        else if (f.x > vw + 40) f.x = -35;

        const targetVis = textZoneVisibility(f.x, f.y + currentScrollY);
        f.vis += (targetVis - f.vis) * Math.min(1, dt * 8);
        if (f.vis < 0.01) continue;

        const sprite = sprites[f.style][f.colorIdx];
        const baseAlpha = isWhiteStyle(f.style) ? Math.min(0.92, f.alpha * 2.1) : f.alpha;

        ctx.save();
        ctx.globalAlpha = baseAlpha * f.vis;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }

      // Draw & update temporary "Wunsch-Flocken" blooms
      for (let i = burstFlakes.length - 1; i >= 0; i--) {
        const b = burstFlakes[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          burstFlakes.splice(i, 1);
          continue;
        }
        const progress = b.life / b.maxLife;
        b.vx *= Math.pow(0.22, dt);
        b.vy = b.vy * Math.pow(0.28, dt) + 22 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.rotSpeed * dt;

        const fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        const sprite = sprites[b.style][b.colorIdx];
        const burstAlpha = isWhiteStyle(b.style) ? Math.min(0.95, b.alpha * 1.45) : b.alpha;
        ctx.save();
        ctx.globalAlpha = burstAlpha * Math.max(0, fade);
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        ctx.drawImage(sprite, -b.size / 2, -b.size / 2, b.size, b.size);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (isPaused || document.hidden || rafId) return;
      lastFrameTime = 0;
      rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    toggleBtn.addEventListener("click", () => {
      isPaused = !isPaused;
      syncToggleUi();
      if (isPaused) {
        stopLoop();
        burstFlakes.length = 0;
        ctx.clearRect(0, 0, vw, vh);
      } else {
        startLoop();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (!isPaused) startLoop();
    });

    if (!isPaused) startLoop();
  })();
})();
