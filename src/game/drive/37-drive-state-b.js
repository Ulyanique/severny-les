// @module: состояние заезда: пауза, авария, рестарт, курс (первую строку build.mjs срезает; исходник — legacy v93)
      }, clearKeys = function() {
        touchLayout?.clear();
        keys.clear();
        readyGas = false;
        document.querySelectorAll(".down").forEach((b) => b.classList.remove("down"));
      }, restartGrid = function() {
        if (mode === "ready" || tuning(mode) || mode === "pause" && returnMode === "ready") return;
        if (movie.active) {
          movie.stop();
          get("moviePanel").addEventListener("close", () => restart(true), { once: true, signal: lifetime.signal });
          return;
        }
        restart(true);
      }, restart = function(toGrid = false) {
        if (movie.active) {
          movie.stop();
          return;
        }
        enteringRace = false;
        atGrid = false;
        waitForTriggers = toGrid;
        audioDrive.reset();
        saveDistance(true);
        rankedRun = null;
        highWater = 0;
        rallyAssisted = null;
        streamAround(roadStation(0));
        updateLanternWords.reset?.();
        clearKeys();
        resetFrames();
        personal();
        car = newCar(0);
        lastNote = -1;
        practice = false;
        returnMode = "ready";
        get("crashDistance").textContent = "";
        userYaw = lookUp = userRoll = 0;
        drag = null;
        updateCar.reset();
        resetGlass();
        updSnow.reset();
        roadside.reset();
        poleImpacts.reset();
        ensureChevrons?.reset?.();
        for (const h2 of tracker) put(h2, car);
        if (toGrid) {
          closeDriveHints();
          atGrid = true;
          setMode("run");
          refresh();
          showPioneerHint();
          return;
        }
        setMode("ready");
      }, pause = function() {
        if (mode === "pause" && !get("keySheet").hidden) {
          get("backControls").click();
          return;
        }
        if (mode === "audio") {
          setMode("pause");
          get("openAudio").focus();
          return;
        }
        if (mode === "mirrors") {
          setMode("pause");
          get("openMirrors").focus();
          return;
        }
        if (mode === "seat") {
          setMode("pause");
          get("openSeat").focus();
          return;
        }
        if (mode === "lens") {
          setMode("pause");
          return;
        }
        if (mode === "pause") {
          setMode(returnMode);
          return;
        }
        returnMode = mode;
        setMode("pause");
      }, paintCrash = function() {
        if (endless) {
          saveDistance(true);
          get("crashDistance").textContent = (Math.floor(highWater) > previousBest ? tr("\u041D\u043E\u0432\u044B\u0439 \u0440\u0435\u043A\u043E\u0440\u0434") + " \xB7 " + formatDistance(highWater) : tr("\u041F\u0440\u043E\u0439\u0434\u0435\u043D\u043E {0}", formatDistance(highWater))) + "  /  " + display(car.t);
        } else get("crashDistance").textContent = tr("\u041F\u0440\u043E\u0439\u0434\u0435\u043D\u043E {0} \u0438\u0437 {1}", Math.floor(driveClamp(car.distance, 0, routeLength)), unitText(routeLength, "\u043C"));
      }, crash = function() {
        paintCrash();
        setMode("crash");
      }, paintFinish = function() {
        const record = finishedWithRecord;
        get("finishTitle").textContent = practice ? tr("\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430") : tr(record ? "\u041B\u0443\u0447\u0448\u0435\u0435 \u0432\u0440\u0435\u043C\u044F" : "\u0424\u0438\u043D\u0438\u0448") + "  /  " + raceLabel();
        get("total").textContent = display(car.t);
        get("result").textContent = [
          practice ? tr("\u041E\u0442\u0440\u0435\u0437\u043E\u043A {0}", unitText(Math.round(routeLength), "\u043C")) : best ? tr("\u0420\u0435\u043A\u043E\u0440\u0434 {0}", display(best)) : raceLabel(),
          car.maxSlide > 1 ? tr("\u0417\u0430\u043D\u043E\u0441 {0}", unitText(car.maxSlide.toFixed(1), "\u043C")) : tr("\u0411\u0435\u0437 \u0434\u043B\u0438\u043D\u043D\u043E\u0433\u043E \u0437\u0430\u043D\u043E\u0441\u0430"),
          car.bestAngle > 0.1 ? tr("\u0423\u0433\u043E\u043B \u0434\u043E {0}\xB0", Math.round(car.bestAngle * 180 / PI)) : ""
        ].filter(Boolean).join("   \xB7   ");
      }, finish = function() {
        if (!practice && !endless) rankedRun?.finish(car.t);
        rankedRun = null;
        finishedWithRecord = !practice && (!best || car.t < best);
        if (finishedWithRecord) {
          best = driverBook.improve(recordKey(), car.t, false);
        }
        paintFinish();
        setMode("done");
      }, introGo = function() {
        if (mode === "ready") {
          atGrid = true;
          enteringRace = true;
          setMode("run");
          if (atGrid) {
            refresh();
            if (showHUD) {
              hudHint.hidden = phoneLayout;
              if (musicHint) {
                introVariant = Math.floor(Math.random() * rallyInvites.length);
                renderRallyInvite();
                musicHint.hidden = false;
              }
            }
          }
        }
      }, toggleAssist = function() {
        if (!phoneLayout) return;
        assisted = !assisted;
        get("assist").setAttribute("aria-pressed", String(assisted));
        get("assist").textContent = tr("\u041F\u043E\u043C\u043E\u0449\u044C \u0432 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0438");
        if (sprintMode && car && car.distance > 0 && returnMode === "run") practice = true;
        if (sprintMode || rallyAssisted === null) personal();
      }, driverWipe = function() {
        if (mode === "ready" || mode === "pause" && returnMode === "ready") return;
        if (mode === "pause") setMode(returnMode);
        if (mode === "run" && wipeNow(car.t)) movie.wiped();
      }, selectHUD = function() {
        closeDriveHints();
        showHUD = !showHUD;
        get("hidehud").setAttribute("aria-pressed", String(showHUD));
        document.body.classList.toggle("clean", mode === "run" && !showHUD);
        if (showHUD && car) refresh();
      }, screenFallback = function() {
        if (lifetime.signal.aborted) return;
        if (!handheld || appMode()) {
          flash(tr("\u041F\u043E\u043B\u043D\u044B\u0439 \u044D\u043A\u0440\u0430\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u043E\u043A\u043D\u0435"));
          return;
        }
        if (mode === "run") pause();
        const dialog = get("screenHelp"), paragraphs = dialog.querySelectorAll("p");
        dialog.dir = langCode() === "ar" ? "rtl" : "ltr";
        if (!iosGame) {
          get("screenHeading").textContent = tr("\u041E\u0442\u043A\u0440\u043E\u0439 \u0438\u0433\u0440\u0443 \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435");
          paragraphs[0].textContent = tr("\u0412 \u044D\u0442\u043E\u043C \u043E\u043A\u043D\u0435 \u043F\u043E\u043B\u043D\u044B\u0439 \u044D\u043A\u0440\u0430\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u041E\u0442\u043A\u0440\u043E\u0439 \u0441\u0441\u044B\u043B\u043A\u0443 \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430 \u0438 \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439 \u0441\u043D\u043E\u0432\u0430.");
          paragraphs[1].hidden = true;
        }
        copyGame.hidden = location.protocol !== "https:";
        copyGame.textContent = tr("\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443");
        if (!dialog.open) dialog.showModal();
      }, syncGraphics = function() {
        const h2 = lightPhone && !visibleFrame.x ? Math.round(684 * (1 - visibleFrame.y - visibleFrame.top)) : 684;
        displayModes.compact.label = h2 + "p";
        const item = graphicsSelect.querySelector('[value="compact"]');
        const label = h2 + "p \xB7 1216 \xD7 " + h2;
        if (item.textContent !== label) item.textContent = label;
        graphicsSelect.value = displayMode;
        get("scaleLabel").textContent = displayModes[displayMode].label;
      }, newCourse = function() {
        goCourse("#rally=" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0").toUpperCase());
