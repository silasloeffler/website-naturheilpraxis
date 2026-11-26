(function () {
  const MAIL = "info@praxis-lindenmayer.de";
  const IS_EMBED = new URLSearchParams(window.location.search).get("embed") === "1";
  if (IS_EMBED) {
    document.documentElement.classList.add("is-embed");
  }

  function el(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function leer(wert) {
    if (Array.isArray(wert)) return wert.length === 0;
    if (wert && typeof wert === "object") return Object.keys(wert).length === 0;
    return String(wert ?? "").trim() === "";
  }

  function wertLesen(feld, box) {
    if (feld.art === "mehrfach") {
      return [...box.querySelectorAll(`input[name="${feld.id}"]:checked`)].map((n) => n.value);
    }
    if (feld.art === "auswahl") {
      const n = box.querySelector(`input[name="${feld.id}"]:checked`);
      return n ? n.value : "";
    }
    if (feld.art === "jaNein") {
      const row = box.querySelector(".jn-single");
      return (row && row.dataset.wert) || "";
    }
    if (feld.art === "jaNeinGruppe" || feld.art === "matrix") {
      const out = {};
      box.querySelectorAll("[data-zeile]").forEach((row) => {
        if (row.dataset.wert) out[row.dataset.zeile] = row.dataset.wert;
      });
      return out;
    }
    if (feld.art === "checks") {
      const out = {};
      box.querySelectorAll("[data-opt]").forEach((row) => {
        const on = row.querySelector('input[type="checkbox"]').checked;
        const extra = row.querySelector(".extra");
        if (on) out[row.dataset.opt] = extra ? extra.value : "ja";
      });
      return out;
    }
    if (feld.art === "familie") {
      const out = {};
      box.querySelectorAll("[data-zeile]").forEach((row) => {
        const gewaehlt = [...row.querySelectorAll(".cell.an")].map((p) => p.dataset.val);
        if (gewaehlt.length) out[row.dataset.zeile] = gewaehlt;
      });
      return out;
    }
    if (feld.art === "zeilen") {
      return [...box.querySelectorAll(".zeile")].map((row) => {
        const obj = {};
        row.querySelectorAll("[data-col]").forEach((inp) => {
          obj[inp.dataset.col] = inp.value;
        });
        return obj;
      }).filter((obj) => Object.values(obj).some((v) => String(v).trim()));
    }
    const inp = box.querySelector(`[name="${feld.id}"]`);
    return inp ? inp.value : "";
  }

  function wertSetzen(feld, box, wert) {
    if (wert == null || wert === "") return;
    if (feld.art === "mehrfach") {
      box.querySelectorAll(`input[name="${feld.id}"]`).forEach((n) => {
        n.checked = wert.includes(n.value);
      });
    } else if (feld.art === "auswahl") {
      const n = box.querySelector(`input[name="${feld.id}"][value="${CSS.escape(String(wert))}"]`);
      if (n) n.checked = true;
    } else if (feld.art === "jaNein") {
      const row = box.querySelector(".jn-single");
      if (row) setChip(row, wert);
    } else if (feld.art === "jaNeinGruppe" || feld.art === "matrix") {
      Object.entries(wert).forEach(([k, v]) => {
        const row = box.querySelector(`[data-zeile="${CSS.escape(k)}"]`);
        if (row) setChip(row, v);
      });
    } else if (feld.art === "checks") {
      Object.entries(wert).forEach(([k, v]) => {
        const row = box.querySelector(`[data-opt="${CSS.escape(k)}"]`);
        if (!row) return;
        row.querySelector('input[type="checkbox"]').checked = true;
        const extra = row.querySelector(".extra");
        if (extra && v !== "ja") extra.value = v;
      });
    } else if (feld.art === "familie") {
      Object.entries(wert).forEach(([k, arr]) => {
        const row = box.querySelector(`[data-zeile="${CSS.escape(k)}"]`);
        if (!row) return;
        row.querySelectorAll(".cell").forEach((p) => {
          p.classList.toggle("an", arr.includes(p.dataset.val));
        });
      });
    } else if (feld.art === "zeilen") {
      const wrap = box.querySelector(".zeilen");
      wrap.innerHTML = "";
      (wert.length ? wert : [{}]).forEach((obj) => wrap.append(zeileHtml(feld, obj)));
    } else {
      const inp = box.querySelector(`[name="${feld.id}"]`);
      if (inp) inp.value = wert;
    }
  }

  function setChip(row, wert) {
    row.dataset.wert = wert;
    row.querySelectorAll(".chip, .pill").forEach((b) => {
      b.classList.toggle("an", b.dataset.val === wert);
    });
  }

  function bindChips(root) {
    root.querySelectorAll("[data-zeile], .jn-single").forEach((row) => {
      row.querySelectorAll(".chip, .pill, .cell").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (row.classList.contains("familie-row")) {
            btn.classList.toggle("an");
            return;
          }
          setChip(row, row.dataset.wert === btn.dataset.val ? "" : btn.dataset.val);
        });
      });
    });
  }

  function zeileHtml(feld, werte) {
    const row = el(`<div class="zeile"><div class="zeile-grid ${feld.klasse || ""}"></div></div>`);
    const grid = row.firstElementChild;
    feld.spalten.forEach((col) => {
      grid.append(el(`<label>${esc(col.label)}<input data-col="${esc(col.id)}" type="text" value="${esc(werte[col.id] || "")}" /></label>`));
    });
    return row;
  }

  function feldHtml(feld) {
    const stern = feld.pflicht ? ' <span class="pflicht">*</span>' : "";
    const hint = feld.hinweis ? `<span class="klein">${esc(feld.hinweis)}</span>` : "";
    let inner = "";

    if (["text", "email", "telefon", "datum", "zahl"].includes(feld.art)) {
      const typ = { text: "text", email: "email", telefon: "tel", datum: "date", zahl: "number" }[feld.art];
      inner = `<input name="${feld.id}" id="${feld.id}" type="${typ}" ${feld.schritt ? `step="${feld.schritt}"` : ""} ${feld.min != null ? `min="${feld.min}"` : ""} />`;
    } else if (feld.art === "langtext") {
      inner = `<textarea name="${feld.id}" id="${feld.id}"></textarea>`;
    } else if (feld.art === "auswahl") {
      inner = `<div class="optionen">${feld.optionen.map((o) =>
        `<label class="option"><input type="radio" name="${feld.id}" value="${esc(o)}" /><span>${esc(o)}</span></label>`
      ).join("")}</div>`;
    } else if (feld.art === "mehrfach") {
      inner = `<div class="optionen">${feld.optionen.map((o) =>
        `<label class="option"><input type="checkbox" name="${feld.id}" value="${esc(o)}" /><span>${esc(o)}</span></label>`
      ).join("")}</div>`;
    } else if (feld.art === "jaNein") {
      inner = `<div class="jn-single" data-id="${feld.id}">
        <div class="jn-btns">
          <button type="button" class="chip" data-val="Ja">Ja</button>
          <button type="button" class="chip" data-val="Nein">Nein</button>
        </div>
      </div>`;
    } else if (feld.art === "jaNeinGruppe") {
      inner = feld.zeilen.map((z) =>
        `<div class="jn" data-zeile="${esc(z)}">
          <div class="frage">${esc(z)}</div>
          <div class="jn-btns">
            <button type="button" class="chip" data-val="Ja">Ja</button>
            <button type="button" class="chip" data-val="Nein">Nein</button>
          </div>
        </div>`
      ).join("");
    } else if (feld.art === "matrix") {
      inner = feld.zeilen.map((z) =>
        `<div class="matrix-row" data-zeile="${esc(z)}">
          <div class="frage">${esc(z)}</div>
          <div class="pills">${feld.spalten.map((s) =>
            `<button type="button" class="pill" data-val="${esc(s)}">${esc(s)}</button>`
          ).join("")}</div>
        </div>`
      ).join("");
    } else if (feld.art === "checks") {
      inner = `<div class="grid-check">${feld.optionen.map((o) =>
        `<div class="grid-item" data-opt="${esc(o.id)}">
          <label><input type="checkbox" /> <span>${esc(o.label)}</span></label>
          ${o.extra ? `<div class="seit"><input class="extra" type="text" placeholder="${esc(o.extra)}" /></div>` : ""}
        </div>`
      ).join("")}</div>`;
    } else if (feld.art === "familie") {
      inner = `<div class="familie">
        <div class="familie-head"><span></span>${feld.spalten.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
        ${feld.zeilen.map((z) =>
          `<div class="familie-row" data-zeile="${esc(z)}">
            <span class="fz">${esc(z)}</span>
            ${feld.spalten.map((s) => `<button type="button" class="cell" data-val="${esc(s)}" aria-label="${esc(z)} – ${esc(s)}"></button>`).join("")}
          </div>`
        ).join("")}
      </div>`;
    } else if (feld.art === "zeilen") {
      inner = `<div class="zeilen"></div><button type="button" class="btn-sekundaer add-row" style="margin-top:10px">Weitere Zeile</button>`;
    }

    return `<div class="feld" data-id="${esc(feld.id)}" data-art="${esc(feld.art)}">
      <label class="frage" for="${esc(feld.id)}">${esc(feld.frage)}${stern}</label>
      ${hint}${inner}
      <div class="fehler">Diese Angabe fehlt noch.</div>
    </div>`;
  }

  function anzeige(feld, wert) {
    if (leer(wert)) return "—";
    if (feld.art === "datum" && /^\d{4}-\d{2}-\d{2}$/.test(wert)) {
      const [y, m, d] = wert.split("-");
      return `${d}.${m}.${y}`;
    }
    if (Array.isArray(wert)) return wert.join(", ");
    if (typeof wert === "object") {
      return Object.entries(wert).map(([k, v]) =>
        Array.isArray(v) ? `${k}: ${v.join(", ")}` : `${k}: ${v}`
      ).join("\n");
    }
    return String(wert);
  }

  function textBauen(cfg, abschnitte, antworten) {
    const z = [cfg.titel, cfg.praxisName, ""];
    abschnitte.forEach((abs) => {
      z.push("— " + abs.titel);
      abs.felder.forEach((feld) => {
        z.push(feld.frage);
        z.push(anzeige(feld, antworten[feld.id]));
        z.push("");
      });
    });
    return z.join("\n");
  }

  function summaryHtml(cfg, abschnitte, antworten) {
    let h = `<div class="doc"><div class="doc-head"><div class="doc-title">${esc(cfg.titel)}</div><div class="doc-sub">${esc(cfg.praxisName)}</div></div>`;
    abschnitte.forEach((abs) => {
      h += `<h3>${esc(abs.titel)}</h3>`;
      abs.felder.forEach((feld) => {
        const a = anzeige(feld, antworten[feld.id]);
        const val = a === "—" ? `<span class="leer">—</span>` : esc(a).replace(/\n/g, "<br>");
        h += `<div class="qa"><div class="q">${esc(feld.frage)}</div><div class="a">${val}</div></div>`;
      });
    });
    return h + "</div>";
  }

  function pdfBytes(cfg, sections, answers, blank) {
    const oct = {
      "ä": "344", "ö": "366", "ü": "374", "Ä": "304", "Ö": "326", "Ü": "334", "ß": "337",
      "–": "226", "—": "227", "„": "204", "“": "223", "”": "224", "’": "222", "‚": "202",
      "•": "225", "·": "267", "°": "260", "é": "351", "è": "350", "€": "200",
      "…": "205", "×": "327", "‘": "221", "»": "273", "«": "253"
    };
    const escPdf = (s) => {
      let o = "";
      for (const ch of String(s)) {
        const c = ch.charCodeAt(0);
        if (ch === "\\") o += "\\\\";
        else if (ch === "(") o += "\\(";
        else if (ch === ")") o += "\\)";
        else if (c >= 32 && c < 127) o += ch;
        else if (oct[ch]) o += "\\" + oct[ch];
        else if (c < 32) o += " ";
        else o += "?";
      }
      return o;
    };

    const W = 595, H = 842, M = 46, TOP = 798, BOTTOM = 54;
    const CW = W - 2 * M;
    const C = {
      lilac: [0.49, 0.49, 0.72],
      rose: [0.81, 0.61, 0.71],
      nein: [0.85, 0.56, 0.59],
      ink: [0.27, 0.25, 0.29],
      muted: [0.54, 0.51, 0.56],
      head: [0.46, 0.46, 0.68],
      rule: [0.85, 0.85, 0.92],
      box: [0.80, 0.80, 0.90],
      white: [1, 1, 1]
    };
    const pages = [];
    let ops = [];
    let y = TOP;
    let jnKopfDa = false, jnZuletzt = false;
    const flush = () => { pages.push(ops); ops = []; y = TOP; jnKopfDa = false; jnZuletzt = false; };
    // Echte Zeichenbreiten der PDF-Standardschriften (Helvetica / Helvetica-Bold, 1/1000 em)
    // für ASCII 32–126. So stimmen Abstände vor Ausfülllinien exakt.
    const HV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
      556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
      667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
      278,278,278,469,556,333,
      556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,
      334,260,334,584];
    const HB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
      556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,
      722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
      333,278,333,584,556,333,
      556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,
      389,280,389,584];
    const BASIS = { "ä": "a", "ö": "o", "ü": "u", "Ä": "A", "Ö": "O", "Ü": "U", "é": "e", "è": "e" };
    const EXTRA = {
      "ß": [611, 611], "–": [556, 556], "—": [1000, 1000], "„": [333, 500], "“": [333, 500], "”": [333, 500],
      "’": [222, 278], "‚": [222, 278], "‘": [222, 278], "•": [350, 350], "·": [278, 278], "°": [400, 400],
      "€": [556, 556], "…": [1000, 1000], "×": [584, 584], "»": [556, 556], "«": [556, 556]
    };
    const charW = (ch, bold) => {
      if (BASIS[ch]) ch = BASIS[ch];
      const c = ch.charCodeAt(0);
      if (c >= 32 && c <= 126) return (bold ? HB : HV)[c - 32] / 1000;
      if (EXTRA[ch]) return EXTRA[ch][bold ? 1 : 0] / 1000;
      return 0.556;
    };
    const cw = (size, bold) => size * (bold ? 0.52 : 0.48);
    const tw = (s, size, bold) => {
      let w = 0;
      const str = String(s);
      for (let i = 0; i < str.length; i++) w += charW(str[i], bold) * size;
      return w;
    };
    const wrap = (str, size, bold, maxw) => {
      const out = [];
      String(str).split("\n").forEach((seg) => {
        // Abkürzungen wie „z. B." oder „o. Ä." nie am Zeilenende auseinanderreißen
        const words = [];
        seg.split(/\s+/).forEach((w) => {
          const vor = words[words.length - 1];
          if (vor && /^[(„"']?[A-Za-zÄÖÜäöü]\.$/.test(vor)) words[words.length - 1] = vor + " " + w;
          else words.push(w);
        });
        let cur = "";
        words.forEach((w) => {
          const cand = cur ? cur + " " + w : w;
          if (tw(cand, size, bold) > maxw && cur) {
            out.push(cur);
            cur = w;
          } else {
            cur = cand;
          }
        });
        if (cur) out.push(cur);
      });
      return out.length ? out : [""];
    };
    const wrapN = (str, size, bold, maxw, maxLines) => {
      const ls = wrap(str, size, bold, maxw);
      return ls.length <= maxLines ? ls : ls.slice(0, maxLines);
    };
    const need = (h) => { if (y - h < BOTTOM) { flush(); return true; } return false; };

    const text = (str, x, yy, size, bold, color) => ops.push({ t: str, x, y: yy, size, bold, color });
    const textC = (str, cx, colw, yy, size, bold, color) => text(str, cx + (colw - tw(str, size, bold)) / 2, yy, size, bold, color);
    const fill = (x, yy, w, h, color) => ops.push({ f: [x, yy, w, h], color });
    const strokeRect = (x, yy, w, h, color, lw) => ops.push({ s: [x, yy, w, h], color, lw });
    const line = (x1, y1, x2, y2, color, lw) => ops.push({ l: [x1, y1, x2, y2], color, lw });

    const tick = (x, by, w, h, color) => {
      const lw = Math.max(1.1, w * 0.14);
      line(x + w * 0.22, by + h * 0.50, x + w * 0.42, by + h * 0.30, color, lw);
      line(x + w * 0.42, by + h * 0.30, x + w * 0.76, by + h * 0.72, color, lw);
    };
    const markBox = (x, by, w, h, on, color) => {
      if (on) { fill(x, by, w, h, color); tick(x, by, w, h, C.white); }
      else strokeRect(x, by, w, h, C.box, 0.7);
    };
    const pill = (x, by, w, h, label, on, color) => {
      if (on) { fill(x, by, w, h, color); textC(label, x, w, by + h / 2 - 3.2, 8.5, true, C.white); }
      else { strokeRect(x, by, w, h, C.box, 0.7); textC(label, x, w, by + h / 2 - 3.2, 8.5, false, C.muted); }
    };

    // Kopf
    const heute = new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" });
    text(cfg.titel, M, y, 16, true, C.lilac); y -= 20;
    text(cfg.praxisName, M, y, 10, false, C.rose); y -= 14;
    if (cfg.untertitel) {
      wrap(cfg.untertitel, 9, false, CW).forEach((l) => { text(l, M, y, 9, false, C.muted); y -= 12; });
      y -= 3;
    }
    if (!blank) { text("Ausgefüllt am " + heute, M, y, 9, false, C.muted); y -= 8; }
    else y -= 2;
    line(M, y, W - M, y, C.rule, 0.8); y -= 15;

    // Alle Antwortbeschriftungen (Spaltenköpfe, Optionen, Ja/Nein) sehen gleich aus:
    // klein, nicht fett, Flieder. Gewählte Antworten werden dunkel und fett.
    const LBL = 8.5;
    const lblFarbe = (on) => (on ? C.ink : C.head);

    const sectionHead = (t) => {
      jnEnde();
      need(95);
      y -= 2;
      text(t, M, y, 11.5, true, C.lilac); y -= 6;
      line(M, y, W - M, y, C.rule, 0.9); y -= 12;
    };

    const flow = (str, size, bold, color, indent, gap) => {
      indent = indent || 0;
      wrap(str, size, bold, CW - indent).forEach((ln) => {
        need(size * 1.3);
        text(ln, M + indent, y, size, bold, color); y -= size * 1.3;
      });
      y -= gap || 0;
    };

    const BOX = 12;

    // Ja/Nein steht überall in denselben zwei Spalten. Der Spaltenkopf wird nur
    // einmal je Abschnitt bzw. Seite gezeichnet, nicht vor jeder einzelnen Frage.
    const JN_AW = 46, JN_GAP = 8;
    const jnNeinX = W - M - JN_AW, jnJaX = jnNeinX - JN_GAP - JN_AW, jnQw = jnJaX - M - 12;

    const jnCols = (yy) => {
      textC("Ja", jnJaX, JN_AW, yy, LBL, false, C.head);
      textC("Nein", jnNeinX, JN_AW, yy, LBL, false, C.head);
    };
    const jnKopf = () => {
      need(18);
      jnCols(y); y -= 6;
      line(M, y, W - M, y, C.rule, 0.8); y -= 12;
      jnKopfDa = true;
    };
    const jnZeile = (label, wert, fett) => {
      const lines = wrap(label, 9, fett, jnQw);
      // Einzelfragen (fett) bekommen denselben Zeilenabstand wie Textzeilen (20 pt)
      const rowH = Math.max(fett ? ZEILE : 15, lines.length * 11 + (fett ? 9 : 3));
      if (need(rowH)) jnKopf();
      let ty = y;
      lines.forEach((l) => { text(l, M, ty, 9, fett, C.ink); ty -= 11; });
      const B = 13;
      markBox(jnJaX + (JN_AW - B) / 2, y - 3, B, B, wert === "Ja", C.lilac);
      markBox(jnNeinX + (JN_AW - B) / 2, y - 3, B, B, wert === "Nein", C.nein);
      y -= rowH;
      jnZuletzt = true;
    };
    // Luft lassen, wenn nach einer Ja/Nein-Zeile etwas anderes kommt. Reine
    // Textfelder („Falls ja: welche?") gehören noch zum Block und beenden ihn nicht.
    function jnLuft() { if (jnZuletzt) { y -= 6; jnZuletzt = false; } }
    // Kategoriewechsel: der Spaltenkopf gilt nicht mehr
    function jnEnde() { jnLuft(); jnKopfDa = false; }
    // Spaltenkopf einmal je Ja/Nein-Block, nicht vor jeder Frage
    const jnStart = () => { if (!jnKopfDa) jnKopf(); };

    // Folgefragen („Falls ja: …", „Wenn nicht täglich: …") werden eingerückt und
    // nicht fett gesetzt, damit die Hauptfragen links klar hervorstehen.
    const ZEILE = 20, SUB_EIN = 16, LUECKE = 46, LUECKE_ABST = 5;
    const istSub = (l) => /^(Falls|Wenn nicht)\b/.test(String(l));

    // Eine Zeile mit Ausfülllücken: Text – Abstand – Linie – Abstand – Text …
    // Die Abstände sind überall gleich, egal wie der Fragetext aussieht.
    const lueckenZeile = (parts, sub) => {
      const bold = !sub;
      need(ZEILE);
      let cx = M + (sub ? SUB_EIN : 0);
      parts.forEach((p, i) => {
        p = p.trim();
        if (p) { text(p, cx, y, 9, bold, C.ink); cx += tw(p, 9, bold); }
        if (i < parts.length - 1) {
          cx += LUECKE_ABST;
          line(cx, y - 2, cx + LUECKE, y - 2, C.box, 0.8);
          cx += LUECKE + LUECKE_ABST;
        }
      });
      y -= ZEILE;
    };

    const renderText = (feld) => {
      const sub = istSub(feld.frage);
      // Folgefragen gehören optisch zur Ja/Nein-Frage darüber – keine Extra-Luft
      if (!sub) jnLuft();
      if (blank) {
        const label = feld.frage;
        const bold = !sub;
        const x0 = M + (sub ? SUB_EIN : 0);
        // Fall 1: Mehrzeiliges Langtextfeld
        if (feld.art === "langtext") {
          const lines = wrap(label, 9, true, CW);
          const numLines = (feld.id === "anliegen" || feld.id === "erwartung") ? 4 : 3;
          need(lines.length * 12 + numLines * 14 + 10);
          lines.forEach((l) => { text(l, M, y, 9, true, C.ink); y -= 12; });
          for (let i = 0; i < numLines; i++) {
            y -= 14;
            line(M, y, W - M, y, C.box, 0.6);
          }
          y -= 14;
          return;
        }

        // Fall 2: Fragen mit Lücken/Ausfüllstellen ("…")
        // z. B. "Grippe...: durchschnittlich … mal pro Jahr", "seit … Jahren rauchfrei..."
        if (/…(?!\))/.test(label)) {
          lueckenZeile(label.split("…"), sub);
          return;
        }

        // Fall 3a: Zahl-Folgefrage ("Falls ja: wie viele Amalgamfüllungen?")
        // → Linie direkt hinter dem Text statt rechts unter den Ja/Nein-Kästchen
        if (feld.art === "zahl" && sub) {
          lueckenZeile([label, ""], true);
          return;
        }

        // Fall 3b: Sonstige Zahlenangaben ("Wochenarbeitszeit in Stunden" usw.)
        if (feld.art === "zahl") {
          const boxW = 60;
          const boxX = W - M - boxW;
          const maxTextW = boxX - M - 12;
          const lines = wrap(label, 9, true, maxTextW);
          const blockH = Math.max(ZEILE, lines.length * 12 + 8);
          need(blockH);
          let ty = y;
          lines.forEach((l) => { text(l, M, ty, 9, true, C.ink); ty -= 12; });
          const lineY = ty + 10;
          line(boxX, lineY, W - M, lineY, C.box, 0.8);
          y -= blockH;
          return;
        }

        // Fall 4: Standard-Textfragen (Name, Anschrift, "Falls ja: welche?" etc.)
        const labelW = tw(label, 9, bold);
        const startX = x0 + labelW + LUECKE_ABST;
        if (startX < W - M - 90) {
          need(ZEILE);
          text(label, x0, y, 9, bold, C.ink);
          line(startX, y - 2, W - M, y - 2, C.box, 0.6);
          y -= ZEILE;
        } else {
          const lines = wrap(label, 9, bold, W - M - x0);
          need(lines.length * 12 + 20);
          lines.forEach((l) => { text(l, x0, y, 9, bold, C.ink); y -= 12; });
          y -= 4;
          line(x0, y, W - M, y, C.box, 0.6);
          y -= 16;
        }
        return;
      }
      flow(feld.frage, 9, !sub, C.ink, sub ? SUB_EIN : 0, 2);
      const a = anzeige(feld, answers[feld.id]);
      flow(a, 9, false, a === "—" ? C.muted : C.ink, (sub ? SUB_EIN : 0) + 16, 6);
    };

    // Optionsliste als Raster. Die Spaltenzahl richtet sich nach der längsten
    // Option, damit kurze Antworten (z. B. „nie oder selten“) in eine Zeile passen.
    const OPT_GAP = 22, OPT_EIN = 18;
    const optionRow = (cells, colW, colGap) => {
      const rowH = Math.max(15, Math.max.apply(null, cells.map((c) => c.lines.length)) * 11 + 3);
      need(rowH);
      cells.forEach((ce) => {
        const x = M + ce.c * (colW + colGap);
        markBox(x, y - 3, BOX, BOX, ce.on, C.lilac);
        let ty = y;
        ce.lines.forEach((l) => { text(l, x + OPT_EIN, ty, LBL, ce.on, lblFarbe(ce.on)); ty -= 11; });
      });
      y -= rowH;
    };

    const optionenGitter = (labels, istAn) => {
      const n = labels.length;
      const breiteste = Math.max.apply(null, labels.map((l) => tw(l, LBL, false)));
      const passend = Math.floor((CW + OPT_GAP) / (OPT_EIN + breiteste + OPT_GAP));
      let cols = Math.max(1, Math.min(4, passend, n));
      const rows = Math.ceil(n / cols);
      cols = Math.ceil(n / rows);
      const colW = (CW - OPT_GAP * (cols - 1)) / cols;
      for (let r = 0; r < rows; r++) {
        const cells = [];
        for (let c = 0; c < cols; c++) {
          const idx = c * rows + r;
          if (idx >= n) continue;
          const on = istAn(idx);
          cells.push({ c, on, lines: wrap(labels[idx], LBL, on, colW - OPT_EIN) });
        }
        optionRow(cells, colW, OPT_GAP);
      }
      y -= 6;
    };

    const renderOptions = (feld, multi) => {
      jnEnde();
      flow(feld.frage, 9, true, C.ink, 0, 4);
      const val = answers[feld.id];
      const items = feld.optionen;
      optionenGitter(items, (i) =>
        multi ? (Array.isArray(val) && val.includes(items[i])) : (val === items[i])
      );
    };

    const renderChecks = (feld) => {
      jnEnde();
      flow(feld.frage, 9, true, C.ink, 0, 4);
      const val = answers[feld.id] || {};
      const items = feld.optionen;
      if (blank) {
        optionenGitter(items.map((o) => o.label), () => false);
        return;
      }
      items.forEach((o) => {
        const on = !!val[o.id];
        const label = o.label + (on && val[o.id] !== "ja" ? "   –   " + val[o.id] : "");
        const lines = wrap(label, LBL, on, CW - OPT_EIN);
        const rowH = Math.max(14, lines.length * 11 + 3);
        need(rowH);
        markBox(M, y - 3, BOX, BOX, on, C.lilac);
        let ty = y;
        lines.forEach((l) => { text(l, M + OPT_EIN, ty, LBL, on, lblFarbe(on)); ty -= 11; });
        y -= rowH;
      });
      y -= 6;
    };

    const renderJNSingle = (feld) => {
      jnStart();
      jnZeile(feld.frage, answers[feld.id] || "", true);
    };

    const renderJNGroup = (feld, title) => {
      const val = answers[feld.id] || {};
      if (title) {
        // Ja/Nein auf gleicher Höhe wie die Überschrift, keine Extra-Leerzeile
        need(30); y -= 2;
        text(title, M, y, 11.5, true, C.lilac);
        jnCols(y);
        y -= 6; line(M, y, W - M, y, C.rule, 0.9); y -= 12;
        jnKopfDa = true;
      } else jnStart();
      feld.zeilen.forEach((z) => jnZeile(z, val[z] || "", false));
    };

    const renderGrid = (feld) => {
      jnEnde();
      const multi = feld.art === "familie";
      const cols = feld.spalten;
      const n = cols.length;
      const qw = feld.art === "familie" ? 210 : 200;
      const colX0 = M + qw + 8;
      const colW = (W - M - colX0) / n;
      const header = () => {
        need(28);
        // Mehrzeilige Spaltenköpfe: Zeilen untereinander linksbündig (damit
        // „deutliche" und „Probleme" auf gleicher Kante stehen), der ganze Block
        // mittig in der Spalte, alle Spalten unten bündig.
        const koepfe = cols.map((s) => wrapN(s, LBL, false, colW - 3, 2));
        const maxLines = Math.max.apply(null, koepfe.map((ls) => ls.length));
        koepfe.forEach((ls, i) => {
          const breit = Math.max.apply(null, ls.map((l) => tw(l, LBL, false)));
          const lx = colX0 + i * colW + (colW - breit) / 2;
          const versatz = maxLines - ls.length;
          ls.forEach((hl, k) => text(hl, lx, y - (k + versatz) * 9, LBL, false, C.head));
        });
        y -= (maxLines - 1) * 9 + 5;
        line(M, y, W - M, y, C.rule, 0.8); y -= 13;
      };
      flow(feld.frage, 9, true, C.ink, 0, 3);
      header();
      feld.zeilen.forEach((z) => {
        const v = val(feld, z);
        const lines = wrap(z, 9, false, qw);
        const rowH = Math.max(15, lines.length * 11 + 3);
        if (need(rowH)) header();
        let ty = y;
        lines.forEach((l) => { text(l, M, ty, 9, false, C.ink); ty -= 11; });
        cols.forEach((c, i) => {
          const cx = colX0 + i * colW;
          const on = multi ? v.includes(c) : v === c;
          const B = 13;
          markBox(cx + (colW - B) / 2, y - 3, B, B, on, C.lilac);
        });
        y -= rowH;
      });
      y -= 6;
      function val(f, z) {
        const stored = answers[f.id] || {};
        return multi ? (stored[z] || []) : (stored[z] || "");
      }
    };

    const renderMeds = (feld) => {
      jnEnde();
      flow(feld.frage, 9, true, C.ink, 0, 3);
      const cols = feld.spalten, n = cols.length;
      const w0 = CW * 0.34, rest = (CW - w0) / (n - 1);
      const colX = (i) => (i === 0 ? M : M + w0 + (i - 1) * rest);
      const header = () => {
        need(16);
        cols.forEach((c, i) => text(c.label, colX(i) + 2, y, LBL, false, C.head));
        y -= 4;
        line(M, y, W - M, y, C.rule, 0.7); y -= 9;
      };
      header();
      const data = answers[feld.id] || [];
      if (!data.length) {
        if (blank) {
          for (let i = 0; i < 4; i++) { need(16); y -= 13; line(M, y, W - M, y, C.box, 0.4); }
          y -= 16;
          return;
        }
        need(14); text("—", M + 2, y, 9, false, C.muted); y -= 16; return;
      }
      data.forEach((entry) => {
        const nameLines = wrap(entry[cols[0].id] || "", 8.5, false, w0 - 4);
        const rowH = Math.max(14, nameLines.length * 10 + 5);
        if (need(rowH)) header();
        let ty = y;
        nameLines.forEach((l) => { text(l, colX(0) + 2, ty, 8.5, false, C.ink); ty -= 10; });
        for (let i = 1; i < n; i++) {
          const v = entry[cols[i].id] || "";
          if (v) text(v, colX(i) + 2, y, 8.5, false, C.ink);
        }
        y -= rowH;
      });
      y -= 14;
    };

    const renderField = (feld) => {
      switch (feld.art) {
        case "jaNeinGruppe": return renderJNGroup(feld);
        case "matrix": return renderGrid(feld);
        case "familie": return renderGrid(feld);
        case "checks": return renderChecks(feld);
        case "mehrfach": return renderOptions(feld, true);
        case "auswahl": return renderOptions(feld, false);
        case "jaNein": return renderJNSingle(feld);
        case "zeilen": return renderMeds(feld);
        default: return renderText(feld);
      }
    };

    sections.forEach((sec) => {
      const only = sec.felder.length === 1 ? sec.felder[0] : null;
      if (only && only.art === "jaNeinGruppe") {
        renderJNGroup(only, sec.titel);
      } else {
        sectionHead(sec.titel);
        sec.felder.forEach(renderField);
      }
      y -= 6;
    });
    flush();

    const content = (list) => {
      let s = "";
      const fx = (v) => v.toFixed(1);
      list.forEach((o) => {
        if (o.f) {
          const [x, yy, w, h] = o.f; const [r, g, b] = o.color;
          s += `${r} ${g} ${b} rg ${fx(x)} ${fx(yy)} ${fx(w)} ${fx(h)} re f\n`;
        } else if (o.s) {
          const [x, yy, w, h] = o.s; const [r, g, b] = o.color;
          s += `${r} ${g} ${b} RG ${o.lw || 0.6} w ${fx(x)} ${fx(yy)} ${fx(w)} ${fx(h)} re S\n`;
        } else if (o.l) {
          const [x1, y1, x2, y2] = o.l; const [r, g, b] = o.color;
          s += `${r} ${g} ${b} RG ${o.lw || 0.6} w ${fx(x1)} ${fx(y1)} m ${fx(x2)} ${fx(y2)} l S\n`;
        } else {
          const [r, g, b] = o.color;
          s += `${r} ${g} ${b} rg BT /F${o.bold ? 2 : 1} ${o.size} Tf ${fx(o.x)} ${fx(o.y)} Td (${escPdf(o.t)}) Tj ET\n`;
        }
      });
      return s;
    };

    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    add("<< /Type /Catalog /Pages 2 0 R >>");
    const kids = pages.map((_, i) => `${3 + i * 2} 0 R`).join(" ");
    add(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
    const fontIdx = 3 + pages.length * 2;
    pages.forEach((list, i) => {
      const c = content(list);
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${fontIdx} 0 R /F2 ${fontIdx + 1} 0 R >> >> /Contents ${4 + i * 2} 0 R >>`);
      add(`<< /Length ${c.length} >> stream\n${c}endstream`);
    });
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

    let pdf = "%PDF-1.4\n";
    const xref = [0];
    objs.forEach((body, i) => {
      xref.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const start = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    xref.slice(1).forEach((off) => {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
    return new Blob([pdf], { type: "application/pdf" });
  }

  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function mailMitPdf(cfg, blob, dateiname, text) {
    const betreff = `${cfg.titel} – ${cfg.praxisName}`;
    const file = new File([blob], dateiname, { type: "application/pdf" });
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: betreff, text: `Ausgefüllter ${cfg.titel}` });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    download(blob, dateiname);
    const body =
      "Guten Tag,\n\nanbei mein ausgefüllter " + cfg.titel + ".\n\n" +
      text +
      "\n\n(Die Angaben stehen bereits oben in dieser Mail. Zusätzlich liegt die PDF in Ihrem Downloads-Ordner und kann bei Bedarf angehängt werden.)";
    window.location.href = `mailto:${MAIL}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(body)}`;
  }

  window.Bogen = {
    pdfBytes,
    starten(cfg, abschnitte) {
      const form = document.getElementById("formular");
      const danke = document.getElementById("danke");
      const balken = document.getElementById("balken");
      document.getElementById("praxis-name").textContent = cfg.praxisName;
      document.getElementById("titel").textContent = cfg.titel;
      document.getElementById("untertitel").textContent = cfg.untertitel;
      document.title = cfg.titel + " – " + cfg.praxisName;

      if (location.hash === "#pdf") {
        setTimeout(() => download(pdfBytes(cfg, abschnitte, {}, true), (cfg.dateiname || "fragebogen") + "-leer.pdf"), 250);
      }

      let index = 0;
      const antworten = {};

      function zeichne() {
        const abs = abschnitte[index];
        form.innerHTML = `
          <section class="abschnitt">
            <h2>${esc(abs.titel)}</h2>
            <p class="abschnitt-text">${esc(abs.text || "")}</p>
            ${abs.felder.map(feldHtml).join("")}
            <div class="aktionen">
              <button type="button" class="btn-sekundaer" id="zurueck" ${index === 0 ? "disabled" : ""}>Zurück</button>
              <button type="button" class="btn-primaer" id="weiter">${index === abschnitte.length - 1 ? "Abschließen" : "Weiter"}</button>
            </div>
          </section>`;

        abs.felder.forEach((feld) => {
          const box = form.querySelector(`[data-id="${feld.id}"]`);
          if (feld.art === "zeilen") {
            const wrap = box.querySelector(".zeilen");
            const vorhanden = antworten[feld.id];
            (vorhanden && vorhanden.length ? vorhanden : [{}]).forEach((obj) => wrap.append(zeileHtml(feld, obj)));
            box.querySelector(".add-row").onclick = () => wrap.append(zeileHtml(feld, {}));
          } else {
            wertSetzen(feld, box, antworten[feld.id]);
            if (feld.art === "datum" && feld.heute) {
              const inp = box.querySelector(`[name="${feld.id}"]`);
              if (inp && !inp.value) inp.value = new Date().toISOString().slice(0, 10);
            }
          }
        });
        bindChips(form);

        document.getElementById("zurueck").onclick = () => {
          sammeln(false);
          index = Math.max(0, index - 1);
          zeichne();
          window.scrollTo({ top: 0, behavior: "smooth" });
        };
        document.getElementById("weiter").onclick = () => {
          if (!sammeln(true)) return;
          if (index === abschnitte.length - 1) return abschliessen();
          index += 1;
          zeichne();
          window.scrollTo({ top: 0, behavior: "smooth" });
        };

        balken.style.width = `${Math.max(8, (index / abschnitte.length) * 100)}%`;
        document.getElementById("schritt-label").textContent = abs.titel;
        document.getElementById("schritt-zahl").textContent = `${index + 1} / ${abschnitte.length}`;
      }

      function sammeln(pruefen) {
        let ok = true;
        abschnitte[index].felder.forEach((feld) => {
          const box = form.querySelector(`[data-id="${feld.id}"]`);
          const wert = wertLesen(feld, box);
          antworten[feld.id] = wert;
          if (pruefen && feld.pflicht && feld.art !== "email" && leer(wert)) {
            box.classList.add("ungultig");
            ok = false;
          } else box.classList.remove("ungultig");
        });
        return ok;
      }

      function abschliessen() {
        const text = textBauen(cfg, abschnitte, antworten);
        const dateiname = `${cfg.dateiname || "fragebogen"}.pdf`;
        const blob = pdfBytes(cfg, abschnitte, antworten);
        document.getElementById("zusammenfassung").innerHTML = summaryHtml(cfg, abschnitte, antworten);
        form.style.display = "none";
        document.getElementById("fortschritt-box").style.display = "none";
        danke.classList.add("sichtbar");
        balken.style.width = "100%";
        const btnPdf = document.getElementById("pdf");
        if (btnPdf) btnPdf.onclick = () => download(blob, dateiname);

        const btnDrucken = document.getElementById("drucken");
        if (btnDrucken) {
          btnDrucken.onclick = () => {
            const url = URL.createObjectURL(blob);
            const win = window.open(url, "_blank");
            if (!win) {
              window.print();
            }
          };
        }

        const btnTeilen = document.getElementById("teilen");
        if (btnTeilen) {
          if (navigator.share) {
            btnTeilen.onclick = async () => {
              const file = new File([blob], dateiname, { type: "application/pdf" });
              const shareData = {
                title: `${cfg.titel} – ${cfg.praxisName}`,
                text: `Ausgefüllter ${cfg.titel} für ${cfg.praxisName}`,
              };
              if (navigator.canShare && navigator.canShare({ files: [file] })) {
                shareData.files = [file];
              }
              try {
                await navigator.share(shareData);
              } catch (err) {
                if (err && err.name !== "AbortError") {
                  console.warn("Teilen abgebrochen oder nicht unterstützt:", err);
                }
              }
            };
          } else {
            btnTeilen.style.display = "none";
          }
        }

        const btnKopieren = document.getElementById("kopieren");
        if (btnKopieren) btnKopieren.style.display = "none";

        const btnMailen = document.getElementById("mailen");
        if (btnMailen) btnMailen.style.display = "none";
      }

      zeichne();
    }
  };
})();
