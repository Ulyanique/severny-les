// @module: меню выбора языка (первую строку build.mjs срезает; исходник — legacy v93)
    function languageMenu(signal, onChange) {
      const { languages, selection, select, detect } = northLocale;
      const opener = document.createElement("button");
      opener.id = "languageButton";
      opener.type = "button";
      opener.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.3"/><ellipse cx="12" cy="12" rx="4.3" ry="9.3"/><path d="M3 12h18"/></svg><span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg>';
      opener.setAttribute("aria-haspopup", "listbox");
      opener.setAttribute("aria-controls", "languageMenu");
      opener.setAttribute("aria-expanded", "false");
      const backdrop = document.createElement("div"), menu = document.createElement("div");
      backdrop.id = "languageBackdrop";
      backdrop.hidden = true;
      menu.id = "languageMenu";
      menu.setAttribute("role", "listbox");
      backdrop.append(menu);
      document.body.append(backdrop);
      const choices = [];
      let here = "ready", current = 0;
      function choose(code) {
        close();
        select(code);
        render();
        onChange();
        opener.focus({ preventScroll: true });
      }
      for (const code of ["", ...Object.keys(languages)]) {
        const b = document.createElement("button");
        b.type = "button";
        b.tabIndex = -1;
        b.dataset.code = code;
        b.setAttribute("role", "option");
        const name = document.createElement("span"), short = document.createElement("small");
        if (code) {
          const meta = languages[code];
          name.textContent = meta[0];
          name.lang = meta[2];
          name.dir = code === "ar" ? "rtl" : "ltr";
          short.textContent = code.toUpperCase();
        }
        short.setAttribute("aria-hidden", "true");
        b.append(name, short);
        menu.append(b);
        choices.push(b);
        b.onclick = () => choose(code);
      }
      function render() {
        const active = languages[langCode()];
        opener.querySelector("span").textContent = active[1];
        opener.setAttribute("aria-label", tr("\u042F\u0437\u044B\u043A") + " \xB7 " + active[0]);
        opener.title = tr("\u042F\u0437\u044B\u043A") + " \xB7 " + active[0];
        menu.setAttribute("aria-label", tr("\u042F\u0437\u044B\u043A"));
        choices[0].firstChild.textContent = tr("\u041A\u0430\u043A \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435");
        choices[0].lastChild.textContent = detect().toUpperCase();
        for (const b of choices) b.setAttribute("aria-selected", String(b.dataset.code === selection()));
      }
      function focus(index) {
        current = (index + choices.length) % choices.length;
        const el = choices[current];
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "nearest" });
      }
      function place() {
        if (backdrop.hidden) return;
        const box = opener.getBoundingClientRect();
        if (here === "ready" && !document.body.classList.contains("driverPage")) {
          menu.style.maxHeight = Math.max(50, innerHeight - 32) + "px";
          menu.style.left = (innerWidth - menu.offsetWidth) / 2 + "px";
          menu.style.top = (innerHeight - menu.offsetHeight) / 2 + "px";
          return;
        }
        const left = here === "ready" ? box.left : box.right - menu.offsetWidth;
        menu.style.left = Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, left)) + "px";
        const top = Math.max(8, Math.min(innerHeight - 128, box.bottom + 8));
        menu.style.top = top + "px";
        menu.style.maxHeight = Math.max(86, innerHeight - top - 12) + "px";
      }
      function open() {
        backdrop.hidden = false;
        opener.setAttribute("aria-expanded", "true");
        place();
        focus(choices.findIndex((b) => b.dataset.code === selection()));
      }
      function close() {
        backdrop.hidden = true;
        opener.setAttribute("aria-expanded", "false");
      }
      function move(mode) {
        here = mode;
        close();
        opener.hidden = mode !== "ready" && mode !== "pause";
        if (mode === "ready") document.getElementById("intro").prepend(opener);
        if (mode === "pause") document.getElementById("leavePanel").before(opener);
      }
      opener.onclick = open;
      backdrop.onclick = (e) => {
        if (e.target === backdrop) {
          close();
          opener.focus({ preventScroll: true });
        }
      };
      window.addEventListener("resize", place, { signal });
      window.addEventListener("keydown", (e) => {
        if (backdrop.hidden) {
          if (e.target === opener && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            open();
          }
          return;
        }
        e.stopImmediatePropagation();
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        const key = e.key;
        if (key === "Escape" || key === "Tab") {
          close();
          opener.focus({ preventScroll: true });
          return;
        }
        if (key === "ArrowDown" || key === "ArrowUp") focus(current + (key === "ArrowDown" ? 1 : -1));
        else if (key === "Home" || key === "End") focus(key === "Home" ? 0 : choices.length - 1);
        else if ((key === "Enter" || key === " ") && !e.repeat) choices[current].click();
        else if (key.length === 1) {
          const i = choices.findIndex((b) => b.firstChild.textContent.toLowerCase().startsWith(key.toLowerCase()));
          if (i >= 0) focus(i);
        }
      }, { capture: true, signal });
      render();
      move("ready");
      return { move };
    }
