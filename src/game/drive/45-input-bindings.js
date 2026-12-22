// @module: инит: привязки кнопок и клавиатуры (первую строку build.mjs срезает; исходник — legacy v93)
      const click = (id, fn) => get(id).onclick = (e) => {
        e.currentTarget.blur();
        fn();
      };
      click("options", pause);
      click("full", screenSize);
      syncGraphics();
      graphicsSelect.onchange = () => {
        const chosen = graphicsSelect.value;
        if (mode !== "ready" || movie.blocked || !Object.hasOwn(displayModes, chosen)) {
          syncGraphics();
          return;
        }
        displayMode = chosen;
        try {
          localStorage.setItem(graphicsKey, chosen);
        } catch {
        }
        syncGraphics();
        nextRear = null;
        sizeDrive(displayModes[displayMode].width);
        dirty = true;
      };
      click("resume", pause);
      for (const id of ["repeat", "finishMenu", "crashMenu"]) click(id, () => restart());
      for (const id of ["again", "crashStart"]) click(id, restartGrid);
      click("assist", toggleAssist);
      click("hidehud", selectHUD);
      click("wipe", driverWipe);
      click("chooseRally", () => startRoute(true));
      click("chooseSprint", () => startRoute(false));
      click("newRally", newCourse);
      const hosted = /^https?:$/.test(location.protocol);
      get("copyCode").title = hosted ? "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u044D\u0442\u0443 \u0442\u0440\u0430\u0441\u0441\u0443" : "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u043E\u0434 \u0442\u0440\u0430\u0441\u0441\u044B";
      click("copyCode", async () => {
        const value = hosted ? location.href : rallyCode;
        try {
          await navigator.clipboard.writeText(value);
          flash(hosted ? "\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0442\u0440\u0430\u0441\u0441\u0443 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430" : "\u041A\u043E\u0434 \u0442\u0440\u0430\u0441\u0441\u044B \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D");
        } catch {
          flash("\u041A\u043E\u0434 \u0442\u0440\u0430\u0441\u0441\u044B \xB7 " + rallyCode);
        }
      });
      click("start", () => {
        introGo();
        readyGas = true;
      });
      const repaintRanges = [];
      const resetLean = cameraRange("leanStrength", "lean"), resetImpact = cameraRange("impactStrength", "shake");
      click("resetCamera", () => {
        resetLean();
        resetImpact();
      });
      const seatDefaults = [
        cameraRange("focalLength", "focal", " \u043C\u043C"),
        cameraRange("seatX", "x", " \u0441\u043C"),
        cameraRange("seatY", "y", " \u0441\u043C"),
        cameraRange("seatZ", "forward", " \u0441\u043C"),
        cameraRange("seatPitch", "pitch", "\xB0")
      ];
      click("openAudio", () => {
        setMode("audio");
        audioDrive.show();
      });
      click("closeAudio", pause);
      get("audioPanel").onpointerdown = (e) => {
        if (e.target === get("audioPanel")) pause();
      };
      const speedStart = get("speedStart"), speedEnd = get("speedEnd"), speedFocal = get("speedFocal"), speedPreview = get("speedPreview");
      const speedFields = [speedStart, speedEnd, speedFocal], speedStore = "minus34.v1.camera.";
      const mmText = (n) => unitText(Number(n.toFixed(1)), "\u043C\u043C");
      try {
        speedLens.enabled = localStorage.getItem(speedStore + "speedEnabled") !== "0";
        speedFocal.max = driverCamera.focal;
        for (const field of speedFields) {
          const initial = localStorage.getItem(speedStore + field.id);
          if (initial !== null && initial.trim() && Number.isFinite(+initial) && +initial >= +field.min && +initial <= +field.max) field.value = initial;
        }
      } catch {
      }
      for (const field of [...speedFields, speedPreview]) {
        field.title = "\u0414\u0432\u043E\u0439\u043D\u043E\u0439 \u0449\u0435\u043B\u0447\u043E\u043A \u0434\u043B\u044F \u0441\u0431\u0440\u043E\u0441\u0430";
        field.oninput = () => showSpeedFields(field !== speedPreview, field);
        field.ondblclick = () => {
          field.value = field.defaultValue;
          field.oninput();
        };
      }
      for (const type of ["input", "dblclick"]) get("focalLength").addEventListener(type, () => showSpeedFields(true));
      showSpeedFields();
      click("seatTab", () => chooseSeatTab(false));
      click("speedLensTab", () => chooseSeatTab(true));
      click("speedLensEnabled", () => {
        speedLens.enabled = !speedLens.enabled;
        showSpeedFields(true);
      });
      click("openSeat", () => {
        setMode("seat");
        speedPreview.value = car.speed > 1 ? Math.round(car.speed * 3.6) : speedLens.end;
        chooseSeatTab(false);
        get("focalLength").focus({ preventScroll: true });
      });
      click("resetSeat", () => {
        if (get("speedPane").hidden) {
          for (const reset of seatDefaults) reset();
          lens();
        } else {
          for (const field of speedFields) field.value = field.defaultValue;
          speedLens.enabled = true;
          speedPreview.value = speedEnd.value;
        }
        showSpeedFields(true);
      });
      click("closeSeat", pause);
      const mirrorSettings = { height: 0, size: 100 };
      const mirrorDefaults = [
        cameraRange("mirrorHeight", "height", " \u0441\u043C", mirrorSettings),
        cameraRange("mirrorSize", "size", "%", mirrorSettings)
      ];
      const mirrorViews = [["mirrorLeft", -1], ["mirrorRight", 1], ["mirrorDriver", 0]];
      for (const [id, k] of mirrorViews) click(id, () => showMirror(k));
      if (phoneLayout) click("openMirrors", () => {
        setMode("mirrors");
        showMirror(-1);
        mirrorPanel.scrollTop = 0;
        get("mirrorHeight").focus({ preventScroll: true });
      });
      click("resetMirrors", () => {
        for (const reset of mirrorDefaults) reset();
      });
      click("closeMirrors", pause);
      for (const v of lensInputs) {
        v.value = v.defaultValue;
        v.oninput = () => {
          bypass = false;
          lens();
        };
      }
      click("optic", () => setMode("lens"));
      click("closeLens", () => setMode("pause"));
      click("compareLens", () => {
        bypass = !bypass;
        lens();
      });
      click("resetLens", () => {
        lensInputs.forEach((v, i) => v.value = lensDefaults[i]);
        bypass = false;
        lens();
      });
      get("pause").onpointerdown = (e) => {
        if (e.target === get("pause")) pause();
      };
      const drivingCodes = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
      watchWindow("keydown", (e) => {
        if (e.target.id === "pioneer-player" && (e.code === "Enter" || e.code === "Space")) return;
        if (get("screenHelp").open || get("touchEditor")?.open) return;
        if (driverDesk?.open) {
          if (e.key === "Escape" && !e.isComposing && !e.repeat) {
            e.preventDefault();
            driverDesk.escape();
          }
          return;
        }
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const key = e.code;
        if (movie.blocked) return;
        if (desktopPad?.capturing) {
          if (key === "Escape") desktopPad.cancel();
          if (key !== "Tab") e.preventDefault();
          return;
        }
        if (desktopPad && mode === "pause" && !get("keySheet").hidden && key !== "Escape" && key !== "KeyP") return;
        if (key === "KeyL" && !phoneLayout && !e.shiftKey) {
          if (e.isComposing || e.target.isContentEditable || e.target.matches?.("input:not([type=range]),textarea,select")) return;
          e.preventDefault();
          if (!e.repeat) screenSize();
          return;
        }
        if (e.target.tagName === "SELECT") {
          if (key.startsWith("Arrow") || ["Enter", "Space", "Escape", "Home", "End", "PageUp", "PageDown", "Tab"].includes(key)) return;
          if (key === "KeyW") e.target.blur();
        }
        if (e.target.type === "range" && key.startsWith("Arrow")) return;
        if (e.target.closest?.("#authorProfile") && (key === "Enter" || key === "Space")) {
          if (key === "Space") {
            e.preventDefault();
            if (!e.repeat) get("authorProfile").click();
          }
          return;
        }
        if (e.target.tagName === "BUTTON" && (key === "Enter" || key === "Space")) return;
        if (drivingCodes.includes(key) || key === "Escape" || key === "Enter") e.preventDefault();
        if (e.repeat || desktopPad?.active && drivingCodes.includes(key)) return;
        if (key === "KeyV" && !tuning(mode)) {
          e.preventDefault();
          movie.toggle();
          return;
        }
        if (key === "KeyM") {
          audioDrive.toggle();
          return;
        }
        if (mode === "run" && drivingCodes.includes(key)) audioDrive.wake();
        if (key === "Escape" || key === "KeyP") {
          pause();
          return;
        }
        if (mode === "audio") return;
        if (key === "KeyF") {
          screenSize();
          return;
        }
        if (phoneLayout && key === "KeyB") {
          bypass = !bypass;
          lens();
          movie.changed();
          return;
        }
        if (key === "KeyR") {
          restartGrid();
          return;
        }
        if (mode === "pause" || tuning(mode)) {
          if (key === "Enter") pause();
          return;
        }
        if (mode === "crash" || car.crashing) {
          if (!car.recoverableHit && key === "Enter") restartGrid();
          return;
        }
        if (key === "KeyH") {
          selectHUD();
          return;
        }
        if (key === "KeyE") {
          driverWipe();
          return;
        }
        if (key === "Enter") {
          if (mode === "done") {
            if (sprintMode) restartGrid();
            else restart();
          } else if (mode === "ready") {
            introGo();
            readyGas = !phoneLayout && !desktopPad?.active;
          }
          return;
        }
        if (!drivingCodes.includes(key)) return;
        if (mode === "done") return;
        if (["KeyW", "ArrowUp", "KeyS", "ArrowDown"].includes(key)) introGo();
        keys.add(key);
      });
      watchWindow("keyup", (e) => keys.delete(e.code));
      watchWindow("blur", unfocus);
      watchDocument("visibilitychange", () => {
        if (document.hidden) unfocus();
        clockLast = performance.now();
      });
      // Потеря WebGL-контекста (сон телефона, сброс драйвера): без кадра ехать нельзя —
      // ставим паузу и замораживаем animate, пока браузер не вернёт контекст.
      // lifetime отсекает намеренный forceContextLoss при смене трассы.
      canvas.addEventListener("webglcontextlost", () => {
        contextLost = true;
        if (exportingMovie) movie.dismiss();
        unfocus();
      }, { signal: lifetime.signal });
      canvas.addEventListener("webglcontextrestored", () => {
        contextLost = false;
        unfocus();
        nextRear = null;
        dirty = true;
      }, { signal: lifetime.signal });
      canvas.onpointerdown = (e) => {
        if (car.crashing || car.wakeAge < 0.62 || drag || e.pointerType === "touch" && !e.isPrimary) return;
        if (tuning(mode)) {
          pause();
          return;
        }
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: userYaw, pitch: lookUp };
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove = (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        userYaw = driveClamp(drag.yaw + (e.clientX - drag.x) * 1.78 / canvas.clientWidth, -0.8, 0.68);
        lookUp = driveClamp(drag.pitch - (e.clientY - drag.y) * 1.16 / (outputRect ? canvas.clientWidth * 9 / 16 : canvas.clientHeight), -0.36, 0.235);
        dirty = true;
      };
      canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = (e) => {
        if (drag?.id === e.pointerId) drag = null;
      };
      document.querySelectorAll("#touch button").forEach((b) => {
        const code = b.dataset.key;
        b.onpointerdown = (e) => {
          if (mode !== "run") return;
          e.preventDefault();
          b.setPointerCapture(e.pointerId);
          audioDrive.wake();
          b.dataset.pointer = String(e.pointerId);
          keys.add(code);
          b.classList.add("down");
        };
        b.onlostpointercapture = b.onpointerup = b.onpointercancel = (e) => {
          if (b.dataset.pointer !== String(e.pointerId)) return;
          delete b.dataset.pointer;
          keys.delete(code);
          b.classList.remove("down");
        };
      });
      const rearPeriod = 1e3 / 30;
      let nextRear = null, previousHits = 0;
      async function replayRide(tape, frames, progress, signal) {
        const restore = takeSnapshot(), live = takeSettings(), width = canvas.width, height = canvas.height;
        const samples = cockpit.samples;
        function size(w2, h2, aa) {
          if (cockpit.samples !== aa) {
            cockpit.dispose();
            cockpit.samples = aa;
          }
          sizeDrive(w2, h2);
        }
        let prior = null;
        function next(index) {
          const first = index * rideTicksPerFrame, end = Math.min(first + rideTicksPerFrame, tape.ticks.length);
          const states = [];
          for (let base = first; base < end; base += rideTicksPerBlock) {
            for (let j = base; j < Math.min(base + rideTicksPerBlock, end); j++) {
              const tick = tape.ticks[j];
              if (prior !== tick.config) {
                prior = tick.config;
                setView(prior);
                updateLanternWords.playback?.(prior.inscription);
              }
              userYaw = tick.yaw;
              lookUp = tick.pitch;
              userRoll = tick.roll;
              if (tick.wipe) wipeNow(car.t);
              driveTick(tick.input);
            }
            const sound = prior.audio;
            const state = driveSoundState(car, sound.surface * 0.01, base === 0, Math.min(end - base, rideTicksPerBlock) / rideTickRate);
            state.exhaust = sound.exhaust * 0.01;
            state.mix = sound;
            states.push(state);
          }
          window.pioneer.playback(tape.ticks[end - 1].radio);
          draw(1, null, true);
          return states;
        }
        try {
          exportingMovie = true;
          tape.start();
          size(rideVideo.width, rideVideo.height, Math.min(4, renderer.capabilities.maxSamples));
          return await encodeRide(canvas, frames, next, progress, signal, tape.ticks.length, tape.radio.cues);
        } finally {
          window.pioneer.playback(null);
          updateLanternWords.playback?.(null);
          restore();
          setView(live);
          exportingMovie = false;
          if (phoneLayout) size(width, height, samples);
          else {
            if (cockpit.samples !== samples) {
              cockpit.dispose();
              cockpit.samples = samples;
            }
            desktopSize(true);
          }
          nextRear = null;
          draw(1);
          clockLast = performance.now();
          frameStats.previous = null;
          dirty = true;
        }
      }
      const movie = rideRecorder({
        get,
        click,
        mode: () => mode,
        home: () => returnMode,
        pause,
        flash,
        display,
        settings: takeSettings,
        checkpoint: takeSnapshot,
        replay: replayRide
      });
