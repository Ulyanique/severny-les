// @module: режим игры и генерация трассы по сиду ралли (первую строку build.mjs срезает; исходник — legacy v93)
    const raceHash = launch?.fragment ?? location.hash;
    const endless = raceHash !== "#sprint";
    const lastLantern = endless;
    const seedParam = /^#rally=([0-9a-f]{8})$/i.exec(raceHash);
    const rallySeed = seedParam ? parseInt(seedParam[1], 16) : crypto.getRandomValues(new Uint32Array(1))[0];
    const rallyCode = rallySeed.toString(16).padStart(8, "0").toUpperCase();
    if (endless && !seedParam) try {
      history.replaceState(null, "", "#rally=" + rallyCode);
    } catch {
    }
    // Генератор трассы — ES-модуль src/modules/rally-seed.mjs (golden: scripts/golden-rally.mjs).
    const rally = endless ? rally_seed_module.createRally(rallySeed, {
      math: { sin: Math.sin, cos: Math.cos, abs: Math.abs, sqrt: Math.sqrt, PI: Math.PI, min: Math.min, max: Math.max },
      contour: route_geometry_module.contour,
      lastLantern
    }) : null;
