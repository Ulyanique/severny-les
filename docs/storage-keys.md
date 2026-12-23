# Ключи localStorage: инвентарь (P0-аудит из ANALYSIS §2.4)

Снято grep'ом по `src/` 2026-12-22. Игра пишет настройки и рекорды в localStorage
под тремя поколениями префиксов (легаси-имена в таблице). Как они сведены
в один неймспейс — в разделе «Статус миграции» ниже.

| Ключ / префикс | Где | Что хранит |
|---|---|---|
| `sever.graphics.mode` | `29-lens-renderer.js` (`graphicsKey`) | выбранный режим рендера (`displayMode`) |
| `sever.desktop.` / `sever.mobile.` + имя (`prefs`) | `29-lens-renderer.js` (`readPref`/`writePref`) | generic-настройки UI; суффикс — имя поля, вызывающие места в чанках настроек |
| `sever.desktop.language` | `locale/07-logic.js` | ручной выбор языка; автоматический язык не сохраняется |
| `sever2500.audio.` + суффикс | `32-cabin-audio.js` | уровни/пресеты сведения звука салона |
| `mvh.` + суффикс | `32-cabin-audio.js` | второй стор микса в том же файле (префикс без `sever`) |
| `sever2500.camera.` + `field.id`, `sever2500.camera.speedEnabled` | `26-bonnet-optics.js`/`30-camera.js` (`speedStore`) | скоростная линза: поля `speedStart/speedEnd/speedFocal` и флаг включённости |
| `sever2500.mirrors.` + поле / `sever600.camera.` + поле | `21-cabin-finish.js` и настройки камеры | зеркала пишутся в неймспейс 2500, обычная камера — в легаси 600 |
| `sever.desktop.touch-layout.1` / `sever.mobile.touch-layout.1` | `06-driver-menu.js` (`storageKey = prefs + "touch-layout.1"`) | раскладка сенсорного управления |
| `sever.rally.distance.` + суффикс | `06-driver-menu.js` (`recordKey`, endless) | лучшая дистанция бесконечного ралли по водителю |
| `sever2500.time.` + суффикс (`"sever" + routeLength + ".time."`) | `06-driver-menu.js` (`recordKey`, спринт) | лучшие времена спринта по водителю |
| динамические ключи `driverBook` | `src/game/data/driver-book.js` | generic-стор (localStorage + memory fallback); конкретные ключи передают вызывающие |

`severny-les-mix/1` — не ключ, а поле `format` в файле экспорта микса.

Не localStorage, но рядом: ключи онлайн-лидерборда в `online-board.js`
(`mode + ":" + name`, записи вида `mode:name` в `driverBook.name`) — серверные,
формат задаёт API воркера, не браузер.

## Статус миграции: сделана (шаг storage)

Все ключи перенесены на единый неймспейс `minus34.v1.*` (таблица выше —
легаси-имена, по ним работает boot-миграция): новые префиксы стоят в коде,
`99-boot.js` перед `mountDrive()` один раз (маркер `minus34.v1.migrated`)
копирует отсутствующие новые ключи со старых — повторная копия отменяла бы сброс
настроек, например сенсорной раскладки (порядок: `sever2500.camera.*` раньше `sever600.camera.*`
в общий `minus34.v1.camera.*`);
locale читает `minus34.v1.language`
с fallback на `sever.desktop.language`, пресет Pioneer — с fallback
на `mvh.sound.driver.v1`. Старые ключи не удаляются (резерв на один релиз).
Проверка — `scripts/smoke-storage.mjs` (засевает легаси-ключи, ждёт копии
и применения языка).

## Выводы для миграции (сделано, кроме удаления старых ключей)

1. Три поколения неймспейсов (`sever.*`, `sever2500.*`, `sever600.*`, плюс сирота
   `mvh.*`) — свести в один `minus34.v1.*` с одноразовой
   миграцией при старте: прочитать старые ключи, записать новые, старые удалить.
2. Суффиксы generic-стора `prefs` задаются именами полей в UI — их стоит выписать
   отдельным проходом, прежде чем трогать `readPref`/`writePref`.
3. Пара `sever2500.mirrors.` / `sever600.camera.` — явный след смены длины трейса
   (600 → 2500): при миграции это одна пара «камера+зеркала», а не два пространства.
