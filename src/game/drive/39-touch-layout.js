// @module: редактор сенсорного управления (первую строку build.mjs срезает; исходник — legacy v93)
      }, makeTouchLayout = function() {
        const keysByName = { KeyA: "\u0412\u043B\u0435\u0432\u043E", KeyD: "\u0412\u043F\u0440\u0430\u0432\u043E", Space: "\u0420\u0443\u0447\u043D\u0438\u043A", KeyS: "\u0422\u043E\u0440\u043C\u043E\u0437", KeyW: "\u0413\u0430\u0437" };
        const keyCodes = Object.keys(keysByName);
        const originals = new Map(keyCodes.map((k) => [k, get("touch").querySelector("[data-key=" + k + "]")]));
        keysByName.Steer = "\u0420\u0443\u043B\u044C";
        keysByName.Throttle = "\u0413\u0430\u0437";
        const codes = Object.keys(keysByName);
        const clamp2 = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
        const storageKey = prefs + "touch-layout.1";
        const clean = (data) => {
          const layout = { left: data?.left === true, steer: data?.steer === true, gas: data?.gas === true };
          for (const k of codes) {
            const d = data?.[k];
            const s = layout[k] = { size: 100, fade: 0 };
            if (Number.isFinite(d?.size)) s.size = clamp2(d.size, 75, 175);
            if (Number.isFinite(d?.fade)) s.fade = clamp2(d.fade, 0, 80);
            if (Number.isFinite(d?.x) && Number.isFinite(d?.y)) {
              s.x = clamp2(d.x, 0, 1);
              s.y = clamp2(d.y, 0, 1);
            }
          }
          return layout;
        };
        let saved = clean(), draft, selected = "KeyW", held = null;
        try {
          saved = clean(JSON.parse(localStorage.getItem(storageKey)));
        } catch {
        }
        const unchanged = (cfg) => !cfg.left && !cfg.steer && !cfg.gas && codes.every((k) => cfg[k].size === 100 && !cfg[k].fade && cfg[k].x == null);
        const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
        const axes = { Steer: 0, Throttle: 0 }, owners = /* @__PURE__ */ new Map();
        function drawAxis(el, key, value) {
          const steer = key === "Steer";
          const position2 = steer ? (value + 1) * 50 : value * 100;
          el.style.setProperty("--pos", position2 + "%");
          el.style.setProperty("--start", (steer ? Math.min(position2, 50) : 0) + "%");
          el.style.setProperty("--length", (steer ? Math.abs(position2 - 50) : position2) + "%");
          if (el.hasAttribute("aria-valuenow")) el.setAttribute("aria-valuenow", Math.round(value * 100));
        }
        function releaseAxis(key) {
          const handle = owners.get(key);
          if (!handle) return;
          const { el, id } = handle;
          owners.delete(key);
          axes[key] = 0;
          el.classList.remove("engaged");
          drawAxis(el, key, 0);
          if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
        }
        function centerAxes() {
          releaseAxis("Throttle");
          releaseAxis("Steer");
        }
        for (const key of ["Steer", "Throttle"]) {
          let moveAxis = function(e) {
            const handle = owners.get(key);
            if (!handle || e.pointerId !== handle.id) return;
            const r = handle.track;
            const fraction = steering ? (e.clientX - r.left) / r.width : (r.bottom - e.clientY) / r.height;
            const raw = steering ? 2 * fraction - 1 : fraction;
            const dead = steering ? 0.045 : 0.025;
            const value = Math.sign(raw) * clamp2((Math.abs(raw) - dead) / (1 - dead), 0, 1);
            if (Number.isFinite(value)) {
              axes[key] = value;
              drawAxis(el, key, value);
            }
          };
          const steering = key === "Steer", el = document.createElement("button");
          el.type = "button";
          el.className = "touchAxis";
          el.dataset.key = key;
          el.hidden = true;
          el.setAttribute("aria-label", keysByName[key]);
          el.setAttribute("role", "slider");
          el.setAttribute("aria-valuemin", steering ? -100 : 0);
          el.setAttribute("aria-valuemax", "100");
          el.setAttribute("aria-orientation", steering ? "horizontal" : "vertical");
          el.setAttribute("aria-valuenow", "0");
          el.innerHTML = '<i class="axisRail"><i class="axisFill"></i><i class="axisThumb"></i></i>' + (steering ? icon("M14 6l-6 6 6 6") + icon("M10 6l6 6-6 6") : icon("M6 17l6-6 6 6M6 10l6-6 6 6"));
          drawAxis(el, key, 0);
          originals.get(steering ? "KeyA" : "KeyW").parentElement.append(el);
          originals.set(key, el);
          el.onpointerdown = (e) => {
            if (mode !== "run" || el.hidden || owners.has(key) || e.button !== 0 || car.crashing || window.pioneer.open) return;
            e.preventDefault();
            el.setPointerCapture(e.pointerId);
            audioDrive.wake();
            owners.set(key, { el, id: e.pointerId, track: el.firstElementChild.getBoundingClientRect() });
            el.classList.add("engaged");
            moveAxis(e);
          };
          el.onpointermove = moveAxis;
          el.onpointerup = el.onlostpointercapture = el.onpointercancel = (e) => {
            if (owners.get(key)?.id === e.pointerId) releaseAxis(key);
          };
          el.oncontextmenu = (e) => e.preventDefault();
        }
        function active(cfg, key) {
          if (key === "Steer") return cfg.steer;
          if (key === "Throttle") return cfg.gas;
          if (key === "KeyA" || key === "KeyD") return !cfg.steer;
          if (key === "KeyW") return !cfg.gas;
          return true;
        }
        function labels() {
          const notes = get("keySheet").querySelectorAll("dd");
          notes[0].textContent = tr(saved.steer ? "\u0412\u0435\u0434\u0438 \u0432\u043B\u0435\u0432\u043E \u0438\u043B\u0438 \u0432\u043F\u0440\u0430\u0432\u043E" : "\u041A\u043D\u043E\u043F\u043A\u0438 \u0441\u043E \u0441\u0442\u0440\u0435\u043B\u043A\u0430\u043C\u0438");
          notes[1].textContent = tr(saved.gas ? "\u0412\u0435\u0434\u0438 \u0432\u0432\u0435\u0440\u0445 \u0434\u043B\u044F \u0440\u0430\u0437\u0433\u043E\u043D\u0430" : "\u041A\u043D\u043E\u043F\u043A\u0438 \u043F\u0435\u0434\u0430\u043B\u0435\u0439");
        }
        const opener = document.createElement("button");
        opener.id = "editTouch";
        opener.type = "button";
        opener.setAttribute("aria-haspopup", "dialog");
        opener.setAttribute("aria-controls", "touchEditor");
        opener.innerHTML = icon("M3 5h7v6H3zM14 5h7v6h-7zM3 15h18v4H3z") + "<span>\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435</span>" + icon("m9 6 6 6-6 6");
        get("openControls").after(opener);
        const stage = document.createElement("div"), dialog = document.createElement("dialog");
        stage.id = "touchArea";
        stage.setAttribute("aria-hidden", "true");
        dialog.id = "touchEditor";
        dialog.innerHTML = `<div id="touchTools">
   <div class="touchHeader">
    <div class="touchTitle"><strong id="touchName"></strong><small id="touchHow"></small></div>
    <button id="swapTouch">${icon("M3 8h18m-4-4 4 4-4 4M21 16H3m4-4-4 4 4 4")}</button>
    <button id="resetTouch">${icon("M4 4v6h6M4 10a8.3 8.3 0 1 1 1 7")}<span></span></button>
    <button id="cancelTouch">${icon("M6 6l12 12M6 18 18 6")}<span></span></button>
    <button id="saveTouch">${icon("m4 12 5 5L20 6")}<span></span></button>
   </div>
   <div class="touchRanges">
     <label><span></span><output for="editSize"></output><input type="range" id="editSize" min="75" max="175" step="5"></label>
     <label><span></span><output for="editOpacity"></output><input type="range" id="editOpacity" min="0" max="80" step="5"></label>
   </div>
   <div class="touchModes">
    <button type="button" id="steerMode"><span></span><i aria-hidden="true"></i></button>
    <button type="button" id="gasMode"><span></span><i aria-hidden="true"></i></button>
   </div>
  </div>`;
        document.body.append(stage, dialog);
        const size = get("editSize"), fade = get("editOpacity"), buttons = /* @__PURE__ */ new Map();
        const valueOf = (input) => +input.value;
        const bounds = () => stage.getBoundingClientRect();
        function metrics() {
          const a = bounds(), w2 = innerWidth, h2 = innerHeight;
          const width = w2 <= 560 ? clamp2(0.158 * w2, 45, 75) : clamp2(Math.min(0.16 * w2, 0.118 * h2 + 0.04 * w2), 48, 108);
          return { a, width, height: clamp2(0.16 * h2, 54, 80), gap: clamp2(w2 * 0.011, 4, 12) };
        }
        function layoutFor(cfg, m) {
          const { a, width, height, gap } = m, boxes = {};
          const steering = cfg.steer ? ["Steer"] : ["KeyA", "KeyD"];
          const pedals = ["Space", "KeyS", cfg.gas ? "Throttle" : "KeyW"];
          const order = cfg.left ? [...pedals.reverse(), ...steering] : [...steering, ...pedals];
          const split = cfg.left ? pedals.length : steering.length;
          for (const k of order) {
            const scale = cfg[k].size / 100;
            const horizontal = k === "Steer", vertical = k === "Throttle";
            const gasWidth = clamp2(width * 0.84, 48, 74);
            const wheelWidth = Math.min(clamp2(2.42 * width, 134, 248), a.width - 3 * gap - width * 2 - (cfg.gas ? gasWidth : width) - 1);
            const baseW = horizontal ? wheelWidth : vertical ? gasWidth : width;
            const baseH = vertical ? clamp2(height * 2.35, 120, 188) : height + (k === "KeyW" ? 8 : 0);
            const w2 = clamp2(baseW * scale, horizontal ? 110 : 44, a.width);
            const h2 = clamp2(baseH * scale, vertical ? 92 : 44, a.height);
            boxes[k] = { x: 0, y: a.height - h2, w: w2, h: h2 };
          }
          let start = 0, end = a.width;
          const slot = (k) => cfg[k].x == null || k === "Steer" || k === "Throttle" ? boxes[k].w : width;
          for (const k of order.slice(0, split)) {
            boxes[k].x = start;
            start += slot(k) + gap;
          }
          for (const k of order.slice(split).reverse()) {
            end -= slot(k);
            boxes[k].x = end;
            end -= gap;
          }
          const placed = [];
          for (const k of [...order].sort((a2, b) => Number(cfg[a2].x != null) - Number(cfg[b].x != null))) {
            const box = boxes[k], { w: w2, h: h2 } = box, dx = a.width - w2, dy = a.height - h2;
            const x = cfg[k].x == null ? clamp2(box.x, 0, dx) : cfg[k].x * dx;
            const y = cfg[k].y == null ? dy : cfg[k].y * dy;
            const xs = [x, 0, dx], ys = [y, 0, dy];
            for (const p of placed) {
              xs.push(p.x - w2 - 4, p.x + p.w + 4);
              ys.push(p.y - h2 - 4, p.y + p.h + 4);
            }
            let best2 = Infinity;
            for (const u2 of xs) for (const v of ys) {
              if (u2 < 0 || u2 > dx || v < 0 || v > dy) continue;
              const d = (u2 - x) ** 2 + (v - y) ** 2;
              if (d >= best2 || placed.some((p) => u2 < p.x + p.w + 3.99 && u2 + w2 + 3.99 > p.x && v < p.y + p.h + 3.99 && v + h2 + 3.99 > p.y)) continue;
              box.x = u2;
              box.y = v;
              best2 = d;
            }
            if (best2 === Infinity) {
              if (cfg.steer || cfg.gas) {
                const minWidth = (code) => code === "Steer" ? 100 : 44;
                const sum = (fn) => order.reduce((n, code) => n + fn(code), 0);
                const spare = a.width - 4 * (order.length - 1) - sum(minWidth);
                if (spare >= 0) {
                  const ratio = Math.min(1, spare / Math.max(1, sum((code) => boxes[code].w - minWidth(code))));
                  let origin = 0;
                  for (const code of order) {
                    const item = boxes[code];
                    item.w = minWidth(code) + (item.w - minWidth(code)) * ratio;
                    item.x = origin;
                    item.y = a.height - item.h;
                    origin += item.w + 4;
                  }
                  break;
                }
              }
              const cols = a.width >= a.height ? 3 : 2, rows = Math.ceil(order.length / cols);
              const cw = (a.width + 4) / cols, ch = (a.height + 4) / rows;
              order.forEach((code, i) => {
                const b = boxes[code];
                b.w = Math.min(b.w, cw - 4);
                b.h = Math.min(b.h, ch - 4);
                b.x = i % cols * cw + (i % cols === cols - 1 ? cw - 4 - b.w : 0);
                b.y = a.height - b.h - Math.floor(i / cols) * ch;
              });
              break;
            }
            placed.push(box);
          }
          return boxes;
        }
        function position(el, box, area2) {
          el.style.left = area2.left + box.x + "px";
          el.style.top = area2.top + box.y + "px";
        }
        function render(cfg, targets, preview) {
          const m = metrics(), boxes = layoutFor(cfg, m);
          for (const [k, el] of targets) {
            const b = boxes[k], s = cfg[k];
            el.hidden = !b;
            if (!b) continue;
            position(el, b, m.a);
            el.style.width = b.w + "px";
            el.style.height = b.h + "px";
            el.style.opacity = String(1 - s.fade / 100);
            el.style.setProperty("--keyScale", String(Math.min(b.w / m.width, b.h / m.height, s.size / 100)));
            if (preview) el.setAttribute("aria-pressed", String(k === selected));
          }
          if (!preview) {
            const byHeight = Object.values(boxes).sort((a, b) => b.y - a.y);
            for (const id of ["speedo", "status"]) {
              let floor = m.height + 15;
              for (const b of byHeight) {
                if (id === "speedo" ? b.x > 142 : b.x + b.w < m.a.width - 142) continue;
                const top = m.a.height - b.y;
                if (top > floor - 8 && top - b.h < floor + 48) floor = top + 10;
              }
              get(id).style.bottom = "calc(var(--edgeB) + " + floor + "px)";
            }
          }
        }
        function apply() {
          labels();
          const custom = !unchanged(saved);
          get("touch").classList.toggle("freeKeys", custom);
          if (custom) render(saved, originals, false);
          else {
            for (const [k, b] of originals) {
              b.hidden = !active(saved, k);
              if (!b.hidden) b.removeAttribute("style");
            }
            for (const id of ["speedo", "status"]) get(id).style.removeProperty("bottom");
          }
        }
        function select(k) {
          selected = k;
          get("touchName").textContent = tr(keysByName[k]);
          size.value = draft[k].size;
          fade.value = draft[k].fade;
          for (const range of [size, fade]) {
            range.previousElementSibling.textContent = range.value + "%";
            range.style.setProperty("--fill", 100 * (valueOf(range) - range.min) / (range.max - range.min) + "%");
          }
          get("swapTouch").setAttribute("aria-pressed", String(draft.left));
          get("steerMode").setAttribute("aria-pressed", String(draft.steer));
          get("gasMode").setAttribute("aria-pressed", String(draft.gas));
          render(draft, buttons, true);
        }
        function move(e) {
          if (!held || held.id !== e.pointerId) return;
          const rect = held.rect, area2 = held.area;
          const x = clamp2(rect.left - area2.left + e.clientX - held.startX, 0, area2.width - rect.width);
          const y = clamp2(rect.top - area2.top + e.clientY - held.startY, 0, area2.height - rect.height);
          if (Math.hypot(e.clientX - held.startX, e.clientY - held.startY) < 3 && !held.pos) return;
          held.pos = { x: x / Math.max(1, area2.width - rect.width), y: y / Math.max(1, area2.height - rect.height) };
          position(held.el, { x, y }, area2);
        }
        function release(commit) {
          if (!held) return;
          const item = held;
          held = null;
          item.el.classList.remove("moving");
          if (item.el.hasPointerCapture(item.id)) item.el.releasePointerCapture(item.id);
          if (commit && item.pos) Object.assign(draft[selected], item.pos);
          select(selected);
        }
        for (const [k, original] of originals) {
          const el = original.cloneNode(true);
          el.classList.add("editKey");
          el.type = "button";
          if (el.classList.contains("touchAxis")) {
            for (const attr of ["role", "aria-orientation", "aria-valuemin", "aria-valuemax", "aria-valuenow"]) el.removeAttribute(attr);
            drawAxis(el, k, k === "Steer" ? 0 : 0.4);
          }
          el.onpointerdown = (e) => {
            if (held || e.button !== 0) return;
            e.preventDefault();
            select(k);
            el.setPointerCapture(e.pointerId);
            held = { el, id: e.pointerId, startX: e.clientX, startY: e.clientY, rect: el.getBoundingClientRect(), area: bounds() };
            el.classList.add("moving");
          };
          el.onpointermove = move;
          el.onpointerup = (e) => {
            if (held?.id === e.pointerId) {
              move(e);
              release(true);
            }
          };
          el.onpointercancel = el.onlostpointercapture = (e) => {
            if (held?.id === e.pointerId) release(false);
          };
          el.onclick = (e) => {
            if (!held && e.detail === 0) select(k);
          };
          buttons.set(k, el);
          dialog.append(el);
        }
        function label(el, key) {
          el.title = tr(key);
          el.setAttribute("aria-label", tr(key));
          const span = el.querySelector("span");
          if (span) span.textContent = tr(key);
        }
        function open() {
          if (mode !== "pause" || dialog.open) return;
          clearKeys();
          drag = null;
          draft = clean(saved);
          dialog.setAttribute("aria-label", tr("\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435"));
          get("touchHow").textContent = tr("\u041A\u043E\u0441\u043D\u0438\u0441\u044C \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u0442\u0430\u0449\u0438");
          label(get("steerMode"), "\u0421\u043B\u0430\u0439\u0434\u0435\u0440 \u0440\u0443\u043B\u044F");
          label(get("gasMode"), "\u0421\u043B\u0430\u0439\u0434\u0435\u0440 \u0433\u0430\u0437\u0430");
          for (const [key, b] of buttons) label(b, keysByName[key]);
          for (const [id, title] of [["resetTouch", "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C"], ["cancelTouch", "\u041E\u0442\u043C\u0435\u043D\u0430"], ["saveTouch", "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C"], ["swapTouch", "\u041F\u043E\u043C\u0435\u043D\u044F\u0442\u044C \u0441\u0442\u043E\u0440\u043E\u043D\u044B"]]) label(get(id), title);
          for (const [el, title] of [[size, "\u0420\u0430\u0437\u043C\u0435\u0440"], [fade, "\u041F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u044C"]]) {
            el.setAttribute("aria-label", tr(title));
            el.parentElement.firstChild.textContent = tr(title);
          }
          get("pause").classList.add("editingTouch");
          dialog.showModal();
          select(draft.gas ? "Throttle" : "KeyW");
        }
        function finish2(save) {
          release(false);
          if (save) {
            saved = clean(draft);
            try {
              if (unchanged(saved)) localStorage.removeItem(storageKey);
              else localStorage.setItem(storageKey, JSON.stringify(saved));
            } catch {
              get("editTouch").querySelector("span").textContent = tr("\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435") + " \xB7 " + tr("\u0422\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u0432\u0440\u0435\u043C\u044F \u0438\u0433\u0440\u044B");
            }
            apply();
          }
          draft = null;
          clearKeys();
          dialog.close();
          get("pause").classList.remove("editingTouch");
          opener.focus({ preventScroll: true });
        }
        for (const [id, key, on, off] of [["steerMode", "steer", "Steer", "KeyA"], ["gasMode", "gas", "Throttle", "KeyW"]]) {
          get(id).onclick = () => {
            release(false);
            draft[key] = !draft[key];
            select(draft[key] ? on : off);
          };
        }
        opener.onclick = open;
        dialog.oncancel = (e) => {
          e.preventDefault();
          finish2(false);
        };
        get("cancelTouch").onclick = () => finish2(false);
        get("saveTouch").onclick = () => finish2(true);
        get("resetTouch").onclick = () => {
          release(false);
          draft = clean();
          select("KeyW");
        };
        get("swapTouch").onclick = () => {
          release(false);
          draft.left = !draft.left;
          for (const k of codes) if (draft[k].x != null) draft[k].x = 1 - draft[k].x;
          select(selected);
        };
        size.oninput = fade.oninput = () => {
          release(false);
          draft[selected].size = valueOf(size);
          draft[selected].fade = valueOf(fade);
          select(selected);
        };
        const refreshLayout = () => {
          if (dialog.open) {
            release(false);
            select(selected);
          } else if (!unchanged(saved)) apply();
        };
        watchWindow("resize", () => {
          centerAxes();
          refreshLayout();
        });
        watchWindow("blur", () => release(false));
        if (window.ResizeObserver) {
          const ro = new ResizeObserver(refreshLayout);
          ro.observe(stage);
          lifetime.signal.addEventListener("abort", () => ro.disconnect(), { once: true });
        }
        return { apply, axes, clear: centerAxes, labels, get steering() {
          return owners.has("Steer");
        } };
