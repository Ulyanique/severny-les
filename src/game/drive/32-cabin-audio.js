// @module: сведение звука салона (первую строку build.mjs срезает; исходник — legacy v93)
    function inCarAudio(read, notify) {
      const studioMixer = false;
      const byId = (id) => document.getElementById(id);
      const key = "minus34.v1.audio.";
      const saved = (k, d) => {
        try {
          return localStorage.getItem(key + k) ?? d;
        } catch {
          return d;
        }
      };
      const save = (k, n) => {
        try {
          localStorage.setItem(key + k, n);
        } catch {
        }
      };
      const button = byId("motor"), menu = byId("soundMode");
      let context = null, node = null, mix2 = null, init = null, last = null, latest = null, clean = true, quiet = 0;
      let muted = saved("mute", "0") === "1", preview = "", since = 0, stamp = 0;
      const settings = {}, sliders = [], tabs = {}, controls = byId("mixControls");
      let mixDirty = true, waveReady = false;
      const layers = /* @__PURE__ */ new Set();
      const idle = byId("testIdle"), gas = byId("testGas"), rpmLabel = byId("mixRPM");
      const bar = byId("duckBar"), reading = byId("duckValue");
      const decimal = (n, d = 0) => n.toFixed(d).replace(".", ",");
      function switchTab(name) {
        for (const [k, panel] of Object.entries(tabs)) {
          panel.hidden = name !== k;
          byId("audioTab" + k).setAttribute("aria-pressed", String(name === k));
        }
        controls.scrollTop = 0;
      }
      function show() {
        if (!studioMixer) {
          controls.scrollTop = 0;
          byId("volume").focus({ preventScroll: true });
          return;
        }
        switchTab("Mix");
        byId("audioTabMix").focus({ preventScroll: true });
      }
      function add(parent, tag, cls = "", text = "") {
        const el = document.createElement(tag);
        el.className = cls;
        el.textContent = text;
        parent.appendChild(el);
        return el;
      }
      function range(parent, id, label, home, lo = 0, hi = 100, step = 1, suffix = "%", signed = false) {
        const row = add(parent, "div", "mixRange"), caption = add(row, "label", "", label);
        caption.htmlFor = id;
        const el = add(row, "input"), out = add(row, "output");
        el.type = "range";
        el.min = lo;
        el.max = hi;
        el.step = step;
        el.id = id;
        el.defaultValue = home;
        el.title = "\u0414\u0432\u043E\u0439\u043D\u043E\u0439 \u0449\u0435\u043B\u0447\u043E\u043A \u0434\u043B\u044F \u0441\u0431\u0440\u043E\u0441\u0430";
        out.id = id + "Value";
        out.setAttribute("for", id);
        const v = Number(saved(id, home));
        el.value = Number.isFinite(v) ? v : home;
        const pct = (v2) => 100 * (v2 - lo) / (hi - lo) + "%";
        el.style.setProperty("--home", pct(home));
        const update = () => {
          const x = el.valueAsNumber;
          if (x !== settings[id]) {
            settings[id] = x;
            mixDirty = true;
            if (studioMixer && settings.release != null && byId("mixCaption")) byId("mixCaption").textContent = "\u041C\u043E\u0442\u043E\u0440 " + settings.engineLevel + "% \xB7 \u0412\u044B\u0445\u043B\u043E\u043F " + settings.exhaust + "%";
          }
          const val = (signed && x > 0 ? "+" : "") + decimal(x, step === 0.01 ? 2 : step < 1 ? 1 : 0) + suffix;
          out.value = val;
          el.setAttribute("aria-valuetext", val);
          el.style.setProperty("--level", pct(x));
        };
        el.oninput = () => {
          update();
          save(id, el.value);
          adjust();
          sync();
        };
        el.ondblclick = () => {
          el.value = home;
          el.oninput();
        };
        if (studioMixer) sliders.push(() => {
          el.value = home;
          update();
          save(id, el.value);
        });
        update();
      }
      function setupPlayer() {
        const panel = byId("audioPanel");
        for (const el of panel.querySelectorAll("#soundMode,#resetAudio,.listen,nav,#saveMixBox")) el.remove();
        const list = add(controls, "div", "cameraRanges");
        list.id = "mixMix";
        range(list, "volume", "\u041E\u0431\u0449\u0430\u044F \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C", 80);
        range(list, "surface", "\u041A\u043E\u043B\u0451\u0441\u0430 \u0438 \u0441\u043D\u0435\u0433", 41);
        range(list, "engineLevel", "\u041C\u043E\u0442\u043E\u0440", 0);
        range(list, "exhaust", "\u0412\u044B\u0445\u043B\u043E\u043F", 78);
        settings.masterLP = saved("masterLP", "1") === "0" ? 0 : 1;
        const mixValues = {
          masterCutHz: [4200, 300, 2e4],
          engineBass: [0, -12, 12],
          engineMid: [4.5, -12, 12],
          engineTreble: [0.5, -12, 12],
          engineWet: [6, 0, 100],
          engineDecay: [0.32, 0.1, 2.5],
          engineDamp: [58, 0, 100],
          exhaustBass: [11.5, -12, 12],
          exhaustMid: [-12, -12, 12],
          exhaustTreble: [-12, -12, 12],
          exhaustWet: [35, 0, 100],
          exhaustDecay: [0.54, 0.1, 2.5],
          exhaustDamp: [95, 0, 100],
          depth: [8.5, 0, 15],
          trigger: [-20, -48, -8],
          ratio: [2.5, 1, 10],
          attack: [24, 2, 160],
          release: [230, 40, 1200]
        };
        for (const [id, [home, lo, hi]] of Object.entries(mixValues)) {
          const value = Number(saved(id, home));
          settings[id] = Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : home;
        }
      }
      function setupMixer() {
        for (const name of ["Mix", "Motor", "Exhaust", "Side"]) {
          const tab = byId("audioTab" + name), panel = tabs[name] = add(controls, "div", "cameraRanges");
          panel.id = "mix" + name;
          tab.setAttribute("aria-controls", panel.id);
          panel.setAttribute("aria-labelledby", tab.id);
          tab.onclick = () => switchTab(name);
        }
        range(tabs.Mix, "volume", "\u041E\u0431\u0449\u0430\u044F \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C", 80);
        range(tabs.Mix, "surface", "\u041A\u043E\u043B\u0451\u0441\u0430 \u0438 \u0441\u043D\u0435\u0433", 80);
        const section = add(tabs.Mix, "section", "masterSection"), head = add(section, "div", "masterHead");
        add(head, "strong", "", "\u0421\u0440\u0435\u0437 \u0432\u044B\u0441\u043E\u043A\u0438\u0445 \u0447\u0430\u0441\u0442\u043E\u0442");
        const bypass = add(head, "button");
        bypass.id = "masterLP";
        bypass.title = "\u0421\u0440\u0430\u0432\u043D\u0438\u0442\u044C \u0441 \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u043C \u0437\u0432\u0443\u043A\u043E\u043C";
        bypass.setAttribute("aria-label", "\u0421\u0440\u0435\u0437 \u0432\u044B\u0441\u043E\u043A\u0438\u0445 \u0447\u0430\u0441\u0442\u043E\u0442 \u043D\u0430 \u043E\u0431\u0449\u0435\u043C \u0432\u044B\u0445\u043E\u0434\u0435");
        settings.masterLP = saved("masterLP", "1") === "0" ? 0 : 1;
        const graph = add(section, "div", "masterGraph");
        graph.title = "\u0414\u0432\u0438\u0433\u0430\u0439 \u0442\u043E\u0447\u043A\u0443 \u0432\u043B\u0435\u0432\u043E \u0438 \u0432\u043F\u0440\u0430\u0432\u043E. \u0414\u0432\u043E\u0439\u043D\u043E\u0439 \u0449\u0435\u043B\u0447\u043E\u043A \u0432\u0435\u0440\u043D\u0451\u0442 4 200 \u0413\u0446";
        graph.innerHTML = '<svg viewBox="0 0 456 100" aria-hidden="true"><defs><linearGradient id="masterShade" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#ffb574" stop-opacity=".25"/><stop offset="100%" stop-color="#ffb574" stop-opacity=".035"/></linearGradient></defs><g id="masterGrid"></g><path id="masterArea" fill="url(#masterShade)"/><path id="masterCurve" fill="none"/><path id="masterNeedle" stroke-dasharray="2 3"/><circle id="masterDot" r="4.6" stroke-width="1.5"/></svg>';
        const chart = graph.firstElementChild, grid = byId("masterGrid");
        const left = 38, right = 444, top = 13, bottom = 76;
        const hzToX = (hz) => left + Math.log2(hz / 125) / Math.log2(2e4 / 125) * (right - left);
        const steps = [125, 250, 500, 1e3, 2e3, 4e3, 8e3, 16e3];
        let ticks = "";
        for (const f of steps) {
          const x = hzToX(f);
          ticks += '<path d="M' + x + ' 7V76"/><text x="' + x + '" y="93" text-anchor="middle">' + (f < 1e3 ? f : f / 1e3 + "\u043A") + "</text>";
        }
        for (const db of [0, 12, 24]) {
          const y = top + db / 24 * (bottom - top);
          ticks += '<path d="M38 ' + y + 'H444"/><text x="29" y="' + (y + 3.5) + '" text-anchor="end">' + (db ? "\u2212" + db : "0 \u0434\u0411") + "</text>";
        }
        grid.innerHTML = ticks;
        range(section, "masterCutHz", "\u0427\u0430\u0441\u0442\u043E\u0442\u0430 \u0441\u0440\u0435\u0437\u0430", 4200, 300, 2e4, 10, " \u0413\u0446");
        const frequency = byId("masterCutHz");
        function plot() {
          const hz = settings.masterCutHz, fs = context?.sampleRate || 48e3;
          const active = settings.masterLP;
          bypass.setAttribute("aria-pressed", String(!!active));
          bypass.textContent = active ? "\u0412\u043A\u043B." : "\u0412\u044B\u043A\u043B.";
          section.classList.toggle("direct", !active);
          const pole = Math.tan(Math.PI * Math.min(hz / fs, 0.475));
          function yAt(f) {
            const n = Math.tan(Math.PI * Math.min(f / fs, 0.4999)) / pole;
            return top + Math.min(1, 10 * Math.log10(1 + n ** 4) / 24) * (bottom - top);
          }
          let path = "";
          for (let x2 = left; x2 <= right; x2 += 2) {
            const f = 125 * (2e4 / 125) ** ((x2 - left) / (right - left));
            path += (x2 === left ? "M" : "L") + x2 + " " + yAt(f).toFixed(2);
          }
          byId("masterArea").setAttribute("d", path + "V76H38Z");
          byId("masterCurve").setAttribute("d", path);
          const x = hzToX(hz);
          byId("masterNeedle").setAttribute("d", "M" + x + " " + yAt(hz) + "V76");
          byId("masterDot").setAttribute("cx", x);
          byId("masterDot").setAttribute("cy", yAt(hz));
          byId("masterCutHzValue").value = hz.toLocaleString("ru-RU") + " \u0413\u0446";
        }
        const updateFrequency = frequency.oninput;
        frequency.oninput = () => {
          updateFrequency();
          plot();
        };
        function shiftFrequency(e) {
          const bounds = chart.getBoundingClientRect();
          const x = (e.clientX - bounds.left) / bounds.width * 456;
          const raw = 125 * (2e4 / 125) ** ((x - left) / (right - left));
          frequency.value = Math.min(2e4, Math.max(300, Math.round(raw / 10) * 10));
          frequency.oninput();
        }
        graph.onpointerdown = (e) => {
          if (e.button !== 0) return;
          graph.setPointerCapture(e.pointerId);
          shiftFrequency(e);
        };
        graph.onpointermove = (e) => {
          if (graph.hasPointerCapture(e.pointerId)) shiftFrequency(e);
        };
        graph.ondblclick = () => frequency.ondblclick();
        bypass.onclick = () => {
          settings.masterLP = 1 - settings.masterLP;
          mixDirty = true;
          save("masterLP", settings.masterLP);
          plot();
          sync();
        };
        sliders.push(() => {
          settings.masterLP = 1;
          mixDirty = true;
          save("masterLP", 1);
          plot();
        });
        plot();
        add(tabs.Mix, "p", "", "\u0424\u0438\u043B\u044C\u0442\u0440 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u043D\u0430 \u0432\u0441\u044E \u0438\u0433\u0440\u0443 \u0438 \u0437\u0430\u043F\u0438\u0441\u044C MP4. \u0421\u0434\u0432\u0438\u043D\u044C \u0442\u043E\u0447\u043A\u0443 \u0432\u043B\u0435\u0432\u043E, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u0438\u0433\u043B\u0443\u0448\u0438\u0442\u044C \u0432\u0435\u0440\u0445. \u0412\u043A\u043B\u044E\u0447\u0438 \xAB\u041F\u043E\u0434 \u0433\u0430\u0437\u043E\u043C\xBB \u0434\u043B\u044F \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u044F.");
        add(tabs.Mix, "p", "", "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438. \u0414\u0432\u043E\u0439\u043D\u043E\u0439 \u0449\u0435\u043B\u0447\u043E\u043A \u0441\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0435\u0442 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0440\u0435\u0433\u0443\u043B\u044F\u0442\u043E\u0440.");
        for (const pipe of [false, true]) {
          const tab = pipe ? tabs.Exhaust : tabs.Motor, p = pipe ? "exhaust" : "engine";
          range(tab, pipe ? "exhaust" : "engineLevel", "\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C", pipe ? 68 : 100);
          add(tab, "h3", "", "\u042D\u043A\u0432\u0430\u043B\u0430\u0439\u0437\u0435\u0440");
          range(tab, p + "Bass", "\u041D\u0438\u0437\u043A\u0438\u0435", 0, -12, 12, 0.5, " \u0434\u0411", true);
          range(tab, p + "Mid", "\u0421\u0440\u0435\u0434\u043D\u0438\u0435", 0, -12, 12, 0.5, " \u0434\u0411", true);
          range(tab, p + "Treble", "\u0412\u044B\u0441\u043E\u043A\u0438\u0435", 0, -12, 12, 0.5, " \u0434\u0411", true);
          add(tab, "h3", "", "\u0420\u0435\u0432\u0435\u0440\u0431\u0435\u0440\u0430\u0446\u0438\u044F");
          range(tab, p + "Wet", "\u0423\u0440\u043E\u0432\u0435\u043D\u044C", pipe ? 13 : 6);
          range(tab, p + "Decay", "\u0417\u0430\u0442\u0443\u0445\u0430\u043D\u0438\u0435", pipe ? 0.54 : 0.32, 0.1, 2.5, 0.01, " \u0441");
          range(tab, p + "Damp", "\u0413\u043B\u0443\u0448\u0435\u043D\u0438\u0435 \u0412\u0427", pipe ? 64 : 58);
        }
        add(tabs.Side, "p", "", "\u041F\u043E\u043A\u0430 \u0432\u044B\u0445\u043B\u043E\u043F \u0437\u0432\u0443\u0447\u0438\u0442 \u0432\u044B\u0448\u0435 \u043F\u043E\u0440\u043E\u0433\u0430, \u043C\u043E\u0442\u043E\u0440 \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0442\u0438\u0448\u0435. \u041F\u043E\u0441\u0442\u0430\u0432\u044C \u0433\u043B\u0443\u0431\u0438\u043D\u0443 \u043D\u0430 \u043D\u043E\u043B\u044C, \u0447\u0442\u043E\u0431\u044B \u043E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u044D\u0444\u0444\u0435\u043A\u0442.");
        range(tabs.Side, "depth", "\u0413\u043B\u0443\u0431\u0438\u043D\u0430", 5, 0, 15, 0.5, " \u0434\u0411");
        range(tabs.Side, "trigger", "\u041F\u043E\u0440\u043E\u0433", -28, -48, -8, 1, " \u0434\u0411");
        range(tabs.Side, "ratio", "\u0421\u0436\u0430\u0442\u0438\u0435", 2.5, 1, 10, 0.1, "\u2009\u2236\u20091");
        range(tabs.Side, "attack", "\u0410\u0442\u0430\u043A\u0430", 24, 2, 160, 1, " \u043C\u0441");
        range(tabs.Side, "release", "\u0412\u043E\u0437\u0432\u0440\u0430\u0442", 230, 40, 1200, 10, " \u043C\u0441");
        add(tabs.Side, "p", "", "\u041C\u0435\u043D\u044C\u0448\u0435 \u0430\u0442\u0430\u043A\u0430 \u2014 \u0431\u044B\u0441\u0442\u0440\u0435\u0435 \u0443\u0441\u0442\u0443\u043F\u0430\u0435\u0442 \u043C\u043E\u0442\u043E\u0440. \u0411\u043E\u043B\u044C\u0448\u0435 \u0432\u0440\u0435\u043C\u044F \u0432\u043E\u0437\u0432\u0440\u0430\u0442\u0430 \u2014 \u043F\u043B\u0430\u0432\u043D\u0435\u0435 \u043E\u043D \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u0441\u0431\u0440\u043E\u0441\u0430 \u0433\u0430\u0437\u0430.");
        byId("resetAudio").onclick = () => {
          for (const restore of sliders) restore();
          adjust();
          sync();
        };
        const caption = byId("mixCaption"), hint = byId("mixHint");
        const describe = () => {
          caption.textContent = "\u041C\u043E\u0442\u043E\u0440 " + settings.engineLevel + "% \xB7 \u0412\u044B\u0445\u043B\u043E\u043F " + settings.exhaust + "%";
          hint.textContent = "\u0412\u0441\u0435 23 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0432 \u043E\u0434\u043D\u043E\u043C \u0444\u0430\u0439\u043B\u0435";
        };
        byId("audioPanel").addEventListener("input", describe);
        byId("resetAudio").addEventListener("click", describe);
        byId("masterLP").addEventListener("click", describe);
        describe();
        byId("saveMix").onclick = () => {
          const mix3 = { ...settings };
          if (Object.keys(mix3).length !== 23 || !Object.values(mix3).every(Number.isFinite)) {
            hint.textContent = "\u041D\u0435 \u0432\u0441\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B";
            return;
          }
          const data = JSON.stringify({ format: "severny-les-mix/1", version: 54, mix: mix3 }, null, 2);
          const link = add(byId("saveMixBox"), "a");
          const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
          link.href = url;
          link.download = "Minus-34-mix.json";
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 6e4);
          hint.textContent = "\u041F\u0440\u043E\u0432\u0435\u0440\u044C \u0444\u0430\u0439\u043B \u0432 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u0445 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0430";
        };
        switchTab("Mix");
        return plot;
      }
      const drawFilter = studioMixer ? setupMixer() : setupPlayer();
      function labels() {
        button.setAttribute("aria-pressed", String(!muted));
        button.title = tr(muted ? "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A" : "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A") + " \xB7 M";
        button.setAttribute("aria-label", button.title);
        byId("motorWave").style.display = muted ? "none" : "";
        byId("motorMute").style.display = muted ? "" : "none";
        if (!studioMixer) return;
        menu.setAttribute("aria-pressed", String(!muted));
        menu.textContent = muted ? "\u0417\u0432\u0443\u043A \u0432\u044B\u043A\u043B." : "\u0417\u0432\u0443\u043A \u0432\u043A\u043B.";
        idle.setAttribute("aria-pressed", String(preview === "idle"));
        gas.setAttribute("aria-pressed", String(preview === "gas"));
      }
      function meter(db) {
        if (!studioMixer) return;
        const x = preview && last && Number.isFinite(db) ? Math.max(0, db) : 0;
        bar.style.transform = "scaleX(" + Math.min(1, x / 15) + ")";
        reading.value = (x >= 0.05 ? "\u2212" : "") + decimal(x, 1) + " \u0434\u0411";
      }
      let entryBuffer = null, entrySource = null;
      function stopEntry() {
        if (!entrySource) return;
        entrySource.stop(context.currentTime + 0.06);
        entrySource = null;
      }
      function decodeEntry(data) {
        const clip = context.createBuffer(2, data.length / 6, 48e3);
        for (let ch = 0; ch < 2; ch++) {
          const out = clip.getChannelData(ch);
          for (let i = 0, p = ch * 3; i < out.length; i++, p += 6) {
            const v = data[p] | data[p + 1] << 8 | data[p + 2] << 16;
            out[i] = (v << 8) / 2147483648;
          }
        }
        return clip;
      }
      const canEnter = () => !window.pioneer.playing && mix2 && !muted && settings.volume && !document.hidden && read().mode === "run";
      async function enterRace() {
        if (!canEnter()) return;
        try {
          if (!entryBuffer) {
            const asked = performance.now();
            entryBuffer = decodeEntry(await getEntryPCM());
            // Звук входа уместен только в начале заезда: опоздал — пропускаем до следующего.
            if (performance.now() - asked > 1e3 || !canEnter()) return;
          }
          stopEntry();
          const src = context.createBufferSource();
          src.buffer = entryBuffer;
          src.connect(mix2);
          src.onended = () => {
            src.disconnect();
            if (entrySource === src) entrySource = null;
          };
          src.start();
          entrySource = src;
        } catch (error2) {
          console.warn("Race entry audio unavailable", error2);
        }
      }
      function adjust() {
        window.pioneer.mix(muted, settings.volume);
        if (!mix2) return;
        const { mode } = read();
        const g = (mode === "run" || mode === "audio" && preview) && !muted && !document.hidden ? settings.volume * 0.01 : 0;
        if (g === last) return;
        last = g;
        mix2.gain.setTargetAtTime(g, context.currentTime, g ? 0.017 : 9e-3);
        clearTimeout(quiet);
        if (!g) {
          stopEntry();
          meter(0);
          quiet = setTimeout(() => {
            if (!last && context.state === "running") context.suspend().catch(() => {
            });
          }, 160);
        } else if (context.state === "suspended") context.resume().catch(() => {
        });
      }
      function reset() {
        loadLayers();
        stopEntry();
        clean = true;
      }
      function sync() {
        if (!node) return;
        const { car, mode } = read();
        adjust();
        if (!last) return;
        if (mode === "audio" && preview) {
          const now = performance.now(), t = (now - since) * 1e-3;
          const ramp = Math.min(1, t * 3), phase = t % 5.8;
          const power = preview === "gas" ? ramp * (phase < 3.75 ? 0.89 + 0.1 * Math.sin(phase * 2) : 0.035) : 0;
          const rpm = preview === "idle" ? 855 + 12 * Math.sin(t * 2.7) : 1400 + (phase < 3.75 ? 3800 * phase / 3.75 : 3800 * Math.exp(-(phase - 3.75) * 2.1));
          latest = { rpm, gas: power, gear: 1, brake: 0, cut: 0, speed: 0, slip: 0, snow: 0, rough: 0, l: 0, r: 0, impact: 0, road: 0, reset: clean, preview: true };
          if (now - stamp > 75) {
            stamp = now;
            rpmLabel.textContent = Math.round(rpm / 10) * 10 + " \u043E\u0431/\u043C\u0438\u043D";
          }
        } else if (mode === "run" && car) latest = driveSoundState(car, settings.surface * 0.01, clean);
        else return;
        if (!waveReady && lastLantern && car && car.distance > lanternWaveStart - 620 && car.distance < 63300) {
          waveReady = true;
          getWavePCM().then((pcm) => attach("waveLoop", pcm), () => setTimeout(() => waveReady = false, 5e3));
        }
        latest.exhaust = settings.exhaust * 0.01;
        if (!node.port || mixDirty) latest.mix = settings;
        clean = false;
        if (node.port) {
          node.port.postMessage(latest);
          mixDirty = false;
        }
      }
      function failure() {
        muted = true;
        stop();
        labels();
        adjust();
        notify(tr("\u0417\u0432\u0443\u043A \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435"));
      }
      function attach(layer, pcm) {
        if (node.port) node.port.postMessage({ [layer]: pcm });
        else node.attachLayer[layer](pcm);
      }
      // Мотор звучит сразу, удары и щётки подключаются по мере загрузки PCM.
      // Не загрузилось — повторим при рестарте (reset).
      function loadLayers() {
        if (!node) return;
        for (const [layer, load] of [["hitPCM", getImpactPCM], ["wipers", getWiperPCM]]) {
          if (layers.has(layer)) continue;
          layers.add(layer);
          load().then((pcm) => attach(layer, pcm)).catch((error2) => {
            layers.delete(layer);
            console.warn("Sound layer unavailable", layer, error2);
          });
        }
      }
      async function start() {
        if (!context) {
          context = new AudioContext({ latencyHint: "interactive" });
          drawFilter?.();
          mix2 = context.createGain();
          mix2.gain.value = 0;
          mix2.connect(context.destination);
        }
        if (context.state !== "running") context.resume().catch(() => {
        });
        if (node || init) return;
        init = true;
        try {
          if (context.audioWorklet) {
            const code = "const createHits=(" + createImpactLayer.toString() + ");const createWipers=(" + createWiperLayer.toString() + ");const createWave=(" + createWaveLayer.toString() + ");const synth=(" + makeStraightSix.toString() + ');registerProcessor("winter-six",class extends AudioWorkletProcessor{constructor(){super();this.run=synth(sampleRate);this.port.onmessage=e=>{if(e.data.hitPCM){this.run.impactFx=createHits(sampleRate,e.data.hitPCM);return}if(e.data.wipers){this.run.wiperFx=createWipers(sampleRate,e.data.wipers);return}if(e.data.waveLoop){this.run.waveFx=createWave(sampleRate,e.data.waveLoop);return}if(this.s?.reset)e.data.reset=true;if(!e.data.mix)e.data.mix=this.s?.mix;this.s=e.data}}process(i,o){if(this.s){this.run(o[0][0],o[0][1],this.s);if(this.s.preview&&currentFrame%2048===0)this.port.postMessage(this.run.reduction)}return true}});';
            const local = location.protocol === "file:";
            const url = local ? "data:text/javascript;charset=utf-8," + encodeURIComponent(code) : URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
            try {
              await context.audioWorklet.addModule(url);
              node = new AudioWorkletNode(context, "winter-six", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
              node.onprocessorerror = failure;
              node.port.onmessage = (e) => meter(e.data);
            } catch {
              node = null;
            } finally {
              if (!local) URL.revokeObjectURL(url);
            }
          }
          if (!node) {
            const render = makeStraightSix(context.sampleRate);
            node = context.createScriptProcessor(1024, 0, 2);
            node.attachLayer = {
              hitPCM: (pcm) => render.impactFx = createImpactLayer(context.sampleRate, pcm),
              wipers: (pcm) => render.wiperFx = createWiperLayer(context.sampleRate, pcm),
              waveLoop: (pcm) => render.waveFx = createWaveLayer(context.sampleRate, pcm)
            };
            node.onaudioprocess = (e) => {
              const out = e.outputBuffer;
              if (latest) render(out.getChannelData(0), out.getChannelData(1), latest);
              if (latest?.preview) meter(render.reduction);
            };
          }
          node.connect(mix2);
          loadLayers();
          mixDirty = true;
          sync();
        } finally {
          init = null;
        }
      }
      function wake() {
        if (!muted && settings.volume && (!node || context.state !== "running")) start().catch(failure);
      }
      function stop() {
        if (!preview) return;
        preview = "";
        clean = true;
        rpmLabel.textContent = "\u2014 \u043E\u0431/\u043C\u0438\u043D";
        meter(0);
        labels();
        adjust();
      }
      function toggle() {
        muted = !muted;
        save("mute", muted ? "1" : "0");
        if (muted) stop();
        if (!muted && !settings.volume) {
          byId("volume").value = "80";
          byId("volume").oninput();
        }
        labels();
        clean = true;
        if (!muted && read().mode === "run") wake();
        adjust();
        sync();
      }
      function test(name) {
        if (preview === name) {
          stop();
          return;
        }
        if (muted) toggle();
        if (!settings.volume) {
          byId("volume").focus();
          return;
        }
        if (!preview) clean = true;
        preview = name;
        since = performance.now();
        stamp = 0;
        labels();
        wake();
        adjust();
        sync();
      }
      button.onclick = (e) => {
        e.currentTarget.blur();
        toggle();
      };
      if (studioMixer) {
        menu.onclick = button.onclick;
        idle.onclick = () => test("idle");
        gas.onclick = () => test("gas");
      }
      window.pioneer.stopEntry = stopEntry;
      window.pioneer.mix(muted, settings.volume);
      labels();
      return {
        wake,
        toggle,
        sync,
        reset,
        adjust,
        show,
        stop,
        labels,
        enterRace,
        async prefetch() {
          if (!muted) await prefetchPCM();
        },
        dispose() {
          node?.disconnect();
          if (context && context.state !== "closed") context.close().catch(() => {
          });
        },
        preset: () => ({ ...settings })
      };
    }
