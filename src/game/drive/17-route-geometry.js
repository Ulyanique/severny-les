// @module: геометрия трассы: shim модуля + allLamps (первую строку build.mjs срезает; исходник — legacy v93)
    let allLamps = [];
    const routeLength = 2500;
    // Геометрия трассы целиком — ES-модуль src/modules/route-geometry.mjs (golden: scripts/golden-route.mjs, scripts/golden-route2.mjs).
    const { roadSlope, roadX, contour, profileAt, roadElevation, roadTilt, bankReach, roadLevel, roadAt, trackDistance, routeBends, bendSpeeds, highPoints, bankedTurns, stationLimit, roadStation, verges, sprintRanges, finishStation, worldEnd, bendNotes, roadLamps, outerWidening, bendTreeSetback, gladeWidth, lanternDensity, waveWoodland, gladeBounds, openSnowStart, waveForestStart, waveForestFull } = route_geometry_module.createRouteGeometry({
      math: { sin, cos, tan: Math.tan, abs, sqrt, PI, min, max, mix },
      rally: () => rally,
      isEndless: () => endless,
      routeLength,
      smoothEdge: () => smoothEdge,
      lastLantern,
      lanternWaveStart
    });
