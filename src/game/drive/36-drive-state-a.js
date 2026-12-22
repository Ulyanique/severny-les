// @module: состояние заезда (блок): кадры, дистанция, режимы, старт/финиш (первую строку build.mjs срезает; исходник — legacy v93)
    {
      let resetFrames = function() {
        frameStats = { previous: null, ms: 0, n: 0, count: 0, first: 0, last: 0, worst: Infinity, where: 0, slow: 0, width: 0 };
        get("frameReport").hidden = true;
      }, trackFrames = function(now) {
        const f = frameStats, prior = f.previous;
        f.previous = now;
        if (prior === null || now <= prior) return;
        const dt = now - prior;
        if (dt > 50.5) f.slow++;
        f.n++;
        f.ms += dt;
        if (f.ms < 1e3) return;
        const hz = f.n * 1e3 / f.ms;
        f.last = hz;
        if (f.count < 3) f.first += hz;
        if (hz < f.worst) {
          f.worst = hz;
          f.where = Math.round(Math.max(0, car.distance));
          f.width = canvas.width;
          f.height = canvas.height;
        }
        f.count++;
        f.ms = f.n = 0;
      }, showFrames = function() {
        const f = frameStats, box = get("frameReport");
        box.hidden = !f.count;
        if (!f.count) return;
        get("frameValues").textContent = tr("FPS \xB7 \u0441\u0442\u0430\u0440\u0442 {0}   /   \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u0441\u0435\u043A\u0443\u043D\u0434\u0430 {1}", Math.round(f.first / Math.min(f.count, 3)), Math.round(f.last));
        get("frameLow").textContent = tr("\u041C\u0438\u043D\u0438\u043C\u0443\u043C \u0437\u0430 \u0441\u0435\u043A\u0443\u043D\u0434\u0443 \xB7 {0} FPS \u043D\u0430 {1} \xB7 {2} \xB7 \u043A\u0430\u0434\u0440\u043E\u0432 \u0434\u043E\u043B\u044C\u0448\u0435 50 \u043C\u0441 \u2014 {3}", Math.round(f.worst), unitText(f.where, "\u043C"), f.width === 1216 ? f.height + "p" : f.width === 1280 ? "720p" : "Full HD", f.slow);
      }, streamAround = function(s) {
        if (!endless) return;
        updRoad.ensure(s);
        updForest.ensure(s);
        ensureFixtures(s);
        poleImpacts.ensure(s);
        roadside.ensure(s);
        if (ensureChevrons) ensureChevrons(s);
        streamSnowProfile(s);
      }, formatDistance = function(m) {
        const metres = Math.floor(max(0, m));
        return metres < 1e3 ? unitText(metres, "\u043C") : unitText((metres / 1e3).toFixed(3), "\u043A\u043C");
      }, saveDistance = function(force = false) {
        if (!endless || !car || !highWater) return;
        const metres = Math.floor(highWater);
        rankedRun?.progress(metres, car.t, force);
        if (metres <= (best || 0) || !force && metres - lastSaved < 100) return;
        lastSaved = metres;
        best = driverBook.improve(recordKey(), metres, true);
      }, goCourse = function(hash) {
        if (movie.active) {
          flash(tr("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0438 \u0437\u0430\u043F\u0438\u0441\u044C \u043A\u043B\u0430\u0432\u0438\u0448\u0435\u0439 V"));
          return;
        }
        if (location.hash === hash) return;
        try {
          history.replaceState(null, "", hash);
        } catch {
          location.hash = hash;
        }
        location.reload();
      }, interpolate = function(o, a, b, f) {
        for (const k of motionKeys) o[k] = mix(a[k], b[k], f);
        o.recoverableHit = b.recoverableHit;
        o.lensKmh = mix(a.lensKmh, b.lensKmh, f);
        o.gear = b.gear;
        o.fromGear = b.fromGear;
        o.nextGear = b.nextGear;
        o.shift = a.shift >= 0 && b.shift >= 0 ? mix(a.shift, b.shift, f) : b.shift;
      }, display = function(t) {
        const c = Math.floor(t * 100 + 1e-5);
        return Math.floor(c / 6e3) + ":" + String(Math.floor(c / 100) % 60).padStart(2, "0") + "." + String(c % 100).padStart(2, "0");
      }, personal = function() {
        best = driverBook.best(recordKey());
        previousBest = lastSaved = best || 0;
        get("miniBest").textContent = get("bestIntro").textContent = endless ? best ? tr("\u0420\u0435\u043A\u043E\u0440\u0434 {0}", formatDistance(best)) : tr("\u041D\u0430 \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u044E") : best ? tr("\u041B\u0443\u0447\u0448\u0435\u0435 {0}", display(best)) : tr("\u041D\u0430 \u0432\u0440\u0435\u043C\u044F");
      }, buildMap = function() {
        const mapMetres = endless ? 1500 : routeLength;
        const pts = [];
        for (let m = 0; m <= mapMetres; m += 4) pts.push(roadX(roadStation(m)));
        if (mapMetres % 4) pts.push(roadX(finishStation));
        const lo = Math.min(...pts), scale = 42 / Math.max(1, Math.max(...pts) - lo);
        const y = (x) => (16 + (x - lo) * scale).toFixed(2);
        const path = pts.map((x, i) => (i ? "L" : "M") + (8 + 300 * Math.min(mapMetres, i * 4) / mapMetres).toFixed(2) + " " + y(x)).join("");
        get("mapView").innerHTML = '<path stroke="#e1e4e6" stroke-width="2" d="' + path + '"/><circle cx="8" cy="' + y(pts[0]) + '" r="4.3" stroke="none" fill="#ffb574"/><path stroke="#ffb574" transform="translate(308 ' + y(pts.at(-1)) + ')" d="M0 0V-13M1 -12h8l-2 2.5 2 2.5H1Z"/>';
        if (endless) {
          const svg = get("mapView");
          svg.lastElementChild.remove();
          const trail = document.createElementNS("http://www.w3.org/2000/svg", "path");
          trail.setAttribute("d", "M308 " + y(pts.at(-1)) + "h13");
          trail.setAttribute("stroke", "#ffb574");
          trail.setAttribute("stroke-dasharray", "2 3");
          svg.appendChild(trail);
          return;
        }
        for (const item of bendNotes) {
          const tick = document.createElement("b");
          tick.style.left = 100 * item[0] / routeLength + "%";
          get("line").appendChild(tick);
        }
      }, flash = function(s) {
        if (mode === "run" && musicHint) musicHint.hidden = true;
        clearTimeout(toastTimer);
        get("toast").textContent = s;
        get("toast").hidden = false;
        toastTimer = setTimeout(() => get("toast").hidden = true, 1650);
      }, setMode = function(m) {
        nextRear = null;
        if (mode === "mirrors" && m !== "mirrors") {
          inspectMirror = 0;
          lens();
        }
        if (mode === "seat" && m !== "seat") previewKmh = null;
        if (mode === "audio" && m !== "audio") audioDrive.stop();
        get("audioPanel").hidden = m !== "audio";
        if (m !== "run") enteringRace = false;
        mode = m;
        movie.modeChanged();
        dirty = true;
        clockLast = performance.now();
        carry = 0;
        if (mode === "run") {
          frameStats.previous = null;
          audioDrive.wake();
        }
        audioDrive.adjust();
        document.body.classList.toggle("drive", m === "run");
        document.body.classList.toggle("clean", m === "run" && !showHUD);
        get("intro").hidden = m !== "ready";
        get("finish").hidden = m !== "done";
        get("crash").hidden = m !== "crash" && !((m === "pause" || tuning(m)) && returnMode === "crash");
        get("crash").style.visibility = m === "seat" || m === "mirrors" ? "hidden" : "";
        get("crash").inert = m !== "crash";
        document.body.classList.toggle("impact", !!car?.crashing || car?.wakeAge < 1.32);
        get("hud").hidden = m !== "run" || car.crashing || car.wakeAge < 1.32;
        get("pause").hidden = m !== "pause";
        get("actions").hidden = m === "pause" || tuning(m);
        mirrorPanel.hidden = m !== "mirrors";
        seatPanel.hidden = m !== "seat";
        panel.hidden = m !== "lens";
        get("toast").hidden = true;
        opts.querySelector("path").setAttribute("d", m === "run" ? "M8 5v14m8-14v14" : "M5 5h14M5 12h14M5 19h14");
        opts.querySelector("span").textContent = m === "run" ? "\u041F\u0430\u0443\u0437\u0430" : "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435";
        if (m !== "run") {
          clearKeys();
          drag = null;
        } else touchLayout?.apply();
        if (m === "pause") {
          showFrames();
          if (returnMode !== "pause") get("pause").querySelector(".menu").scrollTop = 0;
          saveDistance(true);
          get("menuTitle").textContent = returnMode === "run" ? "\u041F\u0430\u0443\u0437\u0430" : "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435";
          get("resume").textContent = returnMode === "run" ? "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C" : "\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F";
        }
        syncDesktopMenu(m);
