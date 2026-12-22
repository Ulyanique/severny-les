// @module: геймпад: ввод, бинды, меню геймпада (первую строку build.mjs срезает; исходник — legacy v93)
      }, deviceToken = function(p) {
        return JSON.stringify([p.id, p.index]);
      }, makePadInput = function(cfg, notify) {
        const actions = ["hand", "wipe", "pause", "restart"];
        const down = [], blocked = [], edge = [];
        let current2 = null, waiting = false, capturing = "", error2 = "";
        let deviceId = "", deviceKey = "";
        const same = (p) => p && current2 && p.index === current2.index && p.id === current2.id;
        const unit = (x) => Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0;
        const range = (x, percent) => {
          const z = Math.min(0.99, unit(percent / 100));
          return Math.max(0, (unit(x) - z) / (1 - z));
        };
        function cancel() {
          if (capturing) waiting = true;
          capturing = error2 = "";
        }
        function reset() {
          cancel();
          down.length = blocked.length = edge.length = 0;
          current2 = null;
          waiting = false;
          clearKeys();
        }
        function capture(action) {
          if (!actions.includes(action)) return false;
          if (!current2) {
            error2 = "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438 \u0433\u0435\u0439\u043C\u043F\u0430\u0434 \u0438\u043B\u0438 \u0432\u044B\u0431\u0435\u0440\u0438 \u043A\u043B\u0430\u0432\u0438\u0430\u0442\u0443\u0440\u0443";
            return false;
          }
          capturing = action;
          error2 = "";
          return true;
        }
        function assign(index) {
          if (index === 6 || index === 7 || index === 16 || index > 127) {
            error2 = "\u0412\u044B\u0431\u0435\u0440\u0438 \u0434\u0440\u0443\u0433\u0443\u044E \u043A\u043D\u043E\u043F\u043A\u0443";
            return false;
          }
          const old = cfg[capturing];
          const other = actions.find((a) => cfg[a] === index);
          if (other) cfg[other] = old;
          cfg[capturing] = index;
          cancel();
          return old !== index;
        }
        function read() {
          let pads = [];
          try {
            pads = Array.from(navigator.getGamepads?.() || []).filter((p) => p && p.connected);
          } catch {
          }
          if (deviceKey !== cfg.device) {
            deviceKey = cfg.device;
            deviceId = "";
            try {
              if (deviceKey) deviceId = JSON.parse(deviceKey)[0];
            } catch {
            }
          }
          const pad = (cfg.device && cfg.mode === "gamepad" ? pads.find((p) => deviceToken(p) === cfg.device) || pads.find((p) => p.id === deviceId) : pads.find((p) => p.mapping === "standard") || pads[0]) || null;
          const active = !!pad && cfg.mode !== "keyboard";
          const changed = active ? !same(pad) : !!current2;
          if (changed) {
            const lost = current2 && !pads.some(same);
            reset();
            if (lost) {
              if (mode === "run") pause();
              error2 = "\u0413\u0435\u0439\u043C\u043F\u0430\u0434 \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D";
            }
            if (active) {
              current2 = pad;
              waiting = true;
            }
          }
          let steer = 0, gas = 0, brake = 0, hand = 0, rebound = false;
          if (active) {
            const value = (i) => unit(pad.buttons[i]?.value);
            const binding = !!capturing;
            let chosen = -1;
            down.length = blocked.length = edge.length = pad.buttons.length;
            for (let i = 0; i < pad.buttons.length; i++) {
              const held = pad.buttons[i]?.pressed || value(i) > 0.5;
              if (!held) blocked[i] = false;
              else if (changed || binding) blocked[i] = true;
              if (binding && held && !down[i] && chosen < 0) chosen = i;
              edge[i] = held && !down[i] && !blocked[i];
              down[i] = held;
            }
            if (binding) {
              if (chosen >= 0) rebound = assign(chosen);
            } else {
              if (edge[cfg.pause]) pause();
              else if (edge[cfg.restart] && (mode !== "pause" || get("keySheet").hidden)) restartGrid();
              else if (mode === "crash" && edge[0] && !actions.some((a) => cfg[a] === 0)) restartGrid();
              else if (edge[cfg.wipe] && mode === "run") driverWipe();
              const x = pad.axes[0] || 0;
              steer = Math.sign(x) * Math.pow(range(Math.abs(x), cfg.stick), 100 / Math.max(1, cfg.sensitivity));
              gas = range(value(7), cfg.trigger);
              brake = range(value(6), cfg.trigger);
              hand = blocked[cfg.hand] ? 0 : value(cfg.hand);
              if (waitForTriggers) waiting = true;
              if (waiting) {
                if (!gas && !brake) waiting = waitForTriggers = false;
                else gas = brake = 0;
              }
              if (mode === "ready" && (gas > 0.12 || brake > 0.12)) introGo();
            }
          }
          notify({ pads, pad, active, steer, gas, brake, hand, waiting, capturing, error: error2, rebound });
          if (!capturing) error2 = "";
          return active ? { steer, digital: false, throttle: gas, brake, handbrake: hand, assist: assisted } : null;
        }
        return { read, reset, get active() {
          return !!current2;
        }, get capturing() {
          return capturing;
        }, capture, cancel };
      }, makeDesktopPad = function() {
        const defaults = { mode: "auto", device: "", sensitivity: 100, stick: 9, trigger: 5, hand: 5, wipe: 1, pause: 9, restart: 3 };
        const methods = { auto: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438", keyboard: "\u041A\u043B\u0430\u0432\u0438\u0430\u0442\u0443\u0440\u0430", gamepad: "\u0413\u0435\u0439\u043C\u043F\u0430\u0434" };
        const actions = { hand: "\u0420\u0443\u0447\u043D\u0438\u043A", wipe: "\u0414\u0432\u043E\u0440\u043D\u0438\u043A\u0438", pause: "\u041F\u0430\u0443\u0437\u0430", restart: "\u0420\u0435\u0441\u0442\u0430\u0440\u0442" };
        const ranges = { sensitivity: ["\u0427\u0443\u0432\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0440\u0443\u043B\u044F", 50, 150], stick: ["\u041C\u0451\u0440\u0442\u0432\u0430\u044F \u0437\u043E\u043D\u0430 \u0441\u0442\u0438\u043A\u0430", 0, 35], trigger: ["\u041C\u0451\u0440\u0442\u0432\u0430\u044F \u0437\u043E\u043D\u0430 \u043A\u0443\u0440\u043A\u043E\u0432", 0, 30] };
        const names = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "LS", "RS", "\u2191", "\u2193", "\u2190", "\u2192"];
        const cfg = { ...defaults };
        try {
          const stored = JSON.parse(readPref("pad.v1", "{}"));
          if (Object.hasOwn(methods, stored.mode)) cfg.mode = stored.mode;
          if (typeof stored.device === "string") cfg.device = stored.device;
          for (const [k, [, lo, hi]] of Object.entries(ranges))
            if (Number.isInteger(stored[k])) cfg[k] = Math.min(hi, Math.max(lo, stored[k]));
          const buttons = Object.keys(actions).map((k) => stored[k]);
          if (new Set(buttons).size === buttons.length && buttons.every((n) => Number.isInteger(n) && n >= 0 && n <= 127 && ![6, 7, 16].includes(n)))
            for (const k in actions) cfg[k] = stored[k];
        } catch {
        }
        const save = () => writePref("pad.v1", JSON.stringify(cfg));
        const sheet = get("keySheet"), list = sheet.querySelector("dl");
        const controls = document.createElement("section");
        controls.id = "padOptions";
        const txt = (k) => `<span data-pad-label="${k}"></span>`;
        controls.innerHTML = `
  <div class="padHeading"><span id="padLabel" data-pad-label="\u0421\u043F\u043E\u0441\u043E\u0431 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F"></span><span id="padConnection" role="status"></span></div>
  <div id="padMethods" role="group" aria-labelledby="padLabel">${Object.entries(methods).map(([m, k]) => `<button type="button" value="${m}" data-pad-label="${k}"></button>`).join("")}</div>
  <p id="padHelp" hidden></p>
  <div id="padDetails" hidden>
   <label id="padDeviceRow">${txt("\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u043E")}<select id="padDevice"></select></label>
   <div id="padTest">
    ${[["steer", "\u0420\u0443\u043B\u044C", "\u041B\u0435\u0432\u044B\u0439 \u0441\u0442\u0438\u043A"], ["gas", "\u0413\u0430\u0437", "RT"], ["brake", "\u0422\u043E\u0440\u043C\u043E\u0437", "LT"]].map(([key, title, control]) => `<div>${txt(title)}<strong>${key === "steer" ? txt(control) : control}</strong><i dir="ltr"><b id="pad-${key}"></b></i></div>`).join("")}
   </div>
   <div id="padRanges">${Object.entries(ranges).map(([k, [label, lo, hi]]) => `<label for="pad-${k}">${txt(label)}<input type="range" dir="ltr" id="pad-${k}" min="${lo}" max="${hi}" step="1"><output for="pad-${k}"></output></label>`).join("")}</div>
   <div class="padHeading">${txt("\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043A\u043D\u043E\u043F\u043E\u043A")}<button id="padReset" type="button" data-pad-label="\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E"></button></div>
   <div id="padButtons">${Object.entries(actions).map(([k, label]) => `<button type="button" value="${k}">${txt(label)}<bdi></bdi></button>`).join("")}</div>
   <p id="padAction" role="status" hidden></p>
  </div>`;
        list.before(controls);
        const methodsUI = [...get("padMethods").children], bindUI = [...get("padButtons").children];
        const link = get("padConnection"), hint = get("padHelp"), note = get("padAction"), device = get("padDevice");
        const test = ["steer", "gas", "brake"].map((k) => get("pad-" + k));
        const set = (el, text) => {
          if (el.textContent !== text) el.textContent = text;
        };
        const show = (el, y) => {
          if (el.hidden === !!y) el.hidden = !y;
        };
        const rangePaint = (k) => {
          const ctrl = get("pad-" + k);
          ctrl.value = cfg[k];
          ctrl.style.setProperty("--level", (cfg[k] - ctrl.min) / (ctrl.max - ctrl.min) * 100 + "%");
          ctrl.nextElementSibling.value = cfg[k] + "%";
        };
        for (const k in ranges) get("pad-" + k).oninput = (e) => {
          cfg[k] = +e.target.value;
          rangePaint(k);
          save();
        };
        let state = null, deviceKey = "", lastState = "", lost = false;
        function refresh2(s, force = false) {
          state = s;
          if (s.rebound) save();
          if (s.error === "\u0413\u0435\u0439\u043C\u043F\u0430\u0434 \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D") {
            lost = true;
            if (mode === "pause") flash(tr(s.error));
          } else if (s.active) lost = false;
          if ((sheet.hidden || mode !== "pause") && !force) {
            lastState = "";
            return;
          }
          const { pad, pads, active, capturing, error: error2, waiting } = s;
          const expanded = active || cfg.mode === "gamepad";
          const nextDevices = JSON.stringify(pads.map((p) => [p.id, p.index, p.mapping]));
          if (force || deviceKey !== nextDevices) {
            deviceKey = nextDevices;
            const options = [new Option(tr("\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438"), "")];
            for (const p of pads) {
              const name = p.id?.replace(/\s*\((?:STANDARD GAMEPAD|Vendor:).*$/i, "") || tr("\u0413\u0435\u0439\u043C\u043F\u0430\u0434 {0}", p.index + 1);
              const sameName = pads.some((q) => q !== p && q.id === p.id);
              options.push(new Option(sameName ? name + " \xB7 " + (p.index + 1) : name, deviceToken(p)));
            }
            if (cfg.device && !options.some((o) => o.value === cfg.device) && !active) options.push(new Option(tr("\u041D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D"), cfg.device));
            device.replaceChildren(...options);
            device.value = cfg.mode === "auto" ? "" : active && cfg.device ? deviceToken(pad) : cfg.device;
          }
          const key = [cfg.mode, cfg.device, active, pad?.index, waiting, capturing, error2, lost, deviceKey].join("|");
          if (force || s.rebound || lastState !== key) {
            lastState = key;
            for (const btn of methodsUI) btn.setAttribute("aria-pressed", String(btn.value === cfg.mode));
            show(list, !expanded);
            show(get("padDetails"), expanded);
            show(get("padDeviceRow"), cfg.mode === "gamepad" || pads.length > 1);
            set(link, tr("\u0413\u0435\u0439\u043C\u043F\u0430\u0434") + " \xB7 " + tr(pad ? "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D" : "\u041D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D"));
            link.classList.toggle("connected", !!pad);
            const help = cfg.mode === "keyboard" ? "" : lost ? tr("\u0413\u0435\u0439\u043C\u043F\u0430\u0434 \u043E\u0442\u043A\u043B\u044E\u0447\u0451\u043D") : !pad ? tr("\u041D\u0430\u0436\u043C\u0438 \u043B\u044E\u0431\u0443\u044E \u043A\u043D\u043E\u043F\u043A\u0443 \u043D\u0430 \u0433\u0435\u0439\u043C\u043F\u0430\u0434\u0435") : waiting ? tr("\u041E\u0442\u043F\u0443\u0441\u0442\u0438 \u043A\u0443\u0440\u043A\u0438") : "";
            set(hint, help);
            show(hint, !!help);
            for (const b of bindUI) {
              const n = cfg[b.value], pending = capturing === b.value;
              b.disabled = !active;
              b.setAttribute("aria-pressed", String(pending));
              set(b.lastElementChild, pending ? "\u2026" : !pad || pad.mapping === "standard" ? names[n] || tr("\u041A\u043D\u043E\u043F\u043A\u0430 {0}", n) : tr("\u041A\u043D\u043E\u043F\u043A\u0430 {0}", n));
            }
            const message = capturing ? tr(error2 || "\u041D\u0430\u0436\u043C\u0438 \u043A\u043D\u043E\u043F\u043A\u0443\u2026") + "  \xB7  Esc" : "";
            show(note, !!message);
            set(note, message);
          }
          if (expanded) {
            const x = Math.round(50 * s.steer);
            test[0].style.left = 50 + Math.min(x, 0) + "%";
            test[0].style.width = Math.abs(x) + "%";
            test[1].style.width = Math.round(s.gas * 100) + "%";
            test[2].style.width = Math.round(s.brake * 100) + "%";
            for (const b of bindUI) b.classList.toggle("pressed", !!(active && !capturing && pad.buttons[cfg[b.value]]?.pressed));
          }
        }
        const input = makePadInput(cfg, refresh2);
        function change() {
          save();
          input.reset();
          lastState = deviceKey = "";
          input.read();
        }
        function labels() {
          for (const n of controls.querySelectorAll("[data-pad-label]")) set(n, tr(n.dataset.padLabel));
          for (const k in ranges) rangePaint(k);
          if (state) refresh2(state, true);
        }
        for (const b of methodsUI) b.onclick = () => {
          cfg.mode = b.value;
          cfg.device = "";
          change();
        };
        device.onchange = () => {
          cfg.mode = "gamepad";
          cfg.device = device.value;
          change();
          device.blur();
        };
        for (const b of bindUI) b.onclick = () => {
          if (input.capturing === b.value) input.cancel();
          else input.capture(b.value);
          lastState = "";
        };
        get("padReset").onclick = () => {
          Object.assign(cfg, defaults, { mode: cfg.mode, device: cfg.device });
          change();
          labels();
        };
        return { ...input, labels, get active() {
          return input.active;
        }, get capturing() {
          return input.capturing;
        } };
