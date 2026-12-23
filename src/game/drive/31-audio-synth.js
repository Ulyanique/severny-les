// @module: синтез звука: кэши PCM + driveSoundState; DSP-слои — ES-модуль src/modules/audio-dsp.mjs (golden: scripts/golden-audio.mjs, первую строку build.mjs срезает)
    const { decodePCM16LE, decodeFloat32LE, createWaveLayer, createWiperLayer, createImpactLayer, makeStraightSix, registerImpact, activeImpacts } = audio_dsp_module;
    // Токен — base64 (single-file) или URL файла в assets/ (веб-сборка). Точки в base64 не бывает.
    const pcmSources = { entry: "__PCM_CABIN_ENTRY__", impact: "__PCM_IMPACT__", wiper: "__PCM_WIPER__", wave: "__PCM_WAVE__" };
    const pcmCache = /* @__PURE__ */ new Map();
    async function readPCM(source) {
      if (!source.endsWith(".bin")) return Uint8Array.from(atob(source), (c) => c.charCodeAt(0));
      const response = await fetch(source);
      if (!response.ok) throw Error("PCM " + response.status);
      return new Uint8Array(await response.arrayBuffer());
    }
    function loadPCM(name, decode) {
      let pcm = pcmCache.get(name);
      if (!pcm) {
        pcm = readPCM(pcmSources[name]).then(decode);
        pcmCache.set(name, pcm);
        // Неудачу не кешируем: следующий запрос попробует снова.
        pcm.catch(() => pcmCache.delete(name));
      }
      return pcm;
    }
    const getEntryPCM = () => loadPCM("entry", (bytes) => bytes);
    const getImpactPCM = () => loadPCM("impact", decodePCM16LE);
    const getWiperPCM = () => loadPCM("wiper", decodeFloat32LE);
    const getWavePCM = () => loadPCM("wave", decodePCM16LE);
    // Веб-сборка: докачать звук, пока игрок на титуле. По одному, в порядке надобности.
    async function prefetchPCM() {
      if (!pcmSources.entry.endsWith(".bin")) return;
      try {
        for (const get2 of [getEntryPCM, getImpactPCM, getWiperPCM, getWavePCM]) await get2();
      } catch {
      }
    }
    function driveSoundState(c, road, reset = false, blockSeconds = 0) {
      const v = Math.abs(c.speed), spd = Math.min(1, v / 6), t = c.wheels;
      let dirt = 0, scrub = 0;
      for (let i = 0; i < 4; i++) {
        const w2 = t[i];
        dirt += w2.deep;
        scrub += Math.min(1, Math.abs(w2.slip) * 0.78 + Math.abs(w2.lat) * 1.32);
      }
      const wave = lanternBend(c.distance);
      const g = glassSolver;
      const age = g ? c.t - blockSeconds - g.start : Infinity;
      const wiper = g && c.t > 0 && age < 1.64 ? { start: g.start, age, index: g.strokeIndex, gap: g.start - g.previous } : null;
      return {
        impacts: activeImpacts(c, blockSeconds),
        wiper,
        wave,
        waveClock: wave ? c.t + rallySeed % 10007 * 0.137 : 0,
        rpm: c.rpm,
        gear: c.gear,
        gas: c.crashing ? 0 : c.gas,
        brake: c.brake,
        cut: c.shift < 0 ? 0 : Math.exp(-(((c.shift - 0.46) / 0.196) ** 2)),
        speed: v,
        rough: Math.min(1, Math.abs(c.rough) * 110) * spd,
        slip: Math.min(1, scrub * 0.29) * spd,
        snow: 0.25 * dirt * spd,
        l: Math.min(1, c.sprayL),
        r: Math.min(1, c.sprayR),
        impact: Math.min(1, c.impact),
        road,
        reset
      };
    }
