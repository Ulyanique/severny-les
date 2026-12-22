// @module: инит: состояние mode/car, трекер ввода (первую строку build.mjs срезает; исходник — legacy v93)
      const opts = get("options"), panel = get("lensPanel"), seatPanel = get("seatPanel"), stepSize = 1 / 120;
      const mirrorPanel = get("mirrorPanel");
      const tuning = (m) => m === "audio" || m === "lens" || m === "seat" || m === "mirrors";
      let mode = "ready", returnMode = "ready", car, clockLast = 0, carry = 0, practice = false, assisted = true, showHUD = launch?.hud ?? true;
      const lifetime = new AbortController();
      const watchWindow = (type, fn) => window.addEventListener(type, fn, { signal: lifetime.signal });
      const watchDocument = (type, fn) => document.addEventListener(type, fn, { signal: lifetime.signal });
      let rankedRun = null;
      let atGrid = false, waitForTriggers = false, contextLost = false;
      const sprintMode = !endless;
      let bypass = false, gamepadLast = [], drag = null, toastTimer, dirty = true, lastNote = -1, readyGas = false;
      if (handheld) {
        const viewport = get("stage");
        const resized = () => {
          updateFrameBounds(viewport);
          syncGraphics();
          dirty = true;
        };
        resized();
        if (window.ResizeObserver) {
          const observer = new ResizeObserver(resized);
          observer.observe(viewport);
          lifetime.signal.addEventListener("abort", () => observer.disconnect(), { once: true });
        }
        watchWindow("resize", resized);
        const vv = window.visualViewport;
        if (vv) {
          const fitKeyboard = () => {
            const style = document.documentElement.style;
            style.setProperty("--phone-visual-height", vv.height + "px");
            style.setProperty("--phone-visual-top", vv.offsetTop + "px");
          };
          fitKeyboard();
          for (const event of ["resize", "scroll"]) vv.addEventListener(event, fitKeyboard, { signal: lifetime.signal });
        }
      }
      let best = null, highWater = 0, previousBest = 0, lastSaved = 0, rallyAssisted = null;
      let frameStats;
      const ensureChevrons = endless && typeof installChevrons === "function" ? installChevrons() : null;
      watchWindow("pagehide", () => saveDistance(true));
      document.body.classList.toggle("marathon", endless);
      get("chooseRally").setAttribute("aria-pressed", String(endless));
      get("chooseSprint").setAttribute("aria-pressed", String(!endless));
      get("copyCode").hidden = get("newRally").hidden = !endless;
      get("rallyBest").hidden = !endless;
      if (endless) {
        get("pauseMode").textContent = "\u0411\u0435\u0441\u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0435 \u0440\u0430\u043B\u043B\u0438  /  " + rallyCode;
        get("seedLabel").textContent = "\u0422\u0440\u0430\u0441\u0441\u0430 " + rallyCode;
        get("mapCaption").textContent = "\u041F\u0435\u0440\u0432\u044B\u0435 1,5 \u043A\u043C";
        get("meters").replaceChildren(document.createTextNode("0 \u043C"));
        get("line").title = "\u0414\u043E \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u043A\u0438\u043B\u043E\u043C\u0435\u0442\u0440\u0430";
      }
      const audioDrive = inCarAudio(() => ({ mode, car }), flash);
      let enteringRace = false;
      const raceLabel = () => unitText(routeLength / 1e3, "\u043A\u043C");
      const recordKey = (distance = endless) => (distance ? "minus34.v1.records.distance." : "minus34.v1.records.time.") + Number(distance && endless ? rallyAssisted ?? assisted : assisted);
      const stages = endless ? [] : [...bendNotes, [routeLength, routeLength, 0, 0, bendNotes.at(-1)[4]]];
      const tracker = [{}, {}, {}, {}], current = {}, older = {};
      const motionKeys = ["roadY", "roadPitch", "roadRoll", "poleAge", "polePower", "poleSide", "crashAge", "wakeAge", "crashSpeed", "crashSide", "x", "s", "body", "t", "ht", "headX", "headZ", "seatBack", "headLean", "strikeSide", "strikeUp", "strikeRoll", "strikePitch", "hitHeading", "rough", "distance", "speed", "bodyPitch", "bodyRoll", "roll", "look", "impact", "angle", "gripMotion", "hbReach", "hbLift", "leftGrip", "leftHold", "u", "v", "rpm", "sprayL", "sprayR", "beta", "yawRate", "ax", "az"];
      const put = (o, c) => {
        for (const k of motionKeys) o[k] = c[k];
        o.recoverableHit = c.recoverableHit;
        o.lensKmh = c.speed * 3.6;
        o.gear = c.gear;
        o.shift = c.shift;
        o.fromGear = c.fromGear;
        o.nextGear = c.nextGear;
      };
      let finishedWithRecord = false;
      const iosGame = handheld && (/iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel");
      const fullscreenAPI = () => !!(document.fullscreenEnabled !== false && document.documentElement.requestFullscreen || document.webkitFullscreenEnabled !== false && document.documentElement.webkitRequestFullscreen);
      const appMode = () => handheld && document.documentElement.classList.contains("standalone");
      const copyGame = get("copyGame");
      copyGame.onclick = async () => {
        const link = location.href;
        try {
          await navigator.clipboard.writeText(link);
          copyGame.textContent = tr("\u0421\u0441\u044B\u043B\u043A\u0430 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430");
        } catch {
          window.prompt(tr("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443"), link);
        }
      };
      watchDocument("webkitfullscreenerror", screenFallback);
      async function screenSize() {
        if (window.toggleGameFullscreen) {
          window.toggleGameFullscreen();
          return;
        }
        const root = document.documentElement;
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          try {
            await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
          } catch {
            flash(tr("\u041F\u043E\u043B\u043D\u044B\u0439 \u044D\u043A\u0440\u0430\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u043E\u043A\u043D\u0435"));
          }
          return;
        }
        try {
          if (document.fullscreenEnabled !== false && root.requestFullscreen) await root.requestFullscreen();
          else if (document.webkitFullscreenEnabled !== false && root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
          else {
            screenFallback();
            return;
          }
          if (handheld && !document.fullscreenElement && !document.webkitFullscreenElement) {
            setTimeout(() => {
              if (!document.hidden && !document.fullscreenElement && !document.webkitFullscreenElement && !appMode()) screenFallback();
            }, 900);
          }
        } catch {
          screenFallback();
        }
      }
