// @module: расстановка фонарей, проводов и указателей (первую строку build.mjs срезает; исходник — legacy v93)
    // Расстановка ламп/проводов бесконечной трассы — ES-модуль src/modules/lamp-placement.mjs (golden: scripts/golden-lamp.mjs).
    const { fixtureNoise, lampSlot, lampFixture, lampSite, wireSite } = lamp_placement_module.createLampPlacement({
      rallySeed, lastLantern, smoothEdge, roadStation, trackDistance
    });
    function layOutMarkers(centre = 0) {
      const poles = [];
      let bends;
      if (endless) {
        const lo = centre - 188, hi = centre + 228;
        bends = rally.bendsBetween(lo, hi).filter((b) => b.a >= lo && b.a <= hi);
        const lamp = lampSlot(centre), wire = Math.round((centre + 14) / 36);
        for (let i = lamp - 7; i <= lamp + 7; i++) {
          const p = lampFixture(i);
          if (p.active !== false) poles.push(trackDistance(p.s));
        }
        for (let i = wire - 7; i <= wire + 7; i++) {
          const s = wireSite(i);
          if (s !== null) poles.push(trackDistance(s));
        }
      } else {
        bends = verges;
        for (const [s] of roadLamps) poles.push(trackDistance(s));
        for (let s = -86; s < worldEnd - 12; s += 36) poles.push(trackDistance(s));
      }
      poles.sort((a, b) => a - b);
      const sites = [];
      function pair(target) {
        let lo = target, hi = target;
        for (let i = poles.length - 1; i >= 0; i--) if (Math.abs(poles[i] - lo) < 1.5) lo = poles[i] - 1.5;
        for (const m2 of poles) if (Math.abs(m2 - hi) < 1.5) hi = m2 + 1.5;
        const m = target - lo < hi - target ? lo : hi;
        const s = roadStation(m), approach = roadStation(m - 25);
        for (const side of [-1, 1]) {
          const offset = side * (roadSurface(s, side).edge + 0.525), x = roadX(s) + offset;
          const y = roadSurface(s, offset).worldHeight;
          const yaw = Math.atan2(roadX(approach) - x, s - approach);
          sites.push({ m, s, side, x, y, z: -s, yaw });
        }
      }
      for (const bend of bends) {
        if (!bend.tight) continue;
        for (const ahead of [40, 20, 9, 3]) pair(bend.start - ahead);
      }
      if (endless) sites.sort((a, b) => a.s - b.s || a.side - b.side);
      return sites;
    }
    // Моушн маркеров-делиниаторов — ES-модуль src/modules/marker-motion.mjs (golden: scripts/golden-marker.mjs).
    const makeMarkerMotion = marker_motion_module.createMarkerMotion({
      Vector3: T.Vector3,
      Quaternion: T.Quaternion,
      snowHeight: (x, s) => roadSurface(s, x - roadX(s)).worldHeight,
      registerImpact: (...args) => registerImpact(...args)
    });
    function installDelineators(markers) {
      const xyz = [], index = [], ring = 16;
      for (const [j, [height, inset]] of [[-0.14, 2e-3], [-0.13, 0], [0.836, 0], [0.96, 0], [0.969, 2e-3], [0.973, 6e-3]].entries()) {
        for (let i = 0; i < ring; i++) {
          const corner = i >> 2, theta = corner * PI * 0.5 + i % 4 * PI / 6;
          const x = (corner === 0 || corner === 3 ? 1 : -1) * 0.0515 + (0.011 - inset) * cos(theta);
          const z = (corner < 2 ? 1 : -1) * 0.015 + (0.011 - inset) * sin(theta);
          const n = j * ring + i, q = j * ring + (i + 1) % ring;
          xyz.push(x, height, z);
          if (j) index.push(n - ring, n, q - ring, q - ring, n, q);
        }
      }
      for (let i = 1; i < ring - 1; i++) {
        const off = xyz.length / 3 - ring;
        index.push(0, i, i + 1, off, off + i + 1, off + i);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const capacity = endless ? 256 : markers.length;
      const detail2 = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
      if (endless) detail2.setUsage(T.DynamicDrawUsage);
      geo.setAttribute("detail", detail2);
      const mat = new T.ShaderMaterial({ uniforms: lightUniforms, vertexShader: LANTERN_VERTEX + `__GLSL_19_LAMP_FIXTURES_VERT_1__${lanternPoint("P")},1.);
 }`, fragmentShader: WORLD_LIGHT + `__GLSL_19_LAMP_FIXTURES_FRAG__` });
      const mesh = new T.InstancedMesh(geo, mat, capacity);
      mesh.name = "Breakaway verge markers";
      mesh.userData.delineators = true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      const centre = V(), scale = V(1, 1, 1), matrix = new T.Matrix4();
      let first = Infinity, last = -Infinity;
      function write(i, x, y, z, q) {
        mesh.setMatrixAt(i, matrix.compose(centre.set(x, y, z), q, scale));
        first = min(first, z, markers[i].z);
        last = max(last, z, markers[i].z);
      }
      const motion = makeMarkerMotion(markers, write, capacity);
      function publish() {
        mesh.count = markers.length;
        markers.forEach((p, i) => detail2.setXY(i, p.side, 0.5 + 0.5 * sin(p.m * 9.163 + p.side * 2.7)));
        detail2.needsUpdate = true;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.count) {
          mesh.computeBoundingSphere();
          mesh.boundingSphere.radius += 8;
        }
      }
      let section = null;
      function ensure(s) {
        if (!endless) return;
        const key = Math.floor(s / 32);
        if (section === key) return;
        const next = layOutMarkers(32 * key + 16);
        if (next.length > capacity) throw Error("Too many delineators in one rally section");
        section = key;
        const id = (p) => Math.round(p.m * 1e3) * 2 + (p.side > 0 ? 1 : 0);
        if (markers.length === next.length && next.every((p, i) => id(p) === id(markers[i]))) return;
        const slots = new Map(markers.map((p, i) => [id(p), i]));
        const previous = next.map((p) => slots.get(id(p)) ?? -1);
        const dst = mesh.instanceMatrix.array, src = dst.slice(0, 16 * markers.length);
        markers.splice(0, markers.length, ...next);
        previous.forEach((old, i) => {
          if (old >= 0) dst.set(src.subarray(16 * old, 16 * old + 16), 16 * i);
        });
        motion.remap(previous);
        publish();
      }
      publish();
      world.add(mesh);
      return {
        mesh,
        markers,
        motion,
        ensure,
        step: motion.step,
        reset: motion.reset,
        checkpoint() {
          const restoreMotion = motion.checkpoint();
          const saved = endless ? { section, sites: markers.slice() } : null;
          const matrices = structuredClone(mesh.instanceMatrix.array);
          return () => {
            if (saved) {
              section = saved.section;
              markers.splice(0, markers.length, ...saved.sites);
            }
            restoreMotion();
            mesh.instanceMatrix.array.set(matrices);
            if (saved) publish();
            mesh.instanceMatrix.clearUpdateRanges();
            mesh.instanceMatrix.needsUpdate = true;
            first = -Infinity;
            last = Infinity;
          };
        },
        refreshShadows(slots) {
          if (first > last) return;
          mesh.instanceMatrix.needsUpdate = true;
          for (const slot of slots) if (slot.key !== null && slot.key >= first - 25 && slot.key <= last + 25) slot.key = null;
          first = Infinity;
          last = -Infinity;
        }
      };
    }
    const lampOffset = 6.75, bulbOffset = 3.06;
    const poleFixtures = [], poleSpans = [];
    let poleRevision = 0;
    function registerPole(kind, root, value = null, bulb = null) {
      const fixture = { id: null, kind, root, x: 0, y: 0, s: 0, height: 0, value, bulb, active: false };
      poleFixtures.push(fixture);
      return fixture;
    }
    function placePole(f, index, x, y, s, height, active = true) {
      poleRevision++;
      f.id = (f.kind === "lamp" ? "l:" : "u:") + index;
      f.x = x;
      f.y = y;
      f.s = s;
      f.height = height;
      f.active = active;
      f.root.position.set(x, y, -s);
      f.root.quaternion.identity();
      f.root.visible = active;
      if (f.value) {
        f.value.disabled = !active;
        f.bulb.visible = active;
      }
    }
    function poleWireTip(p, drop, tip) {
      if (p.root) return tip.set(0, p.height - drop, 0).applyQuaternion(p.root.quaternion).add(p.root.position);
      return tip.set(p.x, p.y + p.height - drop, -p.s);
    }
    const wireTipA = V(), wireTipB = V();
    function syncPoleWires() {
      for (const span of poleSpans) {
        const { a, b, lines } = span;
        const live = a.active && !!b?.active;
        for (let j = 0; j < 2; j++) {
          const line = lines[j];
          line.visible = live;
          line.matrixWorldNeedsUpdate = true;
          if (!live) {
            line.matrix.identity();
            continue;
          }
          const drop = 0.4 * j, A = poleWireTip(a, drop, wireTipA), B = poleWireTip(b, drop, wireTipB);
          const shifted = A.x !== a.x || A.z !== -a.s || A.y !== a.y + (a.height - drop) || B.x !== b.x || B.z !== -b.s || B.y !== b.y + (b.height - drop);
          if (!endless && !shifted) {
            line.matrix.identity();
            continue;
          }
          let sag = 1;
          if (shifted) {
            const slack = Math.hypot(a.x - b.x, a.y - b.y, a.s - b.s) - A.distanceTo(B);
            const clearance = (A.y - a.y + B.y - b.y) / (a.height + b.height - 2 * drop);
            sag = max(0.22, min(2.6, 1 + 0.45 * slack)) * max(0.04, min(1, clearance));
          }
          const x = endless ? 0 : a.x, y = endless ? 0 : a.y + a.height - drop, z = endless ? 0 : -a.s;
          const dz = endless ? 36 : b.s - a.s;
          const tx = (A.x - B.x - (endless ? 0 : x - b.x)) / dz;
          const ty = (A.y - B.y - (endless ? 0 : sag * (y - (b.y + b.height - drop)))) / dz;
          const tz = (A.z - B.z) / dz;
          line.matrix.set(
            1,
            0,
            tx,
            A.x - x - tx * z,
            0,
            sag,
            ty,
            A.y - sag * y - ty * z,
            0,
            0,
            tz,
            A.z - tz * z,
            0,
            0,
            0,
            1
          );
        }
      }
    }
    function makeRallyFixtures() {
      const mast = new T.CylinderGeometry(0.07, 0.15, 7, 12), housing = new T.BoxGeometry(0.8, 0.14, 0.32);
      const lens = new T.SphereGeometry(0.21, 12, 8), baseBoom = lampOffset - bulbOffset;
      const lamps = Array.from({ length: 13 }, () => {
        const root = group(world), pole = piece(root, mast, poleMat);
        const arm = line3(root, [[0, -0.68, 0], [-baseBoom * 0.24, -0.22, 0], [-baseBoom * 0.67, 0.024, 0], [-baseBoom - 0.15, 0.06, 0]], 0.04, poleMat);
        const box = piece(root, housing, poleMat), bulb = piece(root, lens, white);
        bulb.scale.set(1.65, 0.53, 0.74);
        const value = new T.Vector4();
        allLamps.push(value);
        return { root, pole, arm, box, bulb, value, fixture: registerPole("lamp", root, value, bulb) };
      });
      const height = 7.6, wood = new T.CylinderGeometry(0.08, 0.14, height, 9);
      const cable = new T.TubeGeometry(new T.CatmullRomCurve3([V(), V(0, -1, -18), V(0, 0, -36)]), 10, 0.013, 3, false);
      const utilities = Array.from({ length: 11 }, () => {
        const root = group(world);
        piece(root, wood, poleMat, 0, height * 0.5, 0);
        const wires = [piece(world, cable, poleMat), piece(world, cable, poleMat)];
        for (const line of wires) line.matrixAutoUpdate = false;
        const span = { a: registerPole("wire", root), b: null, lines: wires };
        poleSpans.push(span);
        return { span };
      });
      function moveLamp(slot, i) {
        const { s, w: w2, index, active = true } = lampFixture(i), k = i % 2 === 0 ? -1 : 1;
        if (!active) {
          placePole(slot.fixture, i, 0, 0, s, 0, false);
          slot.value.set(0, 0, -s, -1);
          slot.index = i;
          return;
        }
        const off = lampOffset + outerWidening(s, k), boom = off - bulbOffset, h2 = 6.9 + fixtureNoise(index, 41) * 0.65;
        const { root, pole, arm, box, bulb, value } = slot;
        placePole(slot.fixture, i, roadX(s) + k * off, roadLevel(s, k * off), s, h2);
        pole.position.y = h2 * 0.5;
        pole.scale.y = h2 / 7;
        arm.position.y = h2;
        arm.scale.x = k * boom / baseBoom;
        box.position.set(-k * boom, h2, 0);
        bulb.position.set(-k * boom, h2 - 0.065, 0);
        bulb.material = lampEmitter(w2);
        value.set(root.position.x - k * boom, root.position.y + h2 - 0.12, -s, w2);
        slot.index = i;
      }
      function anchor(i) {
        const station = wireSite(i), s = station ?? -14 + 36 * i;
        const off = 6.89 + outerWidening(s, 1);
        return { s, x: roadX(s) + off, y: roadLevel(s, off), height, active: station !== null };
      }
      function moveUtility(slot, i) {
        const p = anchor(i);
        placePole(slot.span.a, i, p.x, p.y, p.s, height, p.active);
        slot.index = i;
      }
      function fill2(pool, mid, move) {
        const radius = pool.length >> 1;
        for (let i = mid - radius; i <= mid + radius; i++) {
          const slot = pool[(i % pool.length + pool.length) % pool.length];
          if (slot.index !== i) move(slot, i);
        }
      }
      let lampAt, wireAt;
      return (s) => {
        const i = lampSlot(s), j = Math.round((s + 14) / 36);
        if (i !== lampAt) {
          fill2(lamps, i, moveLamp);
          lampAt = i;
        }
        if (j !== wireAt) {
          fill2(utilities, j, moveUtility);
          wireAt = j;
          for (let k = 0; k < utilities.length; k++) {
            const slot = utilities[k], next = utilities[(k + 1) % utilities.length];
            slot.span.b = next.index === slot.index + 1 ? next.span.a : anchor(slot.index + 1);
          }
          syncPoleWires();
        }
      };
    }
    const moveFixtures = endless ? makeRallyFixtures() : null;
    function ensureFixtures(s) {
      if (moveFixtures) moveFixtures(s);
    }
    function sprintFixtures() {
      for (const [index, [s, k, w2]] of roadLamps.entries()) {
        const offset = lampOffset + outerWidening(s, k), boom = offset - bulbOffset;
        const p = group(world, roadX(s) + k * offset, roadLevel(s, k * offset), -s), h2 = 6.9 + rnd() * 0.65;
        piece(p, new T.CylinderGeometry(0.07, 0.15, h2, 12), poleMat, 0, h2 * 0.5, 0);
        line3(p, [[0, h2 - 0.68, 0], [-k * boom * 0.24, h2 - 0.22, 0], [-k * boom * 0.67, h2 + 0.024, 0], [-k * (boom + 0.15), h2 + 0.06, 0]], 0.04, poleMat);
        piece(p, new T.BoxGeometry(0.8, 0.14, 0.32), poleMat, -k * boom, h2, 0);
        const bulb = piece(p, new T.SphereGeometry(0.21, 12, 8), w2 ? amber : white, -k * boom, h2 - 0.065, 0);
        bulb.scale.set(1.65, 0.53, 0.74);
        const value = new T.Vector4(p.position.x - k * boom, p.position.y + h2 - 0.12, -s, w2);
        allLamps.push(value);
        placePole(registerPole("lamp", p, value, bulb), index, p.position.x, p.position.y, s, h2);
      }
      let previous = null;
      for (let s = -86; s < worldEnd - 12; s += 36) {
        const active = !(s > roadStation(103) && s < roadStation(203) || s > roadStation(1043) && s < roadStation(1148) || s > roadStation(1793) && s < roadStation(1898));
        const off = 6.89 + outerWidening(s, 1), x = roadX(s) + off, h2 = 7.6;
        const foot = roadLevel(s, off), top = foot + h2;
        const p = registerPole("wire", group(world));
        placePole(p, (s + 14) / 36, x, foot, s, h2, active);
        if (!active) {
          previous = null;
          continue;
        }
        piece(p.root, new T.CylinderGeometry(0.08, 0.14, h2, 9), poleMat, 0, h2 / 2, 0);
        if (previous) {
          const lines = [];
          for (let j = 0; j < 2; j++) {
            const a = previous.y + previous.height - 0.4 * j, b = top - 0.4 * j;
            const line = line3(world, [[previous.x, a, -previous.s], [(x + previous.x) / 2, (a + b) * 0.5 - 1, -(s + previous.s) / 2], [x, b, -s]], 0.013, poleMat, 10, 3);
            line.matrixAutoUpdate = false;
            lines.push(line);
          }
          poleSpans.push({ a: previous, b: p, lines });
        }
        previous = p;
      }
      syncPoleWires();
    }
    if (endless) ensureFixtures(0);
    else sprintFixtures();
