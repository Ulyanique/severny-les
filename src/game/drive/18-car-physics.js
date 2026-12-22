// @module: физика машины: shim модуля src/modules/car-physics.mjs; здесь только регистрация деревьев для коллизий (первую строку build.mjs срезает)
    const trunkBins = /* @__PURE__ */ new Map();
    function registerTree(x, s, radius, batch) {
      const tree = { x, s, radius };
      if (batch) batch.push(tree);
      else indexTrunk(tree);
    }
    function indexTrunk(tree) {
      const { s, radius } = tree;
      const reach = 2.6 + radius;
      for (let b = Math.floor((s - reach) / 8); b <= Math.floor((s + reach) / 8); b++) {
        if (!trunkBins.has(b)) trunkBins.set(b, []);
        trunkBins.get(b).push(tree);
      }
    }
    function replaceTreeBatches(batches) {
      trunkBins.clear();
      for (const trees of batches) for (const tree of trees) indexTrunk(tree);
    }
    // Физика машины — ES-модуль src/modules/car-physics.mjs (golden-replay: scripts/golden-physics.mjs).
    const { newCar, stepCar, roadAttitude, rallyProtection, shiftTo, advanceBody, cornerExit, slidePickup, driftControl, settleImpact, returnToRoad, snowPulse, emitSnow, upperGrip, rimFromGrip, gripPose, headDynamics, driveClamp, respond, smoothEdge, driveMass, frontDist, rearDist, driveWB, gearRatios, upshiftRpm, topSpeedKmh } = car_physics_module.createCarPhysics({
      math: { sin, cos, abs, sqrt, exp, PI, min, max },
      sat, mix, bell,
      roadAt, roadX, roadSlope, trackDistance, roadStation,
      trunkBins,
      registerImpact: (...args) => registerImpact(...args),
      poleImpacts: () => (typeof poleImpacts !== "undefined" ? poleImpacts : undefined),
      roadSurface: () => (typeof roadSurface === "function" ? roadSurface : null)
    });
