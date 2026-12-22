// @module: стекло: снег/слякоть и решатель щёток (первую строку build.mjs срезает; исходник — legacy v93)
    // Стекло: снег/слякоть и решатель щёток — ES-модуль src/modules/glass-wipers.mjs (golden: scripts/golden-glass.mjs).
    const glassWipers = glass_wipers_module.createGlassWipers({ smoothEdge, sat, mix });
    const { slushLimit, waterLineLimit, strokeTime, paneTilt, paneZ, bladeRest, bladeCant, bladeAlong, blades, sweepAngle, glassDropLimit, glassTrailLimit, liveGlass } = glassWipers;
    let glassSolver = null;
    function resetGlass() {
      glassSolver?.reset();
    }
    function wipeNow(t) {
      return glassSolver?.wipe(t) ?? false;
    }
    function advanceGlass(st, dt) {
      if (dt > 0) glassSolver?.advance(st, dt);
    }
    function bladePhase(t) {
      return glassWipers.bladePhase(t, glassSolver?.start ?? -Infinity);
    }
