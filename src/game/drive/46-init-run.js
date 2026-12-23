// @module: инит: запуск, первый кадр, закрытие mountDrive (первую строку build.mjs срезает; исходник — legacy v93)
      let shotCar = null, shotClock = 0, lastShot = null, shotLens = null, shotReady = false, renderTimer = 0, waterClock = 0;
      let frameLimit = 0, frameDeadline = null, exportingMovie = false;
      let qualityTip = null;
      let languagePicker, driverDesk, desktopPad, touchLayout;
      let hudHint = null, musicHint = null, revArc = null, revStep = -1;
      const radioHelp = {
        ru: ["\u041C\u0430\u0433\u043D\u0438\u0442\u043E\u043B\u0430", "\u041F\u0443\u0441\u043A / \u043F\u0430\u0443\u0437\u0430", "\u0422\u0440\u0435\u043A\u0438", "\u0414\u0435\u0440\u0436\u0430\u0442\u044C \u0434\u043B\u044F \u043F\u0440\u0438\u0431\u043B\u0438\u0436\u0435\u043D\u0438\u044F", "\u0412\u0435\u0441\u044C \u0437\u0432\u0443\u043A", "\u041F\u0430\u0443\u0437\u0430 \u2192 Pioneer \u2192 \u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443"],
        en: ["Stereo", "Play / pause", "Tracks", "Hold to zoom", "Mute all", "Pause \u2192 Pioneer \u2192 Add music"],
        de: ["Radio", "Start / Pause", "Titel", "Zum Zoomen halten", "Ton an / aus", "Pause \u2192 Pioneer \u2192 Musik hinzuf\xFCgen"],
        fr: ["Autoradio", "Lecture / pause", "Pistes", "Maintenir pour zoomer", "Son g\xE9n\xE9ral", "Pause \u2192 Pioneer \u2192 Ajouter de la musique"],
        es: ["Radio", "Reproducir / pausar", "Pistas", "Mant\xE9n para acercar", "Silenciar todo", "Pausa \u2192 Pioneer \u2192 A\xF1adir m\xFAsica"],
        pt: ["R\xE1dio", "Tocar / pausar", "Faixas", "Segure para ampliar", "Silenciar tudo", "Pausa \u2192 Pioneer \u2192 Adicionar m\xFAsica"],
        ar: ["\u0627\u0644\u0645\u0633\u062C\u0644", "\u062A\u0634\u063A\u064A\u0644 / \u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A", "\u0627\u0644\u0645\u0642\u0627\u0637\u0639", "\u0627\u0636\u063A\u0637 \u0645\u0637\u0648\u0644\u064B\u0627 \u0644\u0644\u062A\u0642\u0631\u064A\u0628", "\u0643\u062A\u0645 \u0627\u0644\u0643\u0644", "\u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A \u2190 Pioneer \u2190 \u0625\u0636\u0627\u0641\u0629 \u0645\u0648\u0633\u064A\u0642\u0649"],
        ja: ["\u30AA\u30FC\u30C7\u30A3\u30AA", "\u518D\u751F / \u4E00\u6642\u505C\u6B62", "\u66F2\u306E\u5207\u66FF", "\u9577\u62BC\u3057\u3067\u62E1\u5927", "\u5168\u97F3\u58F0\u306E\u5207\u66FF", "\u30DD\u30FC\u30BA \u2192 Pioneer \u2192 \u97F3\u697D\u3092\u8FFD\u52A0"],
        zh: ["\u8F66\u8F7D\u97F3\u54CD", "\u64AD\u653E / \u6682\u505C", "\u5207\u6B4C", "\u6309\u4F4F\u653E\u5927", "\u5168\u90E8\u9759\u97F3", "\u6682\u505C \u2192 Pioneer \u2192 \u6DFB\u52A0\u97F3\u4E50"]
      };
      let radioTip = null, tipTimer = null;
      lifetime.signal.addEventListener("abort", hidePioneerHint, { once: true });
      let introVariant = -1;
      const rallyInvites = [
        "\u0414\u043B\u044F \u043F\u043E\u043B\u043D\u043E\u0433\u043E \u043F\u043E\u0433\u0440\u0443\u0436\u0435\u043D\u0438\u044F \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u043C\u0443\u0437\u044B\u043A\u0443,|\u043F\u043E\u0434 \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u0445\u043E\u0447\u0435\u0442\u0441\u044F \u0435\u0445\u0430\u0442\u044C \u0432\u0441\u044E \u043D\u043E\u0447\u044C.",
        "\u0415\u0441\u043B\u0438 \u0432\u0434\u0440\u0443\u0433 \u0437\u0430\u0445\u043E\u0447\u0435\u0442\u0441\u044F \u0441\u0434\u0435\u043B\u0430\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443 \u043F\u043E\u0433\u0440\u043E\u043C\u0447\u0435,|\u0441\u043D\u0438\u043C\u0438\u0442\u0435 \u044D\u0442\u043E\u0442 \u043C\u043E\u043C\u0435\u043D\u0442. \u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043C\u0435\u043D\u044F \u0432 \u0441\u0442\u043E\u0440\u0438\u0441 \u2014 \u044F \u0438\u043C \u043F\u043E\u0434\u0435\u043B\u044E\u0441\u044C.",
        "\u0425\u043E\u0447\u0443 \u0441\u043E\u0431\u0440\u0430\u0442\u044C \u044D\u0442\u0443 \u043D\u043E\u0447\u044C \u0438\u0437 \u0432\u0430\u0448\u0438\u0445 \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0445 \u0432\u0438\u0434\u0435\u043E.|\u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043C\u0435\u043D\u044F \u0432 \u0441\u0442\u043E\u0440\u0438\u0441 \u2014 \u044F \u043F\u043E\u0434\u0435\u043B\u044E\u0441\u044C \u0438\u043C\u0438 \u0443 \u0441\u0435\u0431\u044F."
      ];
      setupDesktop();
      lens();
      restart();
      try {
        primeDrive();
      } catch (error2) {
        console.warn("\u041F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u0430 \u043F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u043E\u0442\u0440\u0438\u0441\u043E\u0432\u043A\u0430", error2);
      }
      if (launch) {
        if (launch.record) movie.toggle();
        introGo();
        readyGas = false;
      }
      if (mode === "ready") titleFrame(performance.now());
      else draw(1);
      dirty = false;
      clockLast = performance.now();
      get("load").hidden = true;
      window.pioneer.bind(
        () => {
          dirty = true;
        },
        () => {
          if (mode === "run") pause();
        },
        () => mode,
        () => driverDesk?.open || desktopPad?.capturing || movie.blocked || !get("languageBackdrop").hidden || get("screenHelp").open || get("touchEditor")?.open || mode === "pause" && !get("keySheet").hidden,
        audioDrive.toggle,
        screenSize
      );
      if (!launch) driverDesk?.offer();
      if (!driverDesk?.open) offerQualityTip();
      window.isReady = true;
      // Сигнал веб-сборке: загрузка закончена, можно готовить игру к работе без интернета.
      void audioDrive.prefetch().then(() => window.dispatchEvent(new Event("minus34-loaded")));
      requestAnimationFrame(animate);
    }
  }
