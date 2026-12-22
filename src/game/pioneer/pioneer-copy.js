// @module: переводы плеера Pioneer (9 языков) (первую строку build.mjs срезает; исходник — legacy v93)
  var pioneerCopy = (() => {
    const codes = ["ru", "en", "de", "fr", "es", "pt", "ar", "ja", "zh"];
    const words = /* @__PURE__ */ Object.create(null);
    const rows = `__PIONEER_ROWS__`;
    for (const row of rows.trim().split("\n")) {
      const [key, ...text] = row.split("|");
      words[key] = Object.fromEntries(codes.map((code, i) => [code, text[i]]));
    }
    return (key, arg) => words[key][northLocale.langCode()].replace("{0}", () => arg);
  })();
