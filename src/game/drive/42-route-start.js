// @module: старт маршрута и подсказка качества графики (первую строку build.mjs срезает; исходник — legacy v93)
      }, leaveTitle = function() {
        if (!shotReady) return;
        canvas.style.opacity = "";
        streamAround(car.s);
        updateCar.reset();
        updSnow.reset();
        resetGlass();
        shotReady = false;
        lastShot = null;
        nextRear = null;
        dirty = true;
      }, startRoute = function(wantEndless) {
        if (mode !== "ready" || movie.blocked) return;
        if (endless === wantEndless) {
          introGo();
          readyGas = false;
          return;
        }
        const fragment2 = wantEndless ? "#rally=" + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, "0").toUpperCase() : "#sprint";
        const arm = get("movie").getAttribute("aria-pressed") === "true";
        try {
          history.replaceState(null, "", fragment2);
        } catch {
          location.hash = fragment2;
        }
        const next = { fragment: fragment2, record: arm, hud: showHUD };
        window.isReady = false;
        lifetime.abort();
        clearTimeout(renderTimer);
        clearTimeout(toastTimer);
        audioDrive.dispose();
        movie.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        document.body.classList.remove("north", "home", "titleScene", "marathon", "drive", "clean", "impact");
        for (const el of [...document.body.children]) if (el.localName !== "script" && el.id !== "pioneer-player") el.remove();
        document.body.prepend(...initialDOM.map((el) => el.cloneNode(true)));
        try {
          mountDrive(next);
        } catch (error2) {
          console.error("Course change", error2);
          location.reload();
        }
      }, desktopSize = function(apply) {
        const actual = phoneLayout ? { width: phonePixels(desktopPercent), height: phonePixels(desktopPercent) * 9 / 16 } : desktopRenderSize(desktopPercent);
        if (phoneLayout && lightPhone && actual.width === 1216 && !visibleFrame.x)
          actual.height = Math.round(actual.height * (1 - visibleFrame.y - visibleFrame.top));
        get("renderPx").textContent = actual.width + " \xD7 " + actual.height;
        get("renderPercent").textContent = desktopPercent + "%";
        get("renderScale").value = desktopPercent;
        get("renderScale").style.setProperty("--level", (desktopPercent - 50) * 2 + "%");
        if (apply && !exportingMovie) {
          clearTimeout(renderTimer);
          if (phoneLayout) sizeDrive(actual.width);
          else resizeDesktopRender(desktopPercent);
          nextRear = null;
          dirty = true;
        }
      }, selectLimit = function(n) {
        frameLimit = [30, 60].includes(n) ? n : 0;
        frameDeadline = null;
        for (const el of document.querySelectorAll("#fpsLimits button")) el.setAttribute("aria-pressed", String(+el.value === frameLimit));
      }, hideQualityTip = function() {
        if (!qualityTip) return;
        qualityTip.remove();
        qualityTip = null;
        opts.removeAttribute("aria-describedby");
      }, writeQualityTip = function() {
        if (qualityTip) setTwoLines(qualityTip.querySelector("span"), "\u0415\u0441\u043B\u0438 \u0438\u0433\u0440\u0430 \u0442\u043E\u0440\u043C\u043E\u0437\u0438\u0442, \u0443\u043C\u0435\u043D\u044C\u0448\u0438\u0442\u0435 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445|\u043C\u0430\u0441\u0448\u0442\u0430\u0431 \u0440\u0435\u043D\u0434\u0435\u0440\u0430 \u0438 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u044F.");
      }, offerQualityTip = function() {
        if (launch || phoneLayout || mode !== "ready" || opts.matches(":hover,:focus-visible")) return;
        const hint = qualityTip = document.createElement("button");
        hint.type = "button";
        hint.id = "qualityHint";
        hint.tabIndex = -1;
        hint.innerHTML = '<i aria-hidden="true"></i><span></span>';
        writeQualityTip();
        opts.setAttribute("aria-describedby", hint.id);
        hint.onclick = () => opts.click();
        hint.onanimationend = (e) => {
          if (e.target === hint) hideQualityTip();
        };
        opts.addEventListener("pointerenter", hideQualityTip, { signal: lifetime.signal, once: true });
        opts.addEventListener("focus", hideQualityTip, { signal: lifetime.signal, once: true });
        get("actions").append(hint);
