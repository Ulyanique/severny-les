// @module: выбор страны водителя с флагами (первую строку build.mjs срезает; исходник — legacy v93)
    function countryPicker({ get, onSelect, onBack }) {
      const page = get("countryPage"), field = get("countrySearch"), list = get("countryList");
      let selected = "", lastLang = "", names, rows = [];
      const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "").replace(/[\p{P}\s]+/gu, " ").trim();
      function countryName(code) {
        if (lastLang !== langCode()) {
          lastLang = langCode();
          names = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(document.documentElement.lang, { type: "region" }) : null;
        }
        return names?.of(code) || countryNames[code] || code;
      }
      function flag(code, spoken = true) {
        const el = document.createElement("span");
        el.className = "driverCountry";
        el.dataset.code = code;
        el.dir = "ltr";
        if (spoken) {
          el.title = countryName(code);
          el.setAttribute("role", "img");
          el.setAttribute("aria-label", el.title);
        } else el.setAttribute("aria-hidden", "true");
        const pic = document.createElement("img");
        pic.alt = "";
        pic.draggable = false;
        pic.width = 24;
        pic.height = 18;
        pic.onerror = () => el.textContent = code;
        pic.loading = "lazy";
        pic.src = countryFlags[code];
        el.append(pic);
        return el;
      }
      function badge(el, code) {
        el.querySelector(".driverCountry")?.remove();
        if (code && countryFlags[code]) el.prepend(flag(code));
      }
      function refresh() {
        const query = fold(field.value);
        const exact = [], prefix = [], matches = [];
        for (const row of rows) {
          if (!query || row.matches.includes(query)) exact.push(row.button);
          else if (row.matches.some((s) => s.startsWith(query))) prefix.push(row.button);
          else if (row.matches.some((s) => s.includes(query))) matches.push(row.button);
        }
        list.replaceChildren(...exact, ...prefix, ...matches);
        list.toggleAttribute("data-query", !!query);
        list.scrollTop = 0;
        get("noCountry").hidden = list.childElementCount > 0;
      }
      function paint() {
        const order = new Intl.Collator(document.documentElement.lang, { sensitivity: "base" });
        rows = Object.entries(countryNames).map(([code, english]) => {
          const title = countryName(code);
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.code = code;
          button.setAttribute("aria-pressed", String(selected === code));
          const text = document.createElement("span"), tag = document.createElement("small");
          text.textContent = title;
          tag.textContent = code;
          tag.dir = "ltr";
          tag.setAttribute("aria-hidden", "true");
          button.append(flag(code, false), text, tag);
          const aliases = { US: "usa united states america \u0441\u0448\u0430", GB: "uk britain great britain \u0432\u0435\u043B\u0438\u043A\u043E\u0431\u0440\u0438\u0442\u0430\u043D\u0438\u044F \u0430\u043D\u0433\u043B\u0438\u044F", RU: "\u0440\u0444 \u0440\u043E\u0441\u0441\u0438\u044F russian federation", AE: "uae \u043E\u0430\u044D", KR: "south korea \u044E\u0436\u043D\u0430\u044F \u043A\u043E\u0440\u0435\u044F", DE: "deutschland germany", CN: "china prc \u043A\u043D\u0440" };
          return { title, button, matches: [code, title, english, ...aliases[code] ? [aliases[code]] : []].map(fold) };
        }).sort((a, b) => Number(b.button.dataset.code === selected) - Number(a.button.dataset.code === selected) || order.compare(a.title, b.title));
        refresh();
      }
      function labels() {
        get("countryTitle").textContent = tr("\u041E\u0442\u043A\u0443\u0434\u0430 \u0442\u044B?");
        get("countryHint").textContent = tr("\u0412\u044B\u0431\u0435\u0440\u0438 \u0441\u0442\u0440\u0430\u043D\u0443. \u0415\u0451 \u0444\u043B\u0430\u0433 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u0440\u044F\u0434\u043E\u043C \u0441 \u0438\u043C\u0435\u043D\u0435\u043C \u0432 \u0442\u0430\u0431\u043B\u0438\u0446\u0435 \u0440\u0435\u043A\u043E\u0440\u0434\u043E\u0432.");
        field.placeholder = tr("\u041F\u043E\u0438\u0441\u043A \u0441\u0442\u0440\u0430\u043D\u044B");
        field.setAttribute("aria-label", field.placeholder);
        get("countryBack").textContent = tr("\u041D\u0430\u0437\u0430\u0434");
        get("countrySkip").textContent = tr(selected ? "\u0411\u0435\u0437 \u0444\u043B\u0430\u0433\u0430" : "\u041F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u044C");
        get("noCountry").textContent = tr("\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E");
        list.setAttribute("aria-label", tr("\u0412\u044B\u0431\u0435\u0440\u0438 \u0441\u0442\u0440\u0430\u043D\u0443"));
        if (!page.hidden) paint();
      }
      function show(code) {
        selected = code;
        page.hidden = false;
        field.value = "";
        labels();
        if (!phoneLayout) field.focus({ preventScroll: true });
      }
      function hide() {
        page.hidden = true;
        rows = [];
        list.replaceChildren();
        field.value = "";
      }
      list.onclick = (e) => {
        const button = e.target.closest("button[data-code]");
        if (button && !button.hidden) onSelect(button.dataset.code);
      };
      field.oninput = refresh;
      page.onkeydown = (e) => {
        if (e.isComposing) return;
        const inField = e.target === field;
        if (!inField && !list.contains(e.target)) return;
        const buttons = [...list.querySelectorAll("button:not([hidden])")];
        if (e.key === "Enter" && inField) {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat && buttons.length) {
            if (buttons.length === 1 || field.value.trim()) buttons[0].click();
            else buttons[0].focus();
          }
          return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const i = inField ? e.key === "ArrowDown" ? 0 : buttons.length - 1 : buttons.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
        (buttons[i] || field).focus();
      };
      get("countrySkip").onclick = () => onSelect("");
      get("countryBack").onclick = onBack;
      return { show, hide, labels, badge, get open() {
        return !page.hidden;
      } };
    }
