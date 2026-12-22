// @module: меню водителя и рекордов (первую строку build.mjs срезает; исходник — legacy v93)
    function buildDriverMenu({ get, baseKey, formatDistance, display, openPage, closePage }) {
      const root = get("intro");
      root.insertAdjacentHTML("beforeend", `
 <div id="driverDock">
  <button type="button" id="driverEdit" aria-controls="driverWelcome">
   <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c0-7.5 15-7.5 15 0"/></svg><bdi></bdi>
  </button>
  <button type="button" id="showRecords" aria-controls="records">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4h11v4.5c0 3.8-2.6 6.5-5.5 6.5s-5.5-2.7-5.5-6.5zM6 6H2.5q0 6 5 6M18 6h3.5q0 6-5 6M12 15v5m-4 0h8"/></svg><span></span>
  </button>
 </div>
 <div id="driverLayer" hidden>
  <form id="driverWelcome" hidden autocomplete="off" aria-labelledby="nameTitle" aria-describedby="nameHint">
   <h2 id="nameTitle"></h2>
   <p id="nameHint"></p>
   <div class="driverField">
    <input id="driverName" dir="auto" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" enterkeyhint="done">
    <button id="driverConfirm" type="submit"><span></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>
   </div>
   <div id="shareBox">
    <label><input id="shareRecords" type="checkbox" aria-describedby="shareHint"><span id="shareLabel"></span></label>
    <div id="shareHint"></div>
   </div>
   <div class="driverLinks"><button id="driverCancel" type="button" hidden></button><button type="button" id="driverSkip"></button></div>
  </form>
  <section id="countryPage" hidden aria-labelledby="countryTitle" aria-describedby="countryHint">
   <h2 id="countryTitle"></h2>
   <p id="countryHint"></p>
   <div class="countryBox">
    <label for="countrySearch">
     <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
     <input id="countrySearch" autocomplete="off" type="search" dir="auto" spellcheck="false" maxlength="64" enterkeyhint="search">
    </label>
    <div id="countryList" role="group"></div>
    <p id="noCountry" hidden role="status"></p>
   </div>
   <div class="driverLinks"><button id="countryBack" type="button"></button><button type="button" id="countrySkip"></button></div>
  </section>
  <section id="records" hidden aria-labelledby="recordsTitle">
   <h2 id="recordsTitle"></h2>
   <div id="rankScope" role="group">
     <button id="rankWorld" type="button"></button>
     <button id="rankLocal" type="button"></button>
     <button id="rankTop" type="button" hidden><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 4h14M5.5 14 12 7.5 18.5 14M12 8v12"/></svg></button>
     <button id="rankRefresh" type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 9a8.3 8.3 0 1 0 0 6M20 3v6h-6"/></svg></button>
   </div>
   <div id="recordModes" role="group">
     <button id="rankRally" type="button"><span></span></button>
     <button id="rankSprint" type="button"><span></span></button>
   </div>
   <div id="rankWindow">
   <div id="rankingScroll" tabindex="0">
    <table><thead><tr><th scope="col">#</th><th scope="col" id="recordPerson"></th><th scope="col" id="recordMeasure"></th></tr></thead><tbody id="recordRows"></tbody></table>
    <p id="emptyRecord" role="status"></p><button id="rankMore" type="button" hidden></button>
   </div>
   <button id="rankPin" type="button" aria-controls="rankingScroll" hidden>
    <span class="rankPosition"><span id="rankLabel"></span><span id="rankFraction"></span></span>
    <span id="rankName"><bdi></bdi></span>
    <bdi id="rankValue"></bdi>
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>
   </button>
   </div>
   <button id="recordsBack" type="button"></button>
  </section>
  <div id="driverNote"></div>
 </div>`);
      const field = get("driverName"), confirm = get("driverConfirm"), form = get("driverWelcome"), layer = get("driverLayer"), dock = get("driverDock"), board = get("records"), edit = get("driverEdit"), rank = get("showRecords");
      let distance = true, first = false;
      const picker = countryPicker({ get, onSelect: (code) => set(field.value, code), onBack: backToName });
      function backToName() {
        picker.hide();
        form.hidden = false;
        field.focus({ preventScroll: true });
      }
      for (const mode of ["Rally", "Sprint"]) {
        const button = get("rank" + mode);
        button.prepend(get("choose" + mode).querySelector("svg").cloneNode(true));
        button.onclick = () => {
          distance = mode === "Rally";
          paintBoard();
        };
      }
      const share = get("shareRecords"), scope = get("rankScope"), more = get("rankMore"), note = get("driverNote");
      let world2 = onlineBoard.enabled, sequence = 0;
      scope.hidden = get("shareBox").hidden = !onlineBoard.enabled;
      get("rankWorld").onclick = () => {
        world2 = true;
        paintBoard();
      };
      get("rankLocal").onclick = () => {
        world2 = false;
        paintBoard();
      };
      get("rankRefresh").onclick = () => paintBoard();
      more.onclick = () => paintBoard(true);
      function hint() {
        note.textContent = tr(!driverBook.persistent ? "\u0420\u0435\u043A\u043E\u0440\u0434\u044B \u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F \u0434\u043E \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B." : onlineBoard.enabled && board.hidden ? "\u0413\u043E\u0441\u0442\u0435\u0432\u044B\u0435 \u0441\u0442\u0430\u0440\u0442\u044B \u0441\u0447\u0438\u0442\u0430\u0435\u043C \u0430\u043D\u043E\u043D\u0438\u043C\u043D\u043E. \u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435." : !board.hidden && world2 ? "\u041E\u0431\u0449\u0438\u0439 \u0440\u0435\u0439\u0442\u0438\u043D\u0433" : "\u0420\u0435\u043A\u043E\u0440\u0434\u044B \u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435.");
      }
      const pin = get("rankPin"), top = get("rankTop"), body = get("recordRows"), scroll = get("rankingScroll");
      const viewport = get("rankWindow"), header = scroll.querySelector("th");
      let own = null, ownRow = null, nextOffset = 0, fromMiddle = false;
      function valueText(score) {
        return distance ? formatDistance(score) : display(world2 ? score / 1e3 : score);
      }
      function syncPin() {
        if (board.hidden || pin.hidden) return;
        const box = scroll.getBoundingClientRect(), row = ownRow?.getBoundingClientRect();
        const visible = !!row && row.top >= Math.max(box.top, header.getBoundingClientRect().bottom) - 1 && row.bottom <= box.bottom + 1;
        if (visible && document.activeElement === pin) scroll.focus({ preventScroll: true });
        pin.inert = visible;
        pin.setAttribute("aria-hidden", String(visible));
        viewport.classList.toggle("showPin", !visible);
        top.hidden = !fromMiddle && scroll.scrollTop < scroll.clientHeight;
      }
      function setSelf(entry, total) {
        own = entry;
        pin.hidden = !entry;
        viewport.classList.toggle("hasPin", !!entry);
        if (!entry) {
          viewport.classList.remove("showPin");
          top.hidden = !fromMiddle;
          return;
        }
        const fmt = new Intl.NumberFormat(document.documentElement.lang, { numberingSystem: "latn" });
        const fraction = get("rankFraction");
        fraction.replaceChildren();
        const parts = tr("{0} \u0438\u0437 {1}", "@", "#").split(/([@#])/);
        for (const part of parts) {
          if (part === "@" || part === "#") {
            const number = document.createElement("bdi");
            number.className = part === "@" ? "place" : "total";
            number.textContent = fmt.format(part === "@" ? entry.rank : total);
            fraction.append(number);
          } else fraction.append(part);
        }
        const nick = get("rankName"), value = get("rankValue");
        nick.querySelector("bdi").textContent = entry.who;
        picker.badge(nick, entry.country);
        value.dir = distance ? "auto" : "ltr";
        value.textContent = valueText(entry.score);
        pin.setAttribute("aria-label", [tr("\u0412\u0430\u0448\u0435 \u043C\u0435\u0441\u0442\u043E"), fraction.textContent, entry.who, value.textContent, pin.title].join(" \xB7 "));
        syncPin();
      }
      function revealSelf(animate) {
        if (!ownRow) return;
        const row = ownRow.getBoundingClientRect(), box = scroll.getBoundingClientRect();
        const inset = header.offsetHeight;
        const height = viewport.clientHeight;
        scroll.focus({ preventScroll: true });
        scroll.scrollTo({
          top: scroll.scrollTop + row.top - box.top + (row.height - inset - height) / 2,
          behavior: animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant"
        });
        syncPin();
      }
      scroll.addEventListener("scroll", syncPin, { passive: true });
      const sizeWatch = new ResizeObserver(syncPin);
      sizeWatch.observe(scroll);
      sizeWatch.observe(body);
      pin.onclick = () => {
        if (ownRow) revealSelf(true);
        else if (world2 && own) paintBoard(false, true);
      };
      top.onclick = () => {
        if (fromMiddle) paintBoard();
        else scroll.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        scroll.focus({ preventScroll: true });
      };
      async function paintBoard(append = false, near = false) {
        const requestId = ++sequence, empty = get("emptyRecord"), mode = distance ? "rally" : "sprint";
        get("rankRally").setAttribute("aria-pressed", String(distance));
        get("rankSprint").setAttribute("aria-pressed", String(!distance));
        get("rankWorld").setAttribute("aria-pressed", String(world2));
        get("rankLocal").setAttribute("aria-pressed", String(!world2));
        get("rankRefresh").hidden = !world2;
        get("recordMeasure").textContent = tr(distance ? "\u0414\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u044F" : "\u0412\u0440\u0435\u043C\u044F");
        hint();
        note.classList.remove("warning");
        if (!append && !near) {
          body.replaceChildren();
          scroll.scrollTop = 0;
          more.hidden = true;
          ownRow = null;
          nextOffset = 0;
          fromMiddle = false;
          setSelf(null);
        }
        const offset = append ? nextOffset : 0;
        let rows, total, entry = null, base = offset;
        if (world2) {
          if (!append && !near) {
            empty.textContent = tr("\u0417\u0430\u0433\u0440\u0443\u0436\u0430\u0435\u043C \u0440\u0435\u043A\u043E\u0440\u0434\u044B\u2026");
            empty.hidden = false;
          }
          more.disabled = pin.disabled = true;
          try {
            const data = await onlineBoard.list(mode, offset, near);
            if (requestId !== sequence || board.hidden) return;
            rows = data.rows;
            total = data.total;
            base = data.offset ?? offset;
            if (onlineBoard.id && data.self?.playerId === onlineBoard.id) entry = data.self;
            if (onlineBoard.failed(mode)) {
              note.classList.add("warning");
              note.textContent = tr("\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435.");
            }
          } catch {
            if (requestId !== sequence || board.hidden) return;
            const error2 = tr("\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0440\u0435\u0439\u0442\u0438\u043D\u0433\u043E\u043C. \u041B\u0438\u0447\u043D\u044B\u0435 \u0440\u0435\u043A\u043E\u0440\u0434\u044B \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435.");
            if (body.rows.length) {
              note.classList.add("warning");
              note.textContent = error2;
            } else {
              empty.textContent = error2;
              empty.hidden = false;
            }
            return;
          } finally {
            if (requestId === sequence) more.disabled = pin.disabled = false;
          }
        } else {
          rows = driverBook.results(baseKey(distance), distance);
          total = rows.length;
          pin.disabled = false;
        }
        if (near) {
          body.replaceChildren();
          ownRow = null;
          scroll.scrollTop = 0;
        }
        if (!append) fromMiddle = base > 0;
        nextOffset = base + rows.length;
        let last = null, position = 0;
        const self2 = world2 ? onlineBoard.id : null, before = body.rows.length;
        const known = new Set(Array.from(body.rows, (r) => r.dataset.profile));
        rows.forEach(({ who, score, country, playerId, rank: rank2 }, i) => {
          if (world2 && known.has(playerId)) return;
          const row = body.insertRow(), metric = valueText(score);
          if (world2) row.dataset.profile = playerId;
          if (last !== metric) position = i + 1;
          last = metric;
          const flag = world2 ? country : driverBook.country(who);
          if (world2 ? self2 && self2 === playerId : who === driverBook.name) {
            row.setAttribute("aria-current", "true");
            ownRow = row;
            entry = { rank: world2 ? rank2 : position, who, country: flag, score };
          }
          row.insertCell().textContent = world2 ? rank2 : position;
          const nickname = document.createElement("bdi");
          nickname.textContent = who;
          const nameCell = row.insertCell();
          nameCell.append(nickname);
          picker.badge(nameCell, flag);
          const value = document.createElement("bdi");
          value.dir = distance ? "auto" : "ltr";
          value.textContent = metric;
          row.insertCell().append(value);
        });
        empty.textContent = tr(world2 ? "\u0417\u0434\u0435\u0441\u044C \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u043E\u0432." : distance ? "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0437\u0430\u0435\u0437\u0434\u043E\u0432 \u0432 \u0440\u0430\u043B\u043B\u0438." : "\u041F\u043E\u043A\u0430 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0444\u0438\u043D\u0438\u0448\u0438\u0440\u043E\u0432\u0430\u043B \u0432 \u0441\u043F\u0440\u0438\u043D\u0442\u0435.");
        empty.hidden = body.rows.length > 0;
        more.disabled = false;
        more.hidden = !world2 || nextOffset >= total || !rows.length;
        setSelf(entry || (append && ownRow ? own : null), total);
        if (near) revealSelf(false);
        if (append && body.rows.length > before) body.rows[before].scrollIntoView({ block: "nearest" });
      }
      function labels() {
        const dir = langCode() === "ar" ? "rtl" : "ltr";
        dock.dir = layer.dir = dir;
        picker.labels();
        picker.badge(edit, driverBook.country());
        edit.querySelector("bdi").textContent = driverBook.name || tr("\u0413\u043E\u0441\u0442\u044C");
        edit.title = tr("\u0421\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u043C\u044F \u0438\u043B\u0438 \u0441\u0442\u0440\u0430\u043D\u0443");
        edit.setAttribute("aria-label", edit.textContent.trim() + " \xB7 " + edit.title);
        rank.querySelector("span").textContent = get("recordsTitle").textContent = tr("\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u0440\u0435\u043A\u043E\u0440\u0434\u043E\u0432");
        get("nameTitle").textContent = tr("\u041A\u0430\u043A \u0442\u0435\u0431\u044F \u043D\u0430\u0437\u044B\u0432\u0430\u0442\u044C?");
        get("nameHint").textContent = tr("\u0412 \u0442\u0430\u0431\u043B\u0438\u0446\u0435 \u0440\u0435\u043A\u043E\u0440\u0434\u043E\u0432 \u2014 \u0442\u0432\u043E\u0451 \u043B\u0443\u0447\u0448\u0435\u0435 \u0432\u0440\u0435\u043C\u044F \u0432 \u0441\u043F\u0440\u0438\u043D\u0442\u0435 \u0438 \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u044F \u0432 \u0431\u0435\u0441\u043A\u043E\u043D\u0435\u0447\u043D\u043E\u043C \u0440\u0430\u043B\u043B\u0438.");
        field.placeholder = tr("\u0418\u043C\u044F \u0438\u043B\u0438 \u043D\u0438\u043A");
        field.setAttribute("aria-label", field.placeholder);
        confirm.querySelector("span").textContent = tr("\u0414\u0430\u043B\u044C\u0448\u0435");
        get("driverSkip").textContent = tr("\u0415\u0445\u0430\u0442\u044C \u0431\u0435\u0437 \u0438\u043C\u0435\u043D\u0438");
        get("driverCancel").textContent = get("recordsBack").textContent = tr("\u041D\u0430\u0437\u0430\u0434");
        get("recordPerson").textContent = tr("\u0418\u043C\u044F");
        get("rankRally").querySelector("span").textContent = tr("\u0411\u0435\u0441\u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0435 \u0440\u0430\u043B\u043B\u0438");
        get("rankSprint").querySelector("span").textContent = tr("\u0421\u043F\u0440\u0438\u043D\u0442");
        get("shareLabel").textContent = tr("\u041F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C \u043C\u043E\u0438 \u0440\u0435\u043A\u043E\u0440\u0434\u044B");
        get("shareHint").textContent = tr("\u0418\u043C\u044F, \u0444\u043B\u0430\u0433 \u0438 \u0440\u0435\u043A\u043E\u0440\u0434\u044B \u0432\u0438\u0434\u043D\u044B \u0432\u0441\u0435\u043C. \u0414\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0441\u043F\u0440\u0438\u043D\u0442\u0430 \u0441\u0435\u0440\u0432\u0435\u0440 \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u0437\u0430\u043F\u0438\u0441\u044C \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u043C\u0430\u0448\u0438\u043D\u043E\u0439.");
        get("rankWorld").textContent = tr("\u0412 \u043C\u0438\u0440\u0435");
        get("rankLocal").textContent = tr("\u041D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435");
        get("rankRefresh").title = tr("\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0442\u0430\u0431\u043B\u0438\u0446\u0443");
        get("rankRefresh").setAttribute("aria-label", get("rankRefresh").title);
        more.textContent = tr("\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0435\u0449\u0451");
        get("rankLabel").textContent = tr("\u0412\u0430\u0448\u0435 \u043C\u0435\u0441\u0442\u043E");
        top.title = tr("\u041A \u043B\u0438\u0434\u0435\u0440\u0430\u043C");
        top.setAttribute("aria-label", top.title);
        pin.title = tr("\u041A \u043C\u043E\u0435\u043C\u0443 \u043C\u0435\u0441\u0442\u0443");
        hint();
        if (!board.hidden) paintBoard();
      }
      function enter(naming) {
        if (!layer.hidden) return;
        first = driverBook.name === null;
        layer.hidden = false;
        layer.scrollTop = 0;
        form.hidden = !naming;
        board.hidden = naming;
        document.body.classList.add("driverPage");
        dock.hidden = get("chooseMode").hidden = true;
        openPage();
        labels();
        if (naming) {
          field.value = driverBook.name || "";
          share.checked = onlineBoard.consent() === "yes" || !field.value;
          share.onchange = () => {
            share.dataset.manual = "true";
          };
          delete share.dataset.manual;
          get("driverCancel").hidden = first;
          field.oninput();
          if (!phoneLayout) {
            field.focus({ preventScroll: true });
            field.select();
          }
        } else get(distance ? "rankRally" : "rankSprint").focus({ preventScroll: true });
      }
      function close() {
        ++sequence;
        const backTo = board.hidden ? edit : rank;
        picker.hide();
        layer.hidden = form.hidden = board.hidden = true;
        document.body.classList.remove("driverPage");
        dock.hidden = get("chooseMode").hidden = false;
        labels();
        closePage(first);
        if (!first) backTo.focus({ preventScroll: true });
      }
      function set(text, code) {
        driverBook.choose(text, code);
        onlineBoard.choose(driverBook.name, share.checked);
        close();
      }
      field.oninput = (e) => {
        if (!e?.isComposing && Array.from(field.value).length > 20) field.value = Array.from(field.value).slice(0, 20).join("");
        if (!share.dataset.manual) share.checked = onlineBoard.consent(driverBook.clean(field.value)) !== "no" && (onlineBoard.consent(driverBook.clean(field.value)) === "yes" || !driverBook.name || driverBook.clean(field.value) !== driverBook.name);
        confirm.disabled = !driverBook.valid(driverBook.clean(field.value));
      };
      field.oncompositionend = () => field.oninput();
      form.onsubmit = (e) => {
        e.preventDefault();
        const name = driverBook.clean(field.value);
        if (driverBook.valid(name)) {
          field.value = name;
          field.blur();
          form.hidden = true;
          layer.scrollTop = 0;
          picker.show(driverBook.country(name));
        }
      };
      get("driverSkip").onclick = () => set("");
      get("driverCancel").onclick = get("recordsBack").onclick = close;
      edit.onclick = () => enter(true);
      rank.onclick = () => enter(false);
      return {
        labels,
        get open() {
          return !layer.hidden;
        },
        offer() {
          if (driverBook.name === null || onlineBoard.enabled && driverBook.name && onlineBoard.consent() === null) enter(true);
        },
        escape() {
          if (picker.open) backToName();
          else if (first) set("");
          else close();
        }
      };
    }
