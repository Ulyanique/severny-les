// @module: плеер Pioneer в Shadow DOM (окно, плейлист) (первую строку build.mjs срезает; исходник — legacy v93)
  window.pioneer = (() => {
    const host = document.createElement("div");
    host.id = "pioneer-player";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<style>__PIONEER_CSS__</style><button id="open" hidden><span>\u266B</span> Pioneer <kbd>O</kbd></button>
<dialog aria-label="\u041C\u0430\u0433\u043D\u0438\u0442\u043E\u043B\u0430 Pioneer"><section>
<header><strong>Pioneer</strong><small>MVH-150UB</small><button id="sound" aria-expanded="false" aria-controls="room"><svg viewBox="0 0 24 24"><path d="M5 3v8m0 5v5M2 14h6m4-11v3m0 5v10M9 8h6m4-5v10m0 5v3m-3-5h6"/></svg>\u0417\u0432\u0443\u043A</button><button title="\u0417\u0430\u043A\u0440\u044B\u0442\u044C \xB7 Esc" id="close" aria-label="\u0417\u0430\u043A\u0440\u044B\u0442\u044C">\xD7</button></header><div class="layout"><div class="library">
<div id="glass"><div class="top"><span id="source"></span><span id="position"></span></div>
<div id="song"></div><div id="meter" aria-hidden="true"></div><div class="top"><input id="seek" aria-label="\u041F\u0435\u0440\u0435\u043C\u043E\u0442\u043A\u0430" type="range" min="0" max="1000" value="0"><output id="clock"></output></div></div>
<div id="controls">
<button id="back" title="\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439 \xB7 [" aria-label="\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0439"><svg viewBox="0 0 24 24"><path d="M5 5h2v14H5zM20 5L8 12l12 7z"/></svg></button>
<button id="toggle"></button>
<button id="next" title="\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \xB7 ]" aria-label="\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439"><svg viewBox="0 0 24 24"><path d="M17 5h2v14h-2zM4 5l12 7-12 7z"/></svg></button>
<label>\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C <input id="gain" type="range" min="0" max="100" step="1"><output id="gainText"></output></label></div>
<div id="trunk" hidden>
<h3><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="1.5" width="18" height="21" rx="3"/><circle cx="12" cy="13" r="6.3"/><circle cx="12" cy="13" r="2.4"/><path d="M7 4.5h2m6 0h2"/></svg>\u0421\u0430\u0431\u0432\u0443\u0444\u0435\u0440 \u0432 \u0431\u0430\u0433\u0430\u0436\u043D\u0438\u043A\u0435<span id="vibration" title="\u0414\u0440\u0435\u0431\u0435\u0437\u0433 \u043E\u0431\u0448\u0438\u0432\u043A\u0438" aria-hidden="true"><i></i></span></h3>
</div><div id="mute" hidden>\u0417\u0432\u0443\u043A \u0438\u0433\u0440\u044B \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D. \u041D\u0430\u0436\u043C\u0438 M \u043F\u043E\u0441\u043B\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u044F \u043F\u043B\u0435\u0435\u0440\u0430.</div>
<input id="files" type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.opus" multiple hidden>
<button id="add">\uFF0B \u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443</button><div id="notice" role="status"></div>
<ol id="list"></ol><footer>\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438 \u0444\u0430\u0439\u043B\u044B \u0432 \u0438\u0433\u0440\u0443 \u0438\u043B\u0438 \u0432\u044B\u0431\u0435\u0440\u0438 \u0438\u0445 \u043D\u0430 \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435. \u041A\u043E\u043F\u0438\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u0432 \u043F\u0440\u043E\u0444\u0438\u043B\u0435 \u043C\u043E\u0434\u0430.</footer>
<div id="keys"><kbd>K</kbd> \u041F\u0430\u0443\u0437\u0430 <kbd>[</kbd><kbd>]</kbd> \u0422\u0440\u0435\u043A\u0438 <kbd>I</kbd> \u0423\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0439 \u0434\u043B\u044F \u043A\u0440\u0443\u043F\u043D\u043E\u0433\u043E \u043F\u043B\u0430\u043D\u0430</div>
</div><aside id="room" hidden>
<div class="row"><h2>\u0417\u0432\u0443\u043A \u0432 \u0441\u0430\u043B\u043E\u043D\u0435</h2><button id="compare" aria-pressed="false" title="\u0421\u0440\u0430\u0432\u043D\u0438\u0442\u044C \u0441 \u0438\u0441\u0445\u043E\u0434\u043D\u043E\u0439 \u0437\u0430\u043F\u0438\u0441\u044C\u044E">\u0411\u0435\u0437 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438</button></div>
<div id="profile"><button id="defaultCab">\u041C\u0435\u0441\u0442\u043E \u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044F</button><button id="customCab">\u041C\u043E\u0439 \u043F\u0440\u0435\u0441\u0435\u0442</button></div>
<div class="row cap"><span>\u042D\u043A\u0432\u0430\u043B\u0430\u0439\u0437\u0435\u0440</span><span>\u0434\u0411</span></div>
<div id="bands"></div>
<div class="cap">\u0410\u043A\u0443\u0441\u0442\u0438\u043A\u0430 \u0441\u0430\u043B\u043E\u043D\u0430</div>
<div id="parameters"></div>
<button id="keep">\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043A\u0430\u043A \u043C\u043E\u0439 \u043F\u0440\u0435\u0441\u0435\u0442</button>
<div id="feedback" aria-live="polite"></div>
</aside></div></section></dialog>`;
    const $ = (s) => shadow.querySelector(s), audio = new window.Audio(), dialog = $("dialog");
    const layout = document.createElement("style");
    layout.textContent = `
    :host{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    #open:active{transform:translateX(-50%) scale(.97)}
    @media(max-height:700px) {
      :host([data-panel]) #open {left:auto;right:16px;transform:none}
    }
    @media(max-width:840px) and (max-height:700px) {
      :host([data-panel]) #open {right:8px;font-size:0;gap:0;padding:0 10px}
      :host([data-panel]) #open kbd{display:none}
    }
    #controls,.top,#meter,#list,#bands,#gainText,#clock,#position,#vibration,kbd{direction:ltr}
    #song,li button:first-child{unicode-bidi:plaintext}
    #toggle,#back,#next,#close{flex:none}
    #source{unicode-bidi:plaintext;text-transform:none}
    #close:focus-visible,#add:focus-visible{outline:2px solid #ff966d;outline-offset:1px}
    header{direction:ltr}
    #controls label{min-width:0}
    #gain{min-width:48px}
    #trunk h3{direction:ltr;overflow-wrap:anywhere}
    #room .param>span,#trunk .param>span{overflow-wrap:anywhere}
    dialog{overflow:auto;overscroll-behavior:contain}
    #room:dir(rtl) .param input,#trunk:dir(rtl) input{direction:ltr}
    dialog[dir=rtl] #room{border-left:0;border-right:1px solid #ffffff20;padding-left:0;padding-right:16px}
    dialog[dir=rtl] #room .cap{letter-spacing:normal}
    #keys{direction:ltr}
    #keys span{display:inline-flex;align-items:center;gap:6px;max-width:100%}
    #list{text-align:start}
    :host([data-touch]) #open,:host([data-touch]) #open:active{top:var(--edgeT,12px);left:var(--edgeL,12px);bottom:auto;right:auto;transform:none;height:44px;min-width:44px;gap:6px;padding:0 12px;background:#0a0c11af;border-color:#ffffff69}
    :host([data-touch]) #open kbd,:host([data-touch]) #keys{display:none}
    :host([data-touch]) dialog{
      --margin-x:max(var(--edgeL,12px),var(--edgeR,12px));
      --margin-y:max(var(--edgeT,12px),var(--edgeB,12px));
      max-width:calc(100vw - 2 * var(--margin-x));max-height:calc(100dvh - 2 * var(--margin-y));
      touch-action:pan-y;-webkit-overflow-scrolling:touch;
    }
    :host([data-touch]) section{padding:0 14px 14px}
    :host([data-touch]) header{position:sticky;top:0;z-index:3;background:#212224;padding:6px 12px;margin:0 -14px;min-height:54px}
    :host([data-touch]) button,:host([data-touch]) #sound,:host([data-touch]) #room button{min-height:42px;touch-action:pan-y}
    :host([data-touch]) #controls button{width:42px}
    :host([data-touch]) #seek,:host([data-touch]) #gain{height:28px}
    :host([data-touch]) input[type=range]{touch-action:none}
    :host([data-touch]) #room .param input,:host([data-touch]) #trunk .param input{height:26px}
    :host([data-touch]) #room .param,:host([data-touch]) #trunk .param{margin:4px 0}
    :host([data-touch]) #bands input{width:32px;height:92px}
    :host([data-touch]) #list{max-height:clamp(100px,28dvh,238px)}
    @media(max-width:760px){
      dialog[dir=rtl] #room{padding:0;border:0}
      .wide .library #add{display:inline-flex}
      #room .row h2{font-size:16px}
      #room #compare{min-width:0;max-width:48%}
      #room .param{grid-template-columns:29% 1fr 25%}
      #trunk .param{grid-template-columns:30% 1fr 18%}
      #bands label{min-width:0;font-size:11px}
      #bands{padding-inline:3px}
      #song{font-size:18px}
      #gain{width:82px}
    }
    @media(max-width:490px) {
      #controls{flex-wrap:wrap;justify-content:center;gap:8px}
      #controls label{margin:0;flex:0 0 100%}
      #controls #gain{flex:1}
      #glass{padding:10px 12px;margin:8px 0}
      #sound{padding-inline:8px}
      #close{padding:0;width:40px}
      #vibration{width:34px;flex-shrink:0}
      .top{font-size:11px;gap:4px;letter-spacing:0}
    }
    @media(max-width:375px) {
      :host([data-touch]) #open {font-size:0;gap:0}
      #sound svg{display:none}
      #bands label{font-size:10px}
    }
  `;
    shadow.append(layout);
    const t = pioneerCopy;
    const touch = document.documentElement.classList.contains("handheld");
    host.toggleAttribute("data-touch", touch);
    let currentLanguage = "", pauseButton;
    const unitDB = () => northLocale.langCode() === "ru" ? "\u0434\u0411" : "dB";
    function labels() {
      const code = northLocale.langCode(), ru = code === "ru";
      const key = (en, cyr) => ru ? en + " / " + cyr : en;
      const hint = (id, shortcut) => t(id) + (touch ? "" : " \xB7 " + shortcut);
      const set = (selector, text) => {
        const node = Array.from($(selector).childNodes).find((n) => n.nodeType === 3 && n.data.trim());
        if (node) node.data = text;
      };
      currentLanguage = code;
      dialog.dir = code === "ar" ? "rtl" : "ltr";
      dialog.setAttribute("aria-label", t("radio"));
      $("#open").title = hint("open", key("O", "\u0429"));
      $("#open").setAttribute("aria-label", $("#open").title);
      if (pauseButton) pauseButton.setAttribute("aria-label", t("radio"));
      for (const [id, title2, shortcut] of [["close", "close", "Esc"], ["back", "prev", key("[", "\u0425")], ["next", "next", key("]", "\u042A")]]) {
        const el = $("#" + id);
        el.title = hint(title2, shortcut);
        el.setAttribute("aria-label", t(title2));
      }
      $("#seek").setAttribute("aria-label", t("seek"));
      $("#vibration").title = t("rattle");
      $("#compare").title = t("compare");
      set("#sound", t("sound"));
      set("#controls label", t("volume"));
      set("#trunk h3", t("trunk"));
      $("#mute").textContent = t("mute");
      $("#add").textContent = "\uFF0B " + t("add");
      $("footer").textContent = (touch ? "" : t("drop") + " ") + t("storage");
      const keys = $("#keys");
      keys.replaceChildren();
      for (const [id, ...caps] of [["playPause", key("K", "\u041B")], ["tracks", key("[", "\u0425"), key("]", "\u042A")], ["zoom", key("I", "\u0428")]]) {
        const group = document.createElement("span");
        for (const cap of caps) {
          const kbd = document.createElement("kbd");
          kbd.textContent = cap;
          group.append(kbd);
        }
        group.append(t(id));
        keys.append(group);
      }
      $("#room h2").textContent = t("cabin");
      $("#defaultCab").textContent = t("driver");
      $("#customCab").textContent = t("mine");
      $("#room .row.cap span:first-child").textContent = t("eq");
      $("#room .row.cap span:last-child").textContent = unitDB();
      $("#room .cap:not(.row)").textContent = t("acoustics");
      $("#keep").textContent = t("save");
      for (const { id, range, name, help } of slots) {
        const hz = bands.find((x) => x[0] === id)?.[1];
        name.textContent = hz ? hz < 1e3 ? hz + (ru ? " \u0413\u0446" : " Hz") : northLocale.localNumber(hz / 1e3) + (ru ? " \u043A\u0413\u0446" : " kHz") : t(id);
        range.parentElement.title = ru ? help : name.textContent;
        range.setAttribute("aria-label", range.parentElement.title);
      }
      warn2("");
      applyTuning();
      rows();
    }
    function bindButtons() {
      if (touch) {
        const button = document.createElement("button");
        button.type = "button";
        button.id = "pioneerPause";
        button.setAttribute("aria-haspopup", "dialog");
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V5l12-2v12m-12 2a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0m12-2a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0"/></svg><span>Pioneer</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
        button.onclick = show;
        pauseButton = button;
        document.getElementById("openAudio")?.after(button);
      }
      labels();
    }
    let list = [], idx = -1, url = "", dirty = () => {
    }, mode = () => "", busy = () => true, pauseGame = () => {
    }, focus = false;
    let muted = false, master = 0.8, ctx, lcd, oldFrame = "", seq = 0, broken = false, toggleMaster = () => {
    }, fullscreen = () => {
    };
    const read = (k, d) => {
      try {
        return localStorage.getItem("minus34.v1.mvh." + k) ?? d;
      } catch {
        return d;
      }
    };
    const save = (k, v) => {
      try {
        localStorage.setItem("minus34.v1.mvh." + k, v);
      } catch {
      }
    };
    const items = () => list[idx], playing = () => !audio.paused && !audio.ended;
    const pad = (x) => String(x).padStart(2, "0"), duration = (t2) => Number.isFinite(t2) ? Math.floor(t2 / 60) + ":" + pad(Math.floor(t2 % 60)) : "0:00";
    const warn2 = (t2) => {
      $("#notice").textContent = t2;
    };
    const factory = { bass: 2, low: 0.5, mid: 0.5, voice: 1, air: -1, body: 45, space: 32, rear: 24, pan: 0, sub: 35, rattle: 24, threshold: 50 };
    const bands = [["bass", 80, "lowshelf"], ["low", 250, "peaking"], ["mid", 1e3, "peaking"], ["voice", 3150, "peaking"], ["air", 1e4, "highshelf"]];
    function createCabin(ac, source) {
      const sampleRate = ac.sampleRate;
      const gain = (v = 1) => {
        const a = ac.createGain();
        a.gain.value = v;
        return a;
      };
      const filter = (type, hz, q = 0.85) => {
        const a = ac.createBiquadFilter();
        a.type = type;
        a.frequency.value = Math.min(hz, sampleRate * 0.46);
        a.Q.value = q;
        return a;
      };
      const delay = (ms) => {
        const a = ac.createDelay(0.05);
        a.delayTime.value = ms / 1e3;
        return a;
      };
      const wire = (...nodes) => {
        for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]);
        return nodes.at(-1);
      };
      const set = (param, v, instant = false) => {
        if (instant) param.value = v;
        else param.setTargetAtTime(v, ac.currentTime, 0.018);
      };
      const stereo = gain();
      stereo.channelCount = 2;
      stereo.channelCountMode = "explicit";
      const eq = bands.map(([, hz, type]) => filter(type, hz, 1.05));
      const box = filter("peaking", 116, 1.14);
      const equalized = wire(stereo, ...eq);
      const cabin = wire(equalized, filter("highpass", 42, -1), box, filter("lowpass", 15300, -1));
      const sides = ac.createChannelSplitter(2), pair = ac.createChannelMerger(2);
      cabin.connect(sides);
      const front = [], rear = [];
      for (let i = 0; i < 2; i++) {
        const channel = gain();
        sides.connect(channel, i);
        const near = wire(channel, delay((i ? 1.32 : 0.87 + 0.24) / 0.343), gain());
        const back = wire(channel, filter("lowpass", 5500, -2), delay((i ? 1.76 : 1.43) / 0.343), gain());
        front.push(near);
        rear.push(back);
        for (const path of [near, back]) {
          path.connect(pair, 0, i);
          wire(path, filter("lowpass", 2450, -2), delay(0.41), gain(0.13)).connect(pair, 0, 1 - i);
        }
      }
      const impulse = ac.createBuffer(2, Math.ceil(sampleRate * 0.105), sampleRate);
      for (let i = 0; i < 2; i++) {
        const b = impulse.getChannelData(i);
        const taps = i ? [[2.6, 0.47], [4.8, -0.35], [7.1, 0.29], [11.3, 0.19], [16, -0.12]] : [[1.8, 0.46], [4.1, -0.38], [6.5, 0.27], [9.2, 0.22], [14.5, -0.13]];
        for (const [ms, v] of taps) b[Math.round(sampleRate * ms / 1e3)] = v;
        let seed = 2147 + i;
        for (let j = Math.ceil(sampleRate * 9e-3); j < b.length; j++) {
          seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
          b[j] += (seed / 2147483648 - 1) * 0.025 * Math.sqrt(48e3 / sampleRate) * Math.exp(-(j / sampleRate - 9e-3) * 62);
        }
      }
      const ir = ac.createConvolver();
      ir.normalize = false;
      ir.buffer = impulse;
      const reflection = wire(pair, filter("highpass", 155, -2), filter("lowpass", 5400, -3), ir, gain(0));
      const spatial = gain(), dry = gain(0), bus = gain(), split = ac.createChannelSplitter(2), join = ac.createChannelMerger(2);
      wire(pair, spatial, bus);
      reflection.connect(spatial);
      const mono = gain();
      mono.channelCount = 1;
      mono.channelCountMode = "explicit";
      const woofer = wire(
        equalized,
        mono,
        filter("highpass", 24, -3),
        filter("lowpass", 84, -3),
        filter("lowpass", 84, -3),
        delay(1.86 / 0.343),
        gain(0)
      );
      woofer.connect(spatial);
      const contact = ac.createWaveShaper();
      contact.oversample = "2x";
      contact.curve = Float32Array.from({ length: 4097 }, (_, i) => {
        const x = i / 2048 - 1, d = Math.abs(x) - (x > 0 ? 0.19 : 0.24);
        if (d <= 0) return 0;
        const hit = 1 - Math.exp(-d * 36);
        return Math.sign(x) * hit * hit * (0.36 + 0.64 * Math.exp(-d * 11));
      });
      const sensitivity = gain(0), pressure = gain(0), trim = gain(0);
      const vibrations = wire(woofer, pressure, sensitivity, contact, filter("highpass", 204, -4), trim);
      const shelf = ac.createChannelMerger(2);
      for (let i = 0; i < 2; i++) {
        const side = wire(vibrations, delay(i ? 2.45 : 1.55));
        wire(side, filter("bandpass", i ? 324 : 261, 4.7), gain(0.8)).connect(shelf, 0, i);
        wire(side, filter("bandpass", i ? 673 : 557, 7.3), gain(0.59)).connect(shelf, 0, i);
        wire(side, filter("bandpass", i ? 1250 : 1090, 9), gain(0.34)).connect(shelf, 0, i);
      }
      const shake = ac.createAnalyser();
      shake.fftSize = 1024;
      vibrations.connect(shake);
      shelf.connect(spatial);
      const impactData = new Float32Array(shake.fftSize);
      let impact = 0;
      function impactLevel() {
        shake.getFloatTimeDomainData(impactData);
        let max = 0;
        for (let i = 0; i < impactData.length; i++) max = Math.max(max, Math.abs(impactData[i]));
        impact = Math.max(impact * 0.65, Math.min(1, max * 10));
        return impact;
      }
      wire(stereo, dry, bus);
      bus.connect(split);
      const balance = [gain(), gain()];
      balance.forEach((g, i) => {
        split.connect(g, i);
        g.connect(join, 0, i);
      });
      const ceiling = ac.createWaveShaper();
      ceiling.curve = Float32Array.from({ length: 8193 }, (_, i) => {
        const x = i / 2048 - 2, a = Math.abs(x);
        return a < 0.78 ? x : Math.sign(x) * (0.78 + 0.2 * Math.tanh((a - 0.78) / 0.2));
      });
      const output = gain(0), channels = ac.createChannelSplitter(2), dest = ac.createChannelMerger(2);
      wire(join, output, ceiling, channels);
      const probes = [ac.createAnalyser(), ac.createAnalyser()];
      for (let i = 0; i < 2; i++) {
        const a = probes[i];
        a.fftSize = 2048;
        channels.connect(a, i);
        a.connect(dest, 0, i);
      }
      dest.connect(ac.destination);
      source.connect(stereo);
      const samples = new Float32Array(2048);
      let envelope = 0, stamp = 0, peakHold = 0, holdUntil = 0;
      function level(now, active) {
        if (!active || ac.state !== "running") {
          envelope = peakHold = holdUntil = 0;
          stamp = now;
          return [0, 0];
        }
        let energy = 0, peak = 0;
        for (const a of probes) {
          a.getFloatTimeDomainData(samples);
          for (let i = 0; i < samples.length; i++) {
            const x = samples[i];
            energy += x * x;
            peak = Math.max(peak, Math.abs(x));
          }
        }
        const rms = Math.sqrt(energy / (2 * samples.length)), amp = 0.68 * rms + 0.32 * peak;
        const dt = Math.max(1e-3, Math.min(0.1, (now - stamp) / 1e3));
        stamp = now;
        const goal = amp < 5e-4 ? 0 : Math.min(1, Math.pow(amp / 0.37, 0.54));
        envelope += (goal - envelope) * (1 - Math.exp(-dt / (goal > envelope ? 0.017 : 0.098)));
        if (envelope > peakHold) {
          peakHold = envelope;
          holdUntil = now + 120;
        } else if (now > holdUntil) peakHold = Math.max(envelope, peakHold - dt * 1.35);
        return [Math.round(envelope * 28), Math.round(peakHold * 28)];
      }
      return {
        ac,
        level,
        impactLevel,
        volume(value, instant = false) {
          set(output.gain, value * 0.5, instant);
          set(pressure.gain, value, instant);
        },
        tune(p, bypass, instant = false) {
          eq.forEach((node, i) => set(node.gain, p[bands[i][0]], instant));
          set(box.gain, p.body * 0.055, instant);
          set(woofer.gain, -1.69 * p.sub / 100, instant);
          set(sensitivity.gain, 2.52 * Math.pow(6, (50 - p.threshold) / 100), instant);
          set(trim.gain, p.rattle * 0.0175, instant);
          const fade = p.rear * 0.01;
          for (let i = 0; i < 2; i++) {
            set(front[i].gain, (i ? 0.91 : 0.98) * Math.cos(fade * Math.PI / 2), instant);
            set(rear[i].gain, (i ? 0.87 : 0.94) * Math.sin(fade * Math.PI / 2) * (0.54 + 0.46 * fade), instant);
            const cut = Math.max(0, (i ? -p.pan : p.pan) / 100);
            set(balance[i].gain, bypass ? 1 : Math.cos(cut * Math.PI / 2), instant);
          }
          set(reflection.gain, p.space * 85e-4, instant);
          set(spatial.gain, bypass ? 0 : 0.977, instant);
          set(dry.gain, bypass ? 1 : 0, instant);
        }
      };
    }
    let engine = null, settings = { ...factory }, unprocessed = false, volume = 0.36;
    function enableAudio() {
      if (!engine) {
        const ac = new window.AudioContext({ latencyHint: "interactive" });
        const input = ac.createGain();
        try {
          const graph = createCabin(ac, input);
          graph.tune(settings, unprocessed, true);
          graph.volume(muted ? 0 : volume, true);
          ac.createMediaElementSource(audio).connect(input);
          engine = graph;
          audio.volume = 1;
          audio.muted = false;
        } catch (err) {
          ac.close();
          throw err;
        }
      }
      if (engine.ac.state === "suspended") engine.ac.resume().catch(() => warn2(t("resume")));
    }
    const bar = { value: 0 }, crest = { value: 0 };
    let timer = 0;
    function refreshLevel() {
      timer = 0;
      const [n, h] = engine ? engine.level(performance.now(), playing() && !muted && volume > 0) : [0, 0];
      if (dialog.open && !$("#trunk").hidden) {
        const shake = engine && playing() && !muted && !unprocessed && volume > 0 && settings.sub && settings.rattle ? engine.impactLevel() : 0;
        $("#vibration i").style.transform = "scaleX(" + shake.toFixed(2) + ")";
      }
      if (n !== bar.value || h !== crest.value) {
        bar.value = n;
        crest.value = h;
        if (mode() === "run") dirty();
        if (dialog.open) showLevel(n, h);
      }
      if (playing() && !document.hidden) timer = setTimeout(refreshLevel, 33);
    }
    function wakeLevel() {
      clearTimeout(timer);
      refreshLevel();
    }
    audio.addEventListener("playing", wakeLevel);
    audio.addEventListener("pause", wakeLevel);
    document.addEventListener("visibilitychange", wakeLevel);
    function linkLevel(material) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uVUMain = bar;
        shader.uniforms.uVUHold = crest;
        const marker = "#include <emissivemap_fragment>";
        shader.fragmentShader = "uniform float uVUMain;\nuniform float uVUHold;\n" + shader.fragmentShader.replace(marker, marker + "\nvec2 mvh=vec2(vEmissiveMapUv.x*1344.,(1.-vEmissiveMapUv.y)*320.);\nfloat strip=mvh.x-180.+.14*(mvh.y-202.);\nif(mvh.y>28. && mvh.y<81. && strip>=-2. && strip<448.){\nfloat segment=floor((strip+2.)/16.)+1.;\nif(segment>uVUMain && abs(segment-uVUHold)>.4)totalEmissiveRadiance=max(totalEmissiveRadiance*.044,vec3(.0036,.005,.0075));\n}\n");
      };
      material.customProgramCacheKey = () => "mvh-level-v1";
    }
    const lights = Array.from({ length: 28 }, () => $("#meter").appendChild(document.createElement("i")));
    function showLevel(n, h) {
      for (let i = 0; i < lights.length; i++) {
        const c = i < n ? "lit" : i + 1 === h ? "hold" : "";
        if (lights[i].className !== c) lights[i].className = c;
      }
    }
    const slots = [], presetKey = "minus34.v1.mvh.sound.driver.v1";
    let saved = null;
    function slider(id, title2, lower, upper, step2, format, vertical, help) {
      const row = document.createElement("label"), name = document.createElement("span"), range = document.createElement("input"), out = document.createElement("output");
      row.className = vertical ? "band" : "param";
      row.title = help;
      name.textContent = title2;
      Object.assign(range, { id: "tune-" + id, type: "range", min: lower, max: upper, step: step2 });
      range.setAttribute("aria-label", help);
      if (vertical) range.setAttribute("aria-orientation", "vertical");
      row.append(...vertical ? [out, range, name] : [name, range, out]);
      $(vertical ? "#bands" : ["sub", "rattle", "threshold"].includes(id) ? "#trunk" : "#parameters").append(row);
      slots.push({ id, range, out, format, lower, upper, name, help });
      range.oninput = () => {
        settings[id] = Number(range.value);
        unprocessed = false;
        applyTuning();
      };
      range.ondblclick = () => {
        settings[id] = vertical ? 0 : factory[id];
        unprocessed = false;
        applyTuning();
      };
    }
    const tones = ["\u0413\u043B\u0443\u0431\u043E\u043A\u0438\u0439 \u0431\u0430\u0441", "\u0422\u0435\u043F\u043B\u043E\u0442\u0430 \u0438 \u043D\u0438\u0436\u043D\u044F\u044F \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0430", "\u0421\u0435\u0440\u0435\u0434\u0438\u043D\u0430", "\u0420\u0430\u0437\u0431\u043E\u0440\u0447\u0438\u0432\u043E\u0441\u0442\u044C \u0432\u043E\u043A\u0430\u043B\u0430", "\u0412\u0435\u0440\u0445\u043D\u0438\u0435 \u0447\u0430\u0441\u0442\u043E\u0442\u044B"];
    bands.forEach(([id, hz], i) => {
      const label = hz < 1e3 ? hz + " \u0413\u0446" : (hz / 1e3).toLocaleString("ru-RU") + " \u043A\u0413\u0446";
      slider(id, label, -9, 9, 0.5, (n) => (n > 0 ? "+" : "") + northLocale.localNumber(n), true, label + " \xB7 " + tones[i]);
    });
    slider("body", "\u0420\u0435\u0437\u043E\u043D\u0430\u043D\u0441", 0, 100, 1, (x) => x + "%", false, "\u0423\u0441\u0438\u043B\u0435\u043D\u0438\u0435 \u043D\u0438\u0437\u043A\u0438\u0445 \u0447\u0430\u0441\u0442\u043E\u0442 \u0432 \u0441\u0430\u043B\u043E\u043D\u0435");
    slider("space", "\u041E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u044F", 0, 100, 1, (x) => x + "%", false, "\u041A\u043E\u0440\u043E\u0442\u043A\u0438\u0435 \u043E\u0442\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043E\u0442 \u0441\u0442\u0451\u043A\u043E\u043B, \u0434\u0432\u0435\u0440\u0435\u0439 \u0438 \u043A\u0440\u044B\u0448\u0438");
    slider("rear", "\u041F\u0435\u0440\u0435\u0434 / \u0437\u0430\u0434", 0, 100, 1, (x) => 100 - x + " / " + x, false, "\u0421\u043B\u0435\u0432\u0430 \u043F\u0435\u0440\u0435\u0434\u043D\u0438\u0435 \u0434\u0438\u043D\u0430\u043C\u0438\u043A\u0438, \u0441\u043F\u0440\u0430\u0432\u0430 \u0437\u0430\u0434\u043D\u0438\u0435");
    slider("pan", "\u0411\u0430\u043B\u0430\u043D\u0441", -100, 100, 1, (x) => x ? t(x < 0 ? "left" : "right") + " " + Math.abs(x) : t("center"), false, "\u0411\u0430\u043B\u0430\u043D\u0441 \u043C\u0435\u0436\u0434\u0443 \u043B\u0435\u0432\u043E\u0439 \u0438 \u043F\u0440\u0430\u0432\u043E\u0439 \u0441\u0442\u043E\u0440\u043E\u043D\u043E\u0439");
    slider("sub", "\u041C\u043E\u0449\u043D\u043E\u0441\u0442\u044C", 0, 100, 1, (x) => x ? x + "%" : t("off"), false, "\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0441\u0430\u0431\u0432\u0443\u0444\u0435\u0440\u0430 \u0432 \u0431\u0430\u0433\u0430\u0436\u043D\u0438\u043A\u0435. \u041D\u043E\u043B\u044C \u043E\u0442\u043A\u043B\u044E\u0447\u0430\u0435\u0442 \u0438 \u0434\u0440\u0435\u0431\u0435\u0437\u0433.");
    slider("rattle", "\u0414\u0440\u0435\u0431\u0435\u0437\u0433", 0, 100, 1, (x) => x ? x + "%" : t("off"), false, "\u0414\u0440\u0435\u0431\u0435\u0437\u0433 \u043E\u0431\u0448\u0438\u0432\u043A\u0438 \u0438 \u0437\u0430\u0434\u043D\u0435\u0439 \u043F\u043E\u043B\u043A\u0438 \u043D\u0430 \u0441\u0438\u043B\u044C\u043D\u044B\u0445 \u0431\u0430\u0441\u0430\u0445");
    slider("threshold", "\u041F\u043E\u0440\u043E\u0433", 0, 100, 1, (x) => x + "%", false, "\u0427\u0435\u043C \u0432\u044B\u0448\u0435 \u043F\u043E\u0440\u043E\u0433, \u0442\u0435\u043C \u0441\u0438\u043B\u044C\u043D\u0435\u0435 \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u0431\u0430\u0441 \u0434\u043B\u044F \u0434\u0440\u0435\u0431\u0435\u0437\u0433\u0430");
    const same = (p) => p && slots.every(({ id }) => p[id] === settings[id]);
    function applyTuning(message = "") {
      for (const { id, range, out, format } of slots) {
        range.value = settings[id];
        out.textContent = format(settings[id]);
        range.setAttribute("aria-valuetext", out.textContent + (range.parentElement.className === "band" ? " " + unitDB() : ""));
      }
      $("#tune-rattle").disabled = settings.sub === 0;
      $("#tune-threshold").disabled = !settings.sub || !settings.rattle;
      if (!settings.sub || !settings.rattle || unprocessed) $("#vibration i").style.transform = "scaleX(0)";
      engine?.tune(settings, unprocessed);
      const mine = !!same(saved), base = Boolean(same(factory));
      $("#defaultCab").setAttribute("aria-pressed", String(base && !mine && !unprocessed));
      $("#customCab").disabled = !saved;
      $("#customCab").setAttribute("aria-pressed", String(mine && !unprocessed));
      $("#compare").setAttribute("aria-pressed", String(unprocessed));
      $("#compare").textContent = t(unprocessed ? "restore" : "compare");
      $("#keep").disabled = unprocessed;
      const hint = $("#feedback");
      hint.classList.toggle("ok", mine && !unprocessed);
      hint.textContent = message || t(unprocessed ? "original" : mine ? "active" : !saved && base ? "live" : "keep");
    }
    try {
      const candidate = JSON.parse(localStorage.getItem(presetKey) ?? localStorage.getItem("mvh.sound.driver.v1"));
      if (candidate) for (const id of ["sub", "rattle", "threshold"]) candidate[id] ??= factory[id];
      if (candidate && slots.every(({ id, lower, upper }) => Number.isFinite(candidate[id]) && candidate[id] >= lower && candidate[id] <= upper)) {
        saved = { ...candidate };
        settings = { ...saved };
      }
    } catch {
    }
    $("#defaultCab").onclick = () => {
      settings = { ...factory };
      unprocessed = false;
      applyTuning();
    };
    $("#customCab").onclick = () => {
      if (saved) {
        settings = { ...saved };
        unprocessed = false;
        applyTuning();
      }
    };
    $("#compare").onclick = () => {
      unprocessed = !unprocessed;
      applyTuning();
    };
    $("#keep").onclick = () => {
      try {
        const data = JSON.stringify(settings);
        localStorage.setItem(presetKey, data);
        if (localStorage.getItem(presetKey) !== data) throw Error("Preset storage failed");
        saved = { ...settings };
        applyTuning(t("saved"));
      } catch {
        applyTuning(t("temporary"));
      }
    };
    $("#sound").onclick = () => {
      const expand = $("#room").hidden;
      $("#trunk").hidden = !expand;
      $("#room").hidden = !expand;
      dialog.classList.toggle("wide", expand);
      $("#sound").setAttribute("aria-expanded", String(expand));
      dialog.scrollTop = 0;
      if (!expand && unprocessed) {
        unprocessed = false;
        applyTuning();
      }
    };
    dialog.addEventListener("close", () => {
      if (unprocessed) {
        unprocessed = false;
        applyTuning();
      }
    });
    applyTuning();
    $("#gain").value = read("volume", "45");
    function mix(m, v) {
      const prev = muted ? 0 : volume;
      muted = !!m;
      master = Math.max(0, Math.min(1, Number(v || 0) / 100));
      volume = master * Number($("#gain").value) / 100;
      if (engine) {
        if (prev !== (muted ? 0 : volume)) engine.volume(muted ? 0 : volume);
      } else {
        audio.muted = muted;
        audio.volume = volume;
      }
      const pct = $("#gain").value + "%";
      if ($("#gainText").textContent !== pct) $("#gainText").textContent = pct;
      if ($("#mute").hidden !== (!muted && master !== 0)) $("#mute").hidden = !muted && master !== 0;
    }
    $("#gain").oninput = () => {
      save("volume", $("#gain").value);
      mix(muted, master * 100);
    };
    const db = new Promise((resolve) => {
      try {
        const req = indexedDB.open("PioneerLocal", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("tracks", { keyPath: "id" });
        req.onsuccess = () => resolve(req.result);
        req.onerror = req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    async function storage(op, value) {
      const base = await db;
      if (!base) throw Error("Storage unavailable");
      return new Promise((ok, no) => {
        const tx = base.transaction("tracks", op === "getAll" ? "readonly" : "readwrite");
        const table = tx.objectStore("tracks"), req = op === "getAll" ? table.getAll() : table[op](value);
        tx.oncomplete = () => ok(req.result);
        tx.onabort = tx.onerror = () => no(tx.error);
      });
    }
    async function title(file) {
      const fallback = file.name.replace(/\.[^.]+$/, "").replace(/_/g, " ").trim() || file.name;
      if (!/\.mp3$/i.test(file.name)) return fallback;
      try {
        const b = new Uint8Array(await file.slice(0, 524288).arrayBuffer()), n = (at, count = 4, sync = false) => {
          let x = 0;
          for (let i = 0; i < count; i++) x = x * (sync ? 128 : 256) + b[at + i];
          return x;
        };
        if (n(0, 3) !== 4801587 || ![3, 4].includes(b[3])) return fallback;
        let p = 10, limit = Math.min(n(6, 4, true) + 10, b.length), fields = {};
        if (b[5] & 64) p += n(p, 4, b[3] === 4) + (b[3] === 3 ? 4 : 0);
        while (p + 10 <= limit && b[p]) {
          const id = String.fromCharCode(...b.slice(p, p + 4)), len = n(p + 4, 4, b[3] === 4);
          p += 10;
          if (!len || p + len > limit) break;
          if ((id === "TIT2" || id === "TPE1") && len < 8192) {
            const codec = ["windows-1252", b[p + 1] === 254 ? "utf-16be" : "utf-16le", "utf-16be", "utf-8"][b[p]];
            fields[id] = new TextDecoder(codec).decode(b.slice(p + 1, p + len)).split("\0")[0].trim();
          }
          p += len;
        }
        return fields.TIT2 ? [fields.TPE1, fields.TIT2].filter(Boolean).join(" \u2014 ").slice(0, 250) : fallback;
      } catch {
        return fallback;
      }
    }
    function progress() {
      const t2 = audio.currentTime, len = audio.duration;
      $("#clock").textContent = duration(t2) + " / " + duration(len);
      $("#seek").disabled = !(len > 0);
      $("#seek").value = len ? Math.round(t2 / len * 1e3) : 0;
    }
    function status() {
      $("#song").textContent = items()?.name || t("empty");
      $("#position").textContent = items() ? pad(idx + 1) + " / " + pad(list.length) : "USB";
      $("#toggle").innerHTML = playing() ? '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z"/></svg>';
      $("#toggle").title = t(playing() ? "pause" : "play") + (touch ? "" : " \xB7 K");
      $("#toggle").setAttribute("aria-label", $("#toggle").title);
      $("#back").disabled = $("#next").disabled = !items();
      $("#source").textContent = t(broken ? "error" : playing() ? "playing" : items() ? "pause" : "library");
      $("#list").querySelectorAll("li").forEach((el, i) => el.classList.toggle("active", i === idx));
      progress();
      oldFrame = "";
      draw();
    }
    function rows() {
      const target = $("#list");
      target.replaceChildren();
      list.forEach((track, i) => {
        const row = document.createElement("li"), song = document.createElement("button"), remove = document.createElement("button");
        song.textContent = track.name;
        song.title = track.name;
        song.dataset.index = pad(i + 1);
        song.onclick = () => i === idx ? toggle() : select(i, true);
        remove.textContent = "\xD7";
        remove.title = t("remove");
        remove.setAttribute("aria-label", remove.title + " \u2014 " + track.name);
        remove.onclick = () => {
          const was = playing();
          list.splice(i, 1);
          if (i === idx) select(Math.min(i, list.length - 1), was);
          else if (i < idx) idx--;
          rows();
          storage("delete", track.id).catch(() => warn2(t("playlistError")));
        };
        row.append(song, remove);
        target.append(row);
      });
      status();
    }
    function fail() {
      if (!items()) return;
      broken = true;
      warn2(t("badFile", items().name));
      status();
    }
    async function play() {
      if (!items()) return $("#files").click();
      const ticket = seq;
      try {
        enableAudio();
      } catch (err) {
        console.error("Pioneer audio", err);
        warn2(t("fallback"));
      }
      try {
        window.pioneer.stopEntry?.();
        await audio.play();
      } catch (e) {
        if (ticket === seq && e.name !== "AbortError") fail();
      }
    }
    function select(i, go) {
      seq++;
      audio.pause();
      broken = false;
      warn2("");
      if (url) {
        URL.revokeObjectURL(url);
        url = "";
      }
      idx = i;
      if (items()) {
        url = URL.createObjectURL(items().file);
        audio.src = url;
        save("current", items().id);
        if (go) play();
      } else {
        audio.removeAttribute("src");
        audio.load();
      }
      status();
    }
    function toggle() {
      if (playing()) audio.pause();
      else if (broken) select(idx, true);
      else play();
    }
    function step(delta) {
      if (list.length) select((idx + delta + list.length) % list.length, true);
    }
    audio.onended = () => step(1);
    audio.onplay = audio.onpause = audio.onloadedmetadata = status;
    audio.onerror = () => {
      if (url && audio.src === url) fail();
    };
    audio.ontimeupdate = progress;
    $("#seek").oninput = () => {
      if (audio.duration) audio.currentTime = audio.duration * $("#seek").value / 1e3;
      progress();
    };
    $("#toggle").onclick = toggle;
    $("#next").onclick = () => step(1);
    $("#back").onclick = () => step(-1);
    $("#add").onclick = () => $("#files").click();
    const ready = storage("getAll").then((saved2) => {
      list = saved2.sort((a, b) => a.order - b.order);
      if (list.length) select(Math.max(0, list.findIndex((t2) => t2.id === read("current", ""))), false);
      rows();
    }).catch(() => {
      rows();
      warn2(t("session"));
    });
    async function add(files) {
      await ready;
      const valid = Array.from(files).filter((f) => f.size > 0 && (/\.(mp3|wav|flac|m4a|ogg|opus|aac|webm|oga)$/i.test(f.name) || f.type.startsWith("audio/")));
      if (!valid.length) return warn2(t("choose"));
      let first = -1, lost = false;
      $("#add").disabled = true;
      for (const file of valid) {
        const id = file.name + "|" + file.size + "|" + file.lastModified;
        if (list.some((x) => x.id === id)) continue;
        const item = { id, name: await title(file), file, order: Math.max(Date.now(), (list.at(-1)?.order || 0) + 1) };
        list.push(item);
        if (first === -1) {
          first = list.length - 1;
          rows();
          if (!playing()) select(first, true);
        }
        try {
          await storage("put", item);
        } catch {
          lost = true;
        }
      }
      rows();
      $("#add").disabled = false;
      if (lost) warn2(t("noSpace"));
      else if (first < 0) warn2(t("duplicate"));
    }
    $("#files").onchange = (e) => {
      const files = Array.from(e.target.files);
      e.target.value = "";
      if (files.length) add(files);
    };
    for (const type of ["dragover", "drop"]) window.addEventListener(type, (e) => {
      e.preventDefault();
      if (type === "drop" && e.dataTransfer.files.length) {
        if (!dialog.open) show();
        if (dialog.open) add(e.dataTransfer.files);
      }
    });
    const glyphs = {
      " ": [0, 0, 0, 0, 0, 0, 0, 0, 0],
      "-": [0, 0, 0, 0, 31, 0, 0, 0, 0],
      "0": [14, 17, 17, 19, 21, 25, 17, 17, 14],
      "1": [4, 12, 4, 4, 4, 4, 4, 4, 14],
      "2": [14, 17, 1, 1, 2, 4, 8, 16, 31],
      "3": [30, 1, 1, 1, 14, 1, 1, 1, 30],
      "4": [2, 6, 10, 18, 18, 31, 2, 2, 2],
      "5": [31, 16, 16, 16, 30, 1, 1, 1, 30],
      "6": [14, 16, 16, 16, 30, 17, 17, 17, 14],
      "7": [31, 1, 1, 2, 2, 4, 4, 8, 8],
      "8": [14, 17, 17, 17, 14, 17, 17, 17, 14],
      "9": [14, 17, 17, 17, 15, 1, 1, 1, 14],
      A: [14, 17, 17, 17, 31, 17, 17, 17, 17],
      B: [30, 9, 9, 9, 14, 9, 9, 9, 30],
      C: [15, 16, 16, 16, 16, 16, 16, 16, 15],
      D: [30, 9, 9, 9, 9, 9, 9, 9, 30],
      E: [15, 16, 16, 16, 31, 16, 16, 16, 15],
      F: [15, 16, 16, 16, 31, 16, 16, 16, 16],
      G: [15, 16, 16, 16, 23, 17, 17, 17, 15],
      H: [17, 17, 17, 17, 31, 17, 17, 17, 17],
      I: [14, 4, 4, 4, 4, 4, 4, 4, 14],
      J: [7, 2, 2, 2, 2, 2, 2, 18, 12],
      K: [17, 17, 18, 20, 24, 20, 18, 17, 17],
      L: [16, 16, 16, 16, 16, 16, 16, 16, 15],
      M: [17, 27, 27, 21, 21, 17, 17, 17, 17],
      N: [17, 25, 25, 21, 21, 19, 19, 17, 17],
      O: [14, 17, 17, 17, 17, 17, 17, 17, 14],
      P: [30, 17, 17, 17, 30, 16, 16, 16, 16],
      Q: [14, 17, 17, 17, 17, 17, 21, 18, 13],
      R: [30, 17, 17, 17, 30, 18, 18, 17, 17],
      S: [15, 16, 16, 16, 14, 1, 1, 1, 30],
      T: [31, 4, 4, 4, 4, 4, 4, 4, 4],
      U: [17, 17, 17, 17, 17, 17, 17, 17, 14],
      V: [17, 17, 17, 17, 17, 10, 10, 4, 4],
      W: [17, 17, 17, 17, 21, 21, 21, 27, 17],
      X: [17, 17, 10, 10, 4, 10, 10, 17, 17],
      Y: [17, 17, 17, 10, 4, 4, 4, 4, 4],
      Z: [31, 1, 1, 2, 4, 8, 16, 16, 31],
      \u0411: [31, 16, 16, 16, 30, 17, 17, 17, 30],
      \u0412: [30, 17, 17, 17, 30, 17, 17, 17, 30],
      \u0413: [31, 16, 16, 16, 16, 16, 16, 16, 16],
      \u0414: [7, 9, 9, 9, 9, 9, 9, 31, 17],
      \u0401: [10, 0, 31, 16, 30, 16, 16, 16, 31],
      \u0416: [21, 21, 21, 14, 4, 14, 21, 21, 21],
      \u0417: [30, 1, 1, 1, 14, 1, 1, 1, 30],
      \u0418: [17, 17, 19, 19, 21, 25, 25, 17, 17],
      \u0419: [10, 4, 17, 19, 19, 21, 25, 25, 17],
      \u041B: [7, 9, 9, 9, 9, 9, 9, 9, 17],
      \u041F: [31, 17, 17, 17, 17, 17, 17, 17, 17],
      \u0423: [17, 17, 17, 17, 15, 1, 1, 1, 30],
      \u0424: [4, 14, 21, 21, 21, 21, 14, 4, 4],
      \u0426: [18, 18, 18, 18, 18, 18, 18, 31, 1],
      \u0427: [17, 17, 17, 17, 15, 1, 1, 1, 1],
      \u0428: [21, 21, 21, 21, 21, 21, 21, 21, 31],
      \u0429: [21, 21, 21, 21, 21, 21, 21, 31, 1],
      \u042A: [24, 8, 8, 8, 14, 9, 9, 9, 14],
      \u042B: [17, 17, 17, 17, 25, 21, 21, 21, 25],
      \u042C: [16, 16, 16, 16, 30, 17, 17, 17, 30],
      \u042D: [30, 1, 1, 1, 15, 1, 1, 1, 30],
      \u042E: [18, 21, 21, 21, 29, 21, 21, 21, 18],
      \u042F: [15, 17, 17, 17, 15, 5, 9, 17, 17],
      ".": [0, 0, 0, 0, 0, 0, 0, 0, 4],
      ",": [0, 0, 0, 0, 0, 0, 0, 4, 8],
      ":": [0, 0, 4, 0, 0, 0, 4, 0, 0],
      "/": [1, 1, 2, 2, 4, 8, 8, 16, 16],
      "!": [4, 4, 4, 4, 4, 4, 0, 0, 4],
      "?": [14, 17, 1, 2, 4, 4, 0, 0, 4],
      "+": [0, 0, 4, 4, 31, 4, 4, 0, 0],
      "&": [12, 18, 18, 12, 8, 21, 18, 18, 13],
      "'": [4, 4, 8, 0, 0, 0, 0, 0, 0],
      "(": [2, 4, 8, 8, 8, 8, 8, 4, 2],
      ")": [8, 4, 2, 2, 2, 2, 2, 4, 8],
      "_": [0, 0, 0, 0, 0, 0, 0, 0, 31],
      "#": [0, 10, 10, 31, 10, 31, 10, 10, 0],
      '"': [10, 10, 10, 0, 0, 0, 0, 0, 0]
    };
    for (const [a, b] of Object.entries({ \u0410: "A", \u0415: "E", \u041A: "K", \u041C: "M", \u041D: "H", \u041E: "O", \u0420: "P", \u0421: "C", \u0422: "T", \u0425: "X", \u0406: "I", "[": "(", "]": ")", "\u2014": "-", "\u2013": "-", "\u2019": "'", "\xB7": "." })) glyphs[a] = glyphs[b];
    let start = 0, lastText = "", letters = [], movieFace = null, seekRevision = 0;
    audio.addEventListener("seeking", () => seekRevision++);
    const onColor = "#e1ecf5";
    function draw() {
      if (!ctx) return;
      const message = movieFace?.message ?? (broken ? "FILE ERROR" : items()?.name?.toUpperCase() || "--FRONT  USB--");
      const on = movieFace?.on ?? playing(), off = movieFace?.off ?? muted;
      const now = performance.now();
      if (lastText !== message) {
        lastText = message;
        start = now;
        letters = Array.from(message.normalize("NFC")).map((c) => glyphs[c] || glyphs[c.normalize("NFD")[0]] || glyphs["?"]);
      }
      const wide = letters.length > 14;
      const cycle = (letters.length + 3) * 340 + 1450;
      const offset = movieFace?.offset ?? (wide ? Math.floor(Math.max(0, (now - start) % cycle - 1450) / 340) : 0);
      const key = [message, offset, on, off].join("|");
      if (key === oldFrame) return;
      oldFrame = key;
      ctx.fillStyle = "#0c1015";
      ctx.fillRect(0, 0, 1344, 320);
      ctx.save();
      ctx.translate(672, 202);
      ctx.transform(1, 0, -0.14, 1, 0, 0);
      ctx.fillStyle = onColor;
      ctx.beginPath();
      for (let i = 0; i < Math.min(14, letters.length); i++) {
        const rows2 = letters[(offset + i) % (letters.length + 3)];
        if (!rows2) continue;
        const pos = (i - (Math.min(14, letters.length) - 1) / 2) * 91;
        for (let y = 0; y < 9; y++) for (let x = 0; x < 5; x++) {
          if (!(rows2[y] & 16 >> x)) continue;
          const u = pos + (x - 2) * 15.2, v = (y - 4) * 19.5;
          const h = 4.8, k = 6.05;
          ctx.moveTo(u - h + 1, v - k);
          ctx.lineTo(u + h, v - k);
          ctx.lineTo(u + h, v + k - 1.6);
          ctx.lineTo(u + h - 1.6, v + k);
          ctx.lineTo(u - h, v + k);
          ctx.lineTo(u - h, v - k + 1);
          ctx.closePath();
        }
      }
      ctx.fill();
      ctx.translate(0, -146);
      for (let y = 0; y < 3; y++) for (let x = 0; x < 26 + y; x++) {
        ctx.fillStyle = onColor;
        ctx.fillRect(-492 + x * 16, y * 16 - 23, 10.5, 10.5);
      }
      ctx.fillStyle = onColor;
      if ((movieFace?.loaded ?? !!items()) && !on) {
        ctx.fillRect(-598, -17, 13, 35);
        ctx.fillRect(-574, -17, 13, 35);
      } else if (on) {
        ctx.beginPath();
        ctx.moveTo(-596, -18);
        ctx.lineTo(-559, 0);
        ctx.lineTo(-596, 18);
        ctx.fill();
      }
      ctx.fillRect(222, -19, 141, 42);
      ctx.fillStyle = "#000";
      ctx.font = "900 41px Arial";
      ctx.textBaseline = "middle";
      ctx.fillText(off ? "MUTE" : "S.Rtrv", 228, 4, 126);
      ctx.strokeStyle = onColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(449, -12);
      ctx.lineTo(502, -12);
      ctx.lineTo(492, -22);
      ctx.moveTo(506, 9);
      ctx.lineTo(453, 9);
      ctx.lineTo(463, 19);
      ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(530, -17);
      ctx.lineTo(545, -17);
      ctx.lineTo(574, 15);
      ctx.lineTo(588, 15);
      ctx.moveTo(530, 15);
      ctx.lineTo(545, 15);
      ctx.lineTo(574, -17);
      ctx.lineTo(588, -17);
      ctx.stroke();
      ctx.restore();
      lcd.needsUpdate = true;
      if (mode() === "run" || focus) dirty();
    }
    function release() {
      if (focus) {
        focus = false;
        dirty();
      }
    }
    function show() {
      if (dialog.open) {
        dialog.close();
        return;
      }
      if (busy()) return;
      if (currentLanguage !== northLocale.langCode()) labels();
      release();
      pauseGame();
      dialog.showModal();
      showLevel(bar.value, crest.value);
      $(touch ? "#close" : "#add").focus({ preventScroll: true });
      dialog.scrollTop = 0;
      status();
    }
    $("#open").onclick = $("#close").onclick = show;
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      $("#open").blur();
      window.focus();
    });
    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const code = e.code;
      if (dialog.open) {
        e.stopImmediatePropagation();
        if (code === "KeyL" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          if (!e.repeat) fullscreen();
          return;
        }
        if (code === "KeyM") {
          e.preventDefault();
          if (!e.repeat) toggleMaster();
          return;
        }
        if (code === "Escape" || code === "KeyO") {
          e.preventDefault();
          if (!e.repeat) show();
          return;
        }
        if (!["KeyK", "BracketLeft", "BracketRight"].includes(code)) return;
      } else if (busy() || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (!["KeyO", "KeyK", "BracketLeft", "BracketRight", "KeyI"].includes(code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (code === "KeyI") {
        if (mode() === "run") {
          focus = true;
          dirty();
        }
        return;
      }
      if (code === "KeyO" || !list.length && !dialog.open) show();
      else if (code === "KeyK") toggle();
      else step(code === "BracketLeft" ? -1 : 1);
    }, true);
    window.addEventListener("keyup", (e) => {
      if (e.code === "KeyI") release();
    }, true);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) audio.pause();
    });
    setInterval(() => {
      if (document.hidden) return;
      const m = mode();
      if (m !== "run") release();
      host.toggleAttribute("data-panel", m === "pause" || m === "done");
      if (currentLanguage !== northLocale.langCode()) labels();
      $("#open").hidden = busy() || (touch ? m !== "ready" : !["ready", "pause", "done"].includes(m)) || dialog.open;
      if (pauseButton) pauseButton.disabled = !!busy();
      draw();
    }, 100);
    return {
      bind(refresh, pause, getMode, blocked, masterSwitch, screen) {
        toggleMaster = masterSwitch;
        fullscreen = screen;
        dirty = refresh;
        mode = getMode;
        busy = blocked;
        pauseGame = pause;
        document.body.append(host);
        $("#open").hidden = busy() || mode() !== "ready";
        release();
        bindButtons();
      },
      attach(canvas, texture) {
        ctx = canvas.getContext("2d", { alpha: false });
        lcd = texture;
        lastText = oldFrame = "";
        draw();
      },
      cabinForMovie: createCabin,
      captureMusic() {
        const item = items(), on = playing();
        const elapsed = performance.now() - start, cycle = (letters.length + 3) * 340 + 1450;
        const offset = letters.length > 14 ? Math.floor(Math.max(0, elapsed % cycle - 1450) / 340) : 0;
        return {
          audible: !!item && on && !muted && volume > 0 && !broken && !audio.seeking && audio.readyState >= 2,
          file: item?.file,
          position: audio.currentTime,
          volume,
          settings,
          processed: !!engine && !unprocessed,
          revision: seq + ":" + seekRevision,
          display: { message: lastText, loaded: !!item, on, off: muted, level: bar.value, peak: crest.value, focus, offset }
        };
      },
      playback(face) {
        movieFace = face;
        if (face) {
          bar.value = face.level;
          crest.value = face.peak;
        } else {
          oldFrame = "";
          wakeLevel();
        }
        draw();
      },
      get focus() {
        return movieFace?.focus ?? focus;
      },
      get playing() {
        return playing();
      },
      get open() {
        return dialog.open;
      },
      mix,
      linkLevel,
      state() {
        return { idx, count: list.length, title: lastText, playing: playing(), time: audio.currentTime, volume, level: bar.value, peak: crest.value, graph: engine?.ac.state, preset: settings, bypass: unprocessed, muted, focus, mode: mode(), busy: busy(), error: audio.error?.message };
      }
    };
  })();
