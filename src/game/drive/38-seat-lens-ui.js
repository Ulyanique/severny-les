// @module: UI посадки/линзы/зеркал (первую строку build.mjs срезает; исходник — legacy v93)
      }, cameraRange = function(id, field, unit = "%", target = driverCamera) {
        const mirrors = target !== driverCamera;
        const slider = get(id), value = get(id + "Value"), key = (mirrors ? "minus34.v1.mirrors." : "minus34.v1.camera.") + field;
        const lo = +slider.min, hi = +slider.max, step = +slider.step, seat = !mirrors && unit !== "%";
        const percent = (n) => 100 * (n - lo) / (hi - lo) + "%";
        slider.value = slider.defaultValue;
        slider.style.setProperty("--home", percent(+slider.defaultValue));
        if (seat || mirrors) slider.title = "\u0414\u0432\u043E\u0439\u043D\u043E\u0439 \u0449\u0435\u043B\u0447\u043E\u043A \u0434\u043B\u044F \u0441\u0431\u0440\u043E\u0441\u0430";
        try {
          const saved = localStorage.getItem(key);
          if (saved !== null && saved.trim() !== "" && +saved >= lo && +saved <= hi && Number.isInteger((+saved - lo) / step)) slider.value = String(+saved);
        } catch {
        }
        function apply(save) {
          const level = Number(slider.value);
          target[field] = seat || mirrors ? level : level / 100;
          if (mirrors) updateCar.setMirrors(target.height, target.size);
          slider.style.setProperty("--level", percent(level));
          value.value = (lo < 0 && level > 0 ? "+" : "") + (unit.startsWith(" ") ? unitText(level, unit.trim()) : localNumber(level) + unit);
          slider.setAttribute("aria-valuetext", value.value);
          dirty = true;
          if (save) try {
            localStorage.setItem(key, String(level));
          } catch {
          }
        }
        if (seat) repaintRanges.push(() => apply(false));
        function reset() {
          slider.value = slider.defaultValue;
          apply(true);
        }
        slider.oninput = () => {
          apply(true);
          if (seat) lens();
        };
        slider.ondblclick = () => {
          reset();
          if (seat) lens();
        };
        apply(false);
        return reset;
      }, showSpeedFields = function(save = false, source = null) {
        if (+speedEnd.value - +speedStart.value < 5) {
          if (source === speedEnd) speedStart.value = +speedEnd.value - 5;
          else speedEnd.value = +speedStart.value + 5;
        }
        speedFocal.max = driverCamera.focal;
        speedFocal.disabled = driverCamera.focal <= 14;
        speedFocal.value = min(+speedFocal.value, driverCamera.focal);
        speedLens.start = +speedStart.value;
        speedLens.end = +speedEnd.value;
        speedLens.wide = +speedFocal.value;
        const on = speedLens.enabled;
        get("speedLensEnabled").textContent = tr(on ? "\u0412\u043A\u043B." : "\u0412\u044B\u043A\u043B.");
        get("speedLensEnabled").setAttribute("aria-pressed", String(on));
        for (const field of [...speedFields, speedPreview]) {
          const range = +field.max - +field.min;
          const pct = (v) => (range ? 100 * driveClamp((v - field.min) / range, 0, 1) : 0) + "%";
          field.style.setProperty("--level", pct(+field.value));
          field.style.setProperty("--home", pct(+field.defaultValue));
          const label = field === speedFocal ? mmText(+field.value) : unitText(field.value, "\u043A\u043C/\u0447");
          get(field.id + "Value").value = label;
          field.setAttribute("aria-valuetext", label);
        }
        get("speedLensRange").textContent = speedFocal.disabled ? tr("14 \u043C\u043C \u2014 \u0441\u0430\u043C\u044B\u0439 \u0448\u0438\u0440\u043E\u043A\u0438\u0439 \u0443\u0433\u043E\u043B. \u0423\u0432\u0435\u043B\u0438\u0447\u044C \u0431\u0430\u0437\u043E\u0432\u043E\u0435 \u0444\u043E\u043A\u0443\u0441\u043D\u043E\u0435 \u0432\u043E \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \xAB\u041F\u043E\u0441\u0430\u0434\u043A\u0430\xBB.") : tr("\u041E\u0442 {0} \u0434\u043E {1}. \u041C\u0435\u043D\u044C\u0448\u0435 \u043C\u0438\u043B\u043B\u0438\u043C\u0435\u0442\u0440\u043E\u0432 \u2014 \u0448\u0438\u0440\u0435 \u043A\u0430\u0434\u0440.", mmText(driverCamera.focal), mmText(speedLens.wide));
        get("speedLensValue").value = mmText(focalAtSpeed(+speedPreview.value));
        if (save) try {
          for (const field of speedFields) localStorage.setItem(speedStore + field.id, field.value);
          localStorage.setItem(speedStore + "speedEnabled", on ? "1" : "0");
        } catch {
        }
        if (mode === "seat") previewKmh = get("speedPane").hidden ? 0 : +speedPreview.value;
        dirty = true;
      }, chooseSeatTab = function(speed) {
        get("seatTab").setAttribute("aria-pressed", String(!speed));
        get("speedLensTab").setAttribute("aria-pressed", String(speed));
        get("seatBase").hidden = speed;
        get("speedPane").hidden = !speed;
        get("resetSeat").title = tr(speed ? "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u0438\u0435 \u043D\u0430 \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u0438" : "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043F\u043E\u0441\u0430\u0434\u043A\u0443 \u0438 \u0431\u0430\u0437\u043E\u0432\u044B\u0439 \u043E\u0431\u044A\u0435\u043A\u0442\u0438\u0432");
        seatPanel.scrollTop = 0;
        showSpeedFields();
      }, showMirror = function(side) {
        inspectMirror = side;
        for (const [id, k] of mirrorViews) get(id).setAttribute("aria-pressed", String(k === side));
        lens();
      }, lens = function() {
        const vals = lensInputs.map((v) => {
          v.style.setProperty("--level", v.value + "%");
          v.previousElementSibling.querySelector("output").value = v.value + "%";
          return +v.value;
        });
        applyLens(bypass ? [0, 0, 0] : vals);
        dirty = true;
        panel.classList.toggle("bypass", bypass);
        get("compareLens").setAttribute("aria-pressed", String(bypass));
        get("compareLens").innerHTML = (bypass ? "\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u044D\u0444\u0444\u0435\u043A\u0442\u044B" : "\u0411\u0435\u0437 \u044D\u0444\u0444\u0435\u043A\u0442\u043E\u0432") + " <kbd>B</kbd>";
      }, unfocus = function() {
        audioDrive.stop();
        clearKeys();
        drag = null;
        if (mode === "run") pause();
