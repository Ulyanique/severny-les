// @module: привязка переводимых подписок к DOM (первую строку build.mjs срезает; исходник — legacy v93)
    function bindDrivingText() {
      const bindings = [];
      function bind(target, field) {
        const original = target[field], key = original.trim(), plain = key.replace(/ · (?:Esc|V|F|M)$/, "");
        if (!northLocale.has(plain)) return;
        const at = original.indexOf(plain);
        bindings.push(() => target[field] = original.slice(0, at) + tr(plain) + original.slice(at + plain.length));
      }
      for (const root of document.querySelectorAll("#intro,#pause,#hud,#finish,#crash,#moviePanel,#actions,#audioPanel,#seatPanel,#mirrorPanel,#stage,#touch,#screenHelp")) {
        const nodes = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        let el = root;
        while (el) {
          if (el.nodeType === 3) bind(el, "data");
          else for (const attr of ["title", "aria-label"]) {
            const value = el.getAttributeNode(attr);
            if (value) bind(value, "value");
          }
          el = nodes.nextNode();
        }
      }
      return () => {
        for (const paint of bindings) paint();
      };
    }
    function setTwoLines(el, key) {
      const [first, second] = tr(key).split("|");
      el.replaceChildren(first, document.createElement("br"), " " + second);
    }
