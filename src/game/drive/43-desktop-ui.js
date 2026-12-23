// @module: десктопное меню настроек (setupDesktop) (первую строку build.mjs срезает; исходник — legacy v93)
      }, syncDesktopMenu = function(m) {
        languagePicker?.move(m);
        if (m !== "ready") hideQualityTip();
        const home = m === "ready", startView = home || returnMode === "ready" && (m === "pause" || m === "audio");
        if (!startView) leaveTitle();
        if (m !== "run") closeDriveHints();
        frameDeadline = null;
        document.body.classList.toggle("home", home);
        document.body.classList.toggle("titleScene", startView);
        opts.querySelector("span").textContent = tr(m === "run" ? "\u041F\u0430\u0443\u0437\u0430" : "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438");
        opts.setAttribute("aria-label", opts.querySelector("span").textContent);
        opts.title = home ? "" : opts.querySelector("span").textContent + " \xB7 Esc";
        desktopPad?.cancel();
        get("keySheet").hidden = true;
        get("pauseMain").hidden = false;
        if (m === "pause") {
          const atLaunch = returnMode === "ready";
          get("menuTitle").textContent = tr(returnMode === "run" ? "\u041F\u0430\u0443\u0437\u0430" : "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438");
          get("resume").textContent = tr(returnMode === "run" ? "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C" : "\u041D\u0430\u0437\u0430\u0434");
          get("repeat").hidden = atLaunch;
          if (phoneLayout) get("resetRun").hidden = atLaunch || returnMode === "done";
          get("movieTools").hidden = atLaunch;
          get("pause").querySelector(".menu").scrollTop = 0;
          desktopSize(false);
        }
      }, applyCabinAA = function(value, save = false) {
        const samples = [0, 2, 4].includes(value) && value <= renderer.capabilities.maxSamples ? value : 0;
        if (cockpit.samples !== samples) {
          cockpit.dispose();
          cockpit.samples = samples;
          nextRear = null;
          dirty = true;
        }
        for (const b of get("cabinAA").children) b.setAttribute("aria-pressed", String(+b.value === samples));
        if (save) writePref("cabinAA", samples);
      }, hidePioneerHint = function() {
        clearTimeout(tipTimer);
        if (radioTip) {
          radioTip.remove();
          radioTip = null;
        }
      }, showPioneerHint = function() {
        hidePioneerHint();
        if (!showHUD || mode !== "run") return;
        const tip = radioTip = document.createElement("div"), lang = langCode(), words = radioHelp[lang] || radioHelp.en;
        tip.id = "pioneerHint";
        tip.dir = lang === "ar" ? "rtl" : "ltr";
        const mark = document.createElement("strong");
        mark.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M2 7v3m4-7v10m4-8v6m4-4v2"/></svg>';
        tip.append(mark);
        if (phoneLayout) {
          tip.className = "pioneerTouch";
          tip.append(document.createTextNode(words[5]));
        } else {
          mark.append("Pioneer");
          const strip = document.createElement("div");
          for (const [i, key] of (lang === "ru" ? ["O / \u0429", "K / \u041B", "[ ]", "I / \u0428", "M / \u042C"] : ["O", "K", "[ ]", "I", "M"]).entries()) {
            const row = document.createElement("span"), cap = document.createElement("kbd");
            cap.dir = "ltr";
            cap.textContent = key;
            row.append(cap, document.createTextNode(words[i]));
            strip.append(row);
          }
          tip.append(strip);
        }
        get("hud").append(tip);
        tipTimer = setTimeout(hidePioneerHint, 5e3);
      }, renderRallyInvite = function() {
        if (!musicHint || introVariant < 0) return;
        const lines = tr(rallyInvites[introVariant]).split("|").map((text) => {
          const line = document.createElement("span");
          line.className = "shareLine";
          line.textContent = text;
          return line;
        });
        const signature = document.createElement("span");
        signature.className = "signature";
        const handle = document.createElement("bdi");
        handle.dir = "ltr";
        handle.textContent = "@" + get("authorProfile").querySelector("span").textContent;
        if (introVariant === 0) {
          const [before, after] = tr("\u041E\u0442\u043C\u0435\u0447\u0430\u0439\u0442\u0435 {0}").split("{0}");
          signature.append(before, handle, after);
        } else signature.append(handle);
        musicHint.replaceChildren(...lines, signature);
      }, closeDriveHints = function() {
        hidePioneerHint();
        if (hudHint) hudHint.hidden = true;
        if (musicHint) musicHint.hidden = true;
      }, dressInstruments = function() {
        const emblem = get(endless ? "chooseRally" : "chooseSprint").querySelector("svg").cloneNode(true);
        emblem.id = "routeMark";
        get("distance").querySelector(".row").prepend(emblem);
        get("distance").setAttribute("aria-label", endless ? "\u0411\u0435\u0441\u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0435 \u0440\u0430\u043B\u043B\u0438" : "\u0421\u043F\u0440\u0438\u043D\u0442");
        const dial = get("gear").parentElement;
        dial.id = "gearDial";
        get("speedo").append(dial.querySelector("small"));
        dial.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 48 48" aria-hidden="true">
   <path d="M10 40 A21.26 21.26 0 1 1 38 40"/>
   <path id="revArc" d="M10 40 A21.26 21.26 0 1 1 38 40" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
 </svg>`);
        revArc = get("revArc");
        get("hud").insertAdjacentHTML("beforeend", '<div id="hudHint" hidden><kbd>H</kbd> \u0423\u0431\u0440\u0430\u0442\u044C \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441</div>');
        if (endless) {
          musicHint = document.createElement("div");
          musicHint.id = "musicHint";
          musicHint.hidden = true;
          musicHint.onanimationend = () => {
            musicHint.hidden = true;
          };
          get("hud").append(musicHint);
        }
        hudHint = get("hudHint");
        hudHint.onanimationend = () => {
          hudHint.hidden = true;
        };
        get("hidehud").setAttribute("aria-keyshortcuts", "H");
      }, updateDial = function() {
        const fraction = Math.round(Math.min(1, Math.max(0, car.rpm / 6750)) * 100);
        if (fraction === revStep) return;
        revStep = fraction;
        revArc.setAttribute("stroke-dashoffset", 100 - fraction);
      }, setupDesktop = function() {
        document.body.classList.add("north");
        get("hidehud").setAttribute("aria-pressed", String(showHUD));
        const menu = get("pause").querySelector(".menu");
        const old = document.createElement("div");
        old.hidden = true;
        old.append(...menu.childNodes);
        document.body.append(old);
        const title = get("intro").querySelector("h1"), choice = get("chooseMode");
        title.textContent = "\u221234\xB0";
        const symbol = (path) => `<svg viewBox="0 0 96 54" aria-hidden="true"><path d="${path}"/></svg>`;
        get("chooseRally").innerHTML = symbol("M48 27C38.2 14.6 32 7 22.4 7a20 20 0 1 0 0 40C32 47 38.2 39.4 48 27S64 7 73.6 7a20 20 0 1 1 0 40C64 47 57.8 39.4 48 27Z") + "<span>\u0411\u0435\u0441\u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0435 \u0440\u0430\u043B\u043B\u0438</span>";
        get("chooseSprint").innerHTML = symbol("M22 7 42 27 22 47 M42 7 62 27 42 47 M62 7 82 27 62 47") + "<span>\u0421\u043F\u0440\u0438\u043D\u0442</span>";
        dressInstruments();
        for (const b of choice.children) b.removeAttribute("aria-pressed");
        old.append(...get("intro").childNodes);
        get("intro").append(title, choice);
        get("intro").after(get("actions"));
        menu.innerHTML = `<div id="pauseMain">
  <header class="menuHead"><div id="menuHeading"></div><button id="leavePanel" class="dismiss" aria-label="\u0417\u0430\u043A\u0440\u044B\u0442\u044C" title="\u0417\u0430\u043A\u0440\u044B\u0442\u044C \xB7 Esc"><svg viewBox="0 0 24 24"><path d="m5 5 14 14m0-14L5 19"/></svg></button></header>
  <div id="quality">
   <div class="scaleHead"><label for="renderScale">\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0440\u0435\u043D\u0434\u0435\u0440\u0430</label><span id="renderPx"></span><output id="renderPercent" for="renderScale"></output></div>
   <input id="renderScale" type="range" min="50" max="100" step="1" value="${desktopPercent}" aria-describedby="renderPx">
   <div class="limitRow"><span id="fpsLabel">\u041B\u0438\u043C\u0438\u0442 FPS</span><div role="group" id="fpsLimits" aria-labelledby="fpsLabel">
    <button value="30">30</button><button value="60">60</button><button value="0">\u0411\u0435\u0437 \u043B\u0438\u043C\u0438\u0442\u0430</button>
   </div></div>
   <div class="limitRow"><span id="aaLabel">\u0421\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u0435 \u0441\u0430\u043B\u043E\u043D\u0430</span><div role="group" id="cabinAA" aria-labelledby="aaLabel">
    <button value="0">\u0412\u044B\u043A\u043B.</button><button value="2">2\xD7</button><button value="4">4\xD7</button>
   </div></div>
  </div>
  <nav id="preferences" aria-label="\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0437\u0430\u0435\u0437\u0434\u0430"><button id="openControls" aria-controls="keySheet">\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435</button></nav>
  <div id="viewOptions"><button id="enterScreen">\u041D\u0430 \u0432\u0435\u0441\u044C \u044D\u043A\u0440\u0430\u043D</button></div>
  <div id="runActions"></div>
 </div>
 <div id="keySheet" hidden><header class="menuHead"><h2>\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435</h2><button class="dismiss" id="backControls" aria-label="\u041D\u0430\u0437\u0430\u0434" title="\u041D\u0430\u0437\u0430\u0434 \xB7 Esc"><svg viewBox="0 0 24 24"><path d="m5 5 14 14m0-14L5 19"/></svg></button></header><dl></dl></div>`;
        get("menuHeading").append(get("menuTitle"));
        get("runActions").append(get("resume"), get("repeat"));
        get("repeat").textContent = "\u041C\u0435\u043D\u044E";
        get("repeat").title = "\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043A \u0432\u044B\u0431\u043E\u0440\u0443 \u0437\u0430\u0435\u0437\u0434\u0430";
        get("viewOptions").prepend(get("hidehud"));
        get("viewOptions").after(get("movieTools"));
        const icons = ["M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8", "M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4", "M3 7h3l2-3h8l2 3h3v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0", "M5 6h11a4 4 0 0 1 4 4v1a6 6 0 0 1-6 6H8a4 4 0 0 1-4-4V7zM4 14l-2 4"];
        // Зеркала настраиваются только на телефоне: на большом экране хватает их обычного размера.
        const sections = ["openControls", "openAudio", "openSeat", ...phoneLayout ? ["openMirrors"] : []];
        for (const [i, id] of sections.entries()) {
          const b = get(id);
          const name = ["\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435", "\u0417\u0432\u0443\u043A", "\u041F\u043E\u0441\u0430\u0434\u043A\u0430 \u0438 \u043E\u0431\u044A\u0435\u043A\u0442\u0438\u0432", "\u0411\u043E\u043A\u043E\u0432\u044B\u0435 \u0437\u0435\u0440\u043A\u0430\u043B\u0430"][i];
          b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg><span>${name}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
          get("preferences").append(b);
        }
        for (const [name, keys2] of [["\u0413\u0430\u0437 \u0438 \u0442\u043E\u0440\u043C\u043E\u0437", "W   S   /   \u2191   \u2193"], ["\u0420\u0443\u043B\u044C", "A   D   /   \u2190   \u2192"], ["\u0420\u0443\u0447\u043D\u0438\u043A", "\u041F\u0440\u043E\u0431\u0435\u043B"], ["\u041E\u0431\u0437\u043E\u0440", "\u041F\u043E\u0442\u044F\u043D\u0443\u0442\u044C \u043C\u044B\u0448\u044C\u044E"], ["\u0414\u0432\u043E\u0440\u043D\u0438\u043A\u0438", "E"], ["\u0417\u0430\u043F\u0438\u0441\u044C \u0437\u0430\u0435\u0437\u0434\u0430", "V"], ["\u0417\u0432\u0443\u043A", "M"], ["\u0418\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441", "H"], ["\u041D\u0430 \u0432\u0435\u0441\u044C \u044D\u043A\u0440\u0430\u043D", "F"], ["\u041F\u0430\u0443\u0437\u0430", "Esc   /   P"], ["\u041D\u0430 \u0441\u0442\u0430\u0440\u0442", "R"]]) {
          const label = document.createElement("dt"), value = document.createElement("dd");
          label.textContent = name;
          value.textContent = keys2;
          get("keySheet").querySelector("dl").append(label, value);
        }
        const controls = (show) => {
          if (!show) desktopPad?.cancel();
          get("keySheet").hidden = !show;
          get("pauseMain").hidden = show;
          menu.scrollTop = 0;
          get(show ? "backControls" : "openControls").focus({ preventScroll: true });
        };
        click("openControls", () => controls(true));
        click("backControls", () => controls(false));
        click("leavePanel", pause);
        click("enterScreen", screenSize);
        const topFull = get("full"), caption = document.createElement("span");
        topFull.append(caption);
        const fullscreen = () => {
          const expanded = document.documentElement.hasAttribute("data-native-fullscreen") || !!(document.fullscreenElement || document.webkitFullscreenElement);
          const needGuide = handheld && !expanded && !fullscreenAPI();
          const name = tr(expanded ? "\u0412\u044B\u0439\u0442\u0438 \u0438\u0437 \u043F\u043E\u043B\u043D\u043E\u0433\u043E \u044D\u043A\u0440\u0430\u043D\u0430" : "\u041D\u0430 \u0432\u0435\u0441\u044C \u044D\u043A\u0440\u0430\u043D");
          topFull.hidden = get("enterScreen").hidden = appMode();
          get("enterScreen").textContent = expanded ? tr("\u0412 \u043E\u043A\u043D\u0435") : name;
          caption.textContent = expanded ? tr("\u0412 \u043E\u043A\u043D\u043E") : name;
          topFull.title = phoneLayout ? name : name + " \xB7 L";
          topFull.setAttribute("aria-label", name);
          for (const button of [topFull, get("enterScreen")]) {
            if (needGuide) {
              button.setAttribute("aria-haspopup", "dialog");
              button.setAttribute("aria-controls", "screenHelp");
              button.removeAttribute("aria-pressed");
            } else {
              button.removeAttribute("aria-haspopup");
              button.removeAttribute("aria-controls");
              button.setAttribute("aria-pressed", String(expanded));
            }
          }
          topFull.querySelector("path").setAttribute("d", expanded ? "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5" : "M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5");
        };
        fullscreen();
        watchWindow("gamefullscreenchange", fullscreen);
        watchWindow("pageshow", fullscreen);
        watchDocument("fullscreenchange", fullscreen);
        watchDocument("webkitfullscreenchange", fullscreen);
        const gl = renderer.getContext();
        const counts = (fmt) => Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) || []);
        const color = counts(gl.RGBA16F), depth = counts(gl.DEPTH_COMPONENT24);
        const maxAA = Math.min(renderer.capabilities.maxSamples, Math.max(0, ...color), Math.max(0, ...depth));
        for (const b of get("cabinAA").children) {
          if (+b.value > maxAA) {
            b.disabled = true;
            b.title = "\u041D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u043D\u0430 \u044D\u0442\u043E\u0439 \u0432\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u0435";
          }
          b.onclick = () => applyCabinAA(+b.value, true);
        }
        const preferred = +readPref("cabinAA", 0);
        applyCabinAA(preferred <= maxAA ? preferred : maxAA >= 2 ? 2 : 0);
        selectLimit(+readPref("limit", 0));
        for (const b of get("fpsLimits").children) b.onclick = () => {
          selectLimit(+b.value);
          writePref("limit", frameLimit);
        };
        const scale = get("renderScale");
        scale.oninput = () => {
          desktopPercent = +scale.value;
          desktopSize(false);
          clearTimeout(renderTimer);
          renderTimer = setTimeout(() => desktopSize(true), 130);
        };
        scale.onchange = () => {
          writePref("percent", desktopPercent);
          desktopSize(true);
        };
        if (phoneLayout) {
          const wipe = get("wipe");
          wipe.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7Q12 2 22 7l-3.5 10Q12 15 5.5 17ZM12 20l5-11"/></svg>';
          get("actions").prepend(wipe);
          const reset = document.createElement("button");
          reset.id = "resetRun";
          reset.textContent = "\u041D\u0430 \u0441\u0442\u0430\u0440\u0442";
          get("runActions").insertBefore(reset, get("repeat"));
          reset.onclick = restartGrid;
          const page = get("keySheet");
          page.querySelector("h2").textContent = "\u0421\u0435\u043D\u0441\u043E\u0440\u043D\u043E\u0435 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435";
          page.querySelector("dl").replaceChildren();
          for (const [name, note] of [["\u0420\u0443\u043B\u044C", "\u041A\u043D\u043E\u043F\u043A\u0438 \u0441\u043E \u0441\u0442\u0440\u0435\u043B\u043A\u0430\u043C\u0438"], ["\u0413\u0430\u0437 \u0438 \u0442\u043E\u0440\u043C\u043E\u0437", "\u041A\u043D\u043E\u043F\u043A\u0438 \u043F\u0435\u0434\u0430\u043B\u0435\u0439"], ["\u0422\u043E\u0440\u043C\u043E\u0437", "\u0423\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0439 \u0434\u043B\u044F \u0437\u0430\u0434\u043D\u0435\u0433\u043E \u0445\u043E\u0434\u0430"], ["\u041E\u0431\u0437\u043E\u0440", "\u0412\u0435\u0434\u0438 \u043F\u0430\u043B\u044C\u0446\u0435\u043C \u043F\u043E \u0441\u0442\u0435\u043A\u043B\u0443"], ["\u0414\u0432\u043E\u0440\u043D\u0438\u043A\u0438", "\u041D\u0430\u0436\u043C\u0438 \u043D\u0430 \u0437\u043D\u0430\u0447\u043E\u043A \u0449\u0451\u0442\u043E\u043A"]]) {
            const dt = document.createElement("dt"), dd = document.createElement("dd");
            dt.textContent = name;
            dd.textContent = note;
            page.querySelector("dl").append(dt, dd);
          }
          const assist = get("assist");
          assist.textContent = "\u041F\u043E\u043C\u043E\u0449\u044C \u0432 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0438";
          page.append(assist);
          get("openControls").querySelector("svg").innerHTML = '<path d="M7 2h10v20H7ZM11 19h2"/>';
          for (const [key, icon] of [["KeyW", "M7 16l5-6 5 6M7 10l5-6 5 6"], ["KeyS", "M7 8l5 6 5-6M6 18h12"], ["Space", "M7 5c-5 3-5 11 0 14M17 5c5 3 5 11 0 14M10 16V8h2.5a2.5 2.5 0 0 1 0 5H10"]]) {
            const b = document.querySelector("#touch [data-key=" + key + "]");
            b.setAttribute("aria-label", b.textContent);
            b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon + '"/></svg><span>' + b.textContent + "</span>";
          }
        }
        if (phoneLayout) touchLayout = makeTouchLayout();
        const bindLabels = bindDrivingText();
        if (!phoneLayout) desktopPad = makeDesktopPad();
        driverDesk = buildDriverMenu({
          get,
          baseKey: recordKey,
          formatDistance,
          display,
          openPage() {
            clearKeys();
            hideQualityTip();
            drag = null;
          },
          closePage(first) {
            clearKeys();
            personal();
            waitForTriggers = true;
            if (first) offerQualityTip();
          }
        });
        function translateMenu() {
          bindLabels();
          driverDesk.labels();
          if (phoneLayout) {
            get("wipe").setAttribute("aria-label", tr("\u0412\u0437\u043C\u0430\u0445 \u0449\u0451\u0442\u043E\u043A"));
            get("wipe").title = tr("\u0412\u0437\u043C\u0430\u0445 \u0449\u0451\u0442\u043E\u043A");
          }
          touchLayout?.labels();
          desktopPad?.labels();
          renderRallyInvite();
          writeQualityTip();
          if (!endless) get("meters").querySelector("span").textContent = "/ " + unitText(routeLength, "\u043C");
          get("moviePanel").querySelector(".tag").textContent = "MP4   /   1920 \xD7 1080   /   " + tr("30 \u043A\u0430\u0434\u0440\u043E\u0432/\u0441");
          get("moviePause").title = "MP4 \xB7 Full HD \xB7 " + tr("30 \u043A\u0430\u0434\u0440\u043E\u0432/\u0441") + " \xB7 " + tr("\u0421\u0442\u0435\u0440\u0435\u043E");
          for (const renderRange of repaintRanges) renderRange();
          showSpeedFields();
          audioDrive.labels();
          movie.modeChanged();
          fullscreen();
          if (!car) return;
          const hadKeys = mode === "pause" && !get("keySheet").hidden;
          syncDesktopMenu(mode);
          if (hadKeys) controls(true);
          if (mode === "pause") {
            showFrames();
            lastNote = -1;
            if (returnMode === "run") refresh();
            if (returnMode === "crash") paintCrash();
            if (returnMode === "done") paintFinish();
          }
          dirty = true;
        }
        translateMenu();
        languagePicker = languageMenu(lifetime.signal, translateMenu);
        watchWindow("resize", () => {
          desktopSize(false);
          clearTimeout(renderTimer);
          renderTimer = setTimeout(() => desktopSize(true), 100);
        });
        desktopSize(true);
      };
      const get = (id) => document.getElementById(id), keys = /* @__PURE__ */ new Set(), canvas = renderer.domElement;
      const graphicsSelect = get("resolution");
