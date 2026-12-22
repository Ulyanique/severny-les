// @module: бутстрап: mountDrive() и закрытие IIFE (первую строку build.mjs срезает; исходник — legacy v93)
  // Миграция storage на единый неймспейс minus34.v1.* (см. docs/storage-keys.md).
  // Копирует отсутствующие новые ключи; старые остаются резервом. Порядок префиксов
  // важен: sever2500.camera.* пишется раньше sever600.camera.* в общий minus34.v1.camera.*.
  try {
    const exact = { "sever.desktop.language": "minus34.v1.language", "sever.graphics.mode": "minus34.v1.graphics.mode" };
    const prefixes = [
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
    const names = [];
    for (let i = 0; i < localStorage.length; i++) names.push(localStorage.key(i));
    for (const key of names) {
      let to = exact[key];
      if (!to) {
        const found = prefixes.find(([from]) => key.startsWith(from));
        if (found) to = found[1] + key.slice(found[0].length);
      }
      if (to && localStorage.getItem(to) === null) localStorage.setItem(to, localStorage.getItem(key));
    }
  } catch { }
  mountDrive();
})();
