// @module: бутстрап: mountDrive() и закрытие IIFE (первую строку build.mjs срезает; исходник — legacy v93)
  // Миграция storage на единый неймспейс minus34.v1.* (см. docs/storage-keys.md).
  // Выполняется один раз: старые ключи остаются резервом, и повторная копия вернула бы
  // то, что игрок уже сбросил (например, раскладку сенсорного управления).
  // Идём по префиксам, а не по порядку localStorage (он не определён): sever2500.camera.*
  // должен выиграть у sever600.camera.* в общем minus34.v1.camera.*.
  try {
    const done = "minus34.v1.migrated";
    if (localStorage.getItem(done) === null) {
      const prefixes = [
        ["sever.desktop.language", "minus34.v1.language"],
        ["sever.graphics.mode", "minus34.v1.graphics.mode"],
        ["sever2500.audio.", "minus34.v1.audio."],
        ["sever2500.camera.", "minus34.v1.camera."],
        ["sever600.camera.", "minus34.v1.camera."],
        ["sever2500.mirrors.", "minus34.v1.mirrors."],
        ["sever2500.time.", "minus34.v1.records.time."],
        ["sever.rally.distance.", "minus34.v1.records.distance."],
        ["sever.desktop.", "minus34.v1.desktop."],
        ["sever.mobile.", "minus34.v1.mobile."],
        ["mvh.", "minus34.v1.mvh."]
      ];
      const names = new Set(Object.keys(localStorage));
      for (const [from, to] of prefixes) for (const key of names) {
        if (!key.startsWith(from)) continue;
        names.delete(key);
        const target = to + key.slice(from.length);
        if (localStorage.getItem(target) === null) localStorage.setItem(target, localStorage.getItem(key));
      }
      localStorage.setItem(done, "1");
    }
  } catch { }
  mountDrive();
})();
