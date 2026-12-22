// @module: синтез звука: кэши PCM + driveSoundState; DSP-слои — ES-модуль src/modules/audio-dsp.mjs (golden: scripts/golden-audio.mjs, первую строку build.mjs срезает)
    const { decodePCM16LE, decodeFloat32LE, createWaveLayer, createWiperLayer, createImpactLayer, makeStraightSix, registerImpact, activeImpacts } = audio_dsp_module;
    let waveCache;
    function getWavePCM() {
      if (!waveCache) waveCache = decodePCM16LE("__PCM_WAVE__");
      return waveCache;
    }
    let wiperBank;
    function getWiperPCM() {
      if (!wiperBank) wiperBank = decodeFloat32LE("__PCM_WIPER__");
      return wiperBank;
    }
    let impactPCM;
    function getImpactPCM() {
      if (!impactPCM) impactPCM = decodePCM16LE("__PCM_IMPACT__");
      return impactPCM;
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
