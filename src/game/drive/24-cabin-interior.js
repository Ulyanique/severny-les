// @module: интерьер салона целиком: buildInterior (первую строку build.mjs срезает; исходник — legacy v93)
    const cockpitMassCentre = V(0.326, 0.5, -0.31);
    function treePendulum(T2, anchor) {
      const L = 0.049, offset = 0.042, I = 755e-6;
      const gravity = V(0, -9.81, 0), down = V(0, -1, 0), up = V(0, 1, 0);
      const d = V(), r = V(), v = V(), spin = V(), n = V(), hdot = V(), angular = V();
      const mount = anchor.clone().sub(cockpitMassCentre);
      const arm = V(), oldArm = V(), slope = V(), oldSlope = V(), armAcc = V(), acc = V(), filtered = V();
      const effective = V(), link = V(), card = V(), lateral = V();
      const tilt2 = new T2.Quaternion(), heading = new T2.Quaternion(), inv = new T2.Quaternion();
      const bodyQ = new T2.Quaternion(), twist = new T2.Quaternion(), euler = new T2.Euler();
      let phi, omega, warm;
      function reset() {
        d.copy(down);
        r.copy(down).multiplyScalar(L + offset);
        v.set(0, 0, 0);
        spin.set(0, 0, 0);
        filtered.set(0, 0, 0);
        oldSlope.set(0, 0, 0);
        warm = 0;
        phi = -0.27;
        omega = 0;
        link.copy(down);
        bodyQ.setFromAxisAngle(up, phi);
      }
      function step(st, dt) {
        if (!(dt > 0)) return;
        const rate = st.yawRate, alpha = st.yawAcc;
        tilt2.setFromEuler(euler.set(st.roadPitch + st.bodyPitch, 0, st.roadRoll + st.bodyRoll, "YXZ"));
        heading.setFromAxisAngle(up, -st.body);
        inv.multiplyQuaternions(heading, tilt2).invert();
        arm.copy(mount).applyQuaternion(tilt2);
        if (warm === 0) oldArm.copy(arm);
        slope.subVectors(arm, oldArm).multiplyScalar(1 / dt);
        if (warm < 2) oldSlope.copy(slope);
        armAcc.subVectors(slope, oldSlope).multiplyScalar(1 / dt);
        oldArm.copy(arm);
        oldSlope.copy(slope);
        warm = Math.min(2, warm + 1);
        acc.set(
          st.ax - alpha * arm.z - rate * rate * arm.x - 2 * rate * slope.z,
          0,
          -st.az + alpha * arm.x - rate * rate * arm.z + 2 * rate * slope.x
        ).add(armAcc);
        acc.clampLength(0, 15).applyQuaternion(heading);
        filtered.lerp(acc, 1 - Math.exp(-dt / 0.023));
        const parts = Math.max(1, Math.ceil(dt * 240)), h2 = dt / parts;
        for (let j = 0; j < parts; j++) {
          n.copy(r).addScaledVector(d, -offset).normalize();
          const drag = 2.62 + 1.42 * v.length() + 32 * Math.max(0, 0.64 + n.y);
          effective.copy(gravity).sub(filtered).addScaledVector(v, -drag);
          hdot.copy(v).addScaledVector(spin, -offset);
          angular.copy(d).multiplyScalar(-spin.lengthSq()).addScaledVector(spin, -5.7);
          const proj = d.dot(n);
          const tension = Math.max(0, (n.dot(effective) - offset * n.dot(angular) + hdot.lengthSq() / L) / (1 + offset * offset / I * (1 - proj * proj)));
          angular.addScaledVector(n, tension * offset / I).addScaledVector(d, -tension * offset * proj / I);
          spin.addScaledVector(angular, h2);
          v.addScaledVector(effective, h2).addScaledVector(n, -tension * h2);
          d.addScaledVector(spin, h2).normalize();
          spin.addScaledVector(d, -spin.dot(d));
          r.addScaledVector(v, h2);
          n.copy(r).addScaledVector(d, -offset).normalize();
          r.copy(n).multiplyScalar(L).addScaledVector(d, offset);
          v.addScaledVector(n, offset * n.dot(spin) - v.dot(n));
          link.copy(n).applyQuaternion(inv);
          lateral.copy(v).applyQuaternion(inv);
          const yawImpulse = 18 * Math.tanh(alpha / 18);
          omega += (yawImpulse * 0.96 + 5.4 * lateral.x + 12.3 * link.x - 13.5 * (phi + 0.27) - 2.36 * omega) * h2;
          phi += omega * h2;
        }
        card.copy(d).applyQuaternion(inv);
        bodyQ.setFromUnitVectors(down, card).multiply(twist.setFromAxisAngle(up, phi));
      }
      function checkpoint() {
        const live = [d, r, v, spin, filtered, oldArm, oldSlope, link, bodyQ];
        const poses = live.map((p) => p.clone()), saved = { phi, omega, warm };
        return () => {
          ({ phi, omega, warm } = saved);
          live.forEach((p, i) => p.copy(poses[i]));
        };
      }
      reset();
      return { L, link, bodyQ, step, reset, checkpoint };
    }
    function hangFir(T2, mirror, finish) {
      const mount = group(mirror, 0, -0.046, 1e-3);
      const tree = group(mount);
      tree.name = "Cedar paper \u2022 die-cut pendant";
      const anchor = mount.getWorldPosition(V());
      const sim = treePendulum(T2, anchor);
      const upright = V(0, 1, 0), link = V();
      const cordMat = new T2.MeshStandardMaterial({ color: 10128236, roughness: 0.844 });
      const blackLoop = new T2.MeshStandardMaterial({ color: 2696737, roughness: 0.88 });
      const loop = piece(mount, new T2.TorusGeometry(41e-4, 91e-5, 7, 24), blackLoop, 0, 1e-3, 0);
      loop.rotation.y = 0.11;
      const cords = [-1, 1].map((s) => piece(mount, new T2.CylinderGeometry(56e-5, 55e-5, 1, 7), cordMat));
      const edge = [
        [0, 5],
        [2.5, 4.4],
        [4.2, 1.9],
        [5, -1.7],
        [9.3, -8.4],
        [12.4, -12.1],
        [12, -13.1],
        [6.35, -12.5],
        [10.6, -18.3],
        [18, -24.3],
        [17.7, -25.5],
        [10.7, -25.1],
        [15.2, -31.2],
        [23.6, -37.4],
        [23.2, -38.7],
        [15.4, -38.2],
        [19, -43.1],
        [28.6, -51.1],
        [28.2, -52.7],
        [19.9, -51.7],
        [23.7, -57.3],
        [32.1, -64.35],
        [31.8, -66.1],
        [18, -65.3],
        [5.3, -65.5],
        [5.5, -70.5],
        [10.8, -71.55],
        [11.3, -75.5],
        [10.3, -76.3]
      ];
      const pts = edge.concat(edge.slice(1).reverse().map(([x, y]) => [-x, y]));
      const shape = new T2.Shape();
      const at = ([x, y]) => new T2.Vector2(1e-3 * x, 1e-3 * y);
      for (let i = 0; i < pts.length; i++) {
        const p = at(pts[i]), b = p.clone().lerp(at(pts[(i + pts.length - 1) % pts.length]), 0.108), a = p.clone().lerp(at(pts[(i + 1) % pts.length]), 0.108);
        if (i === 0) shape.moveTo(b.x, b.y);
        else shape.lineTo(b.x, b.y);
        shape.quadraticCurveTo(p.x, p.y, a.x, a.y);
      }
      shape.closePath();
      const hole = new T2.Path();
      hole.absarc(0, 0, 204e-5, 0, 2 * PI, false);
      shape.holes.push(hole);
      const depth = 158e-5;
      const g = new T2.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 24e-5, bevelSize: 22e-5, bevelSegments: 2, curveSegments: 5 });
      const pos = g.attributes.position, uv = g.attributes.uv;
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j), y = pos.getY(j);
        uv.setXY(j, 0.5 + x / 0.068, (y + 0.079) / 0.086);
        pos.setZ(j, pos.getZ(j) - depth * 0.5 + 1.16 * x * x - 0.21 * y * y);
      }
      g.computeVertexNormals();
      const label = document.createElement("canvas");
      label.width = 544;
      label.height = 688;
      const brush = label.getContext("2d");
      brush.setTransform(8, 0, 0, 8, 272, 56);
      brush.fillStyle = "#175039";
      brush.fillRect(-34, -7, 68, 86);
      brush.strokeStyle = "#b8aa74";
      brush.lineWidth = 0.48;
      brush.beginPath();
      brush.moveTo(0, 0);
      for (let [x, y] of pts) brush.lineTo(x * 0.91, -y * 0.963 + 0.92);
      brush.closePath();
      brush.stroke();
      brush.strokeStyle = "#326447";
      brush.lineWidth = 0.53;
      for (let j = 0; j < 12; j++) for (let k of [-1, 1]) {
        let y = 4.5 + 5 * j;
        brush.beginPath();
        brush.moveTo(0, y);
        brush.quadraticCurveTo(k * (y * 0.32), y + 9, k * (4 + y * 0.52), y + 13);
        brush.stroke();
      }
      brush.fillStyle = "#ebd9a1";
      brush.fillRect(-21, 39.6, 42, 10.6);
      brush.fillStyle = "#16362b";
      brush.font = "900 7.7px Arial";
      brush.textAlign = "center";
      brush.fillText("\u221234\xB0", 0, 47.55, 32.2);
      brush.fillStyle = "#ddc68c";
      brush.font = "bold 3.2px Arial";
      brush.fillText("\u041A \u0415 \u0414 \u0420", 0, 57.4);
      brush.lineWidth = 0.65;
      brush.strokeStyle = "#d3b778";
      brush.beginPath();
      brush.arc(0, 27, 6.15, 0, 2 * PI);
      brush.stroke();
      brush.beginPath();
      brush.moveTo(-5.4, 29.3);
      brush.lineTo(-1.5, 24.3);
      brush.lineTo(1.7, 28.8);
      brush.lineTo(3.35, 26.8);
      brush.lineTo(5.5, 29.6);
      brush.stroke();
      let seed = 23035;
      const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      brush.setTransform(1, 0, 0, 1, 0, 0);
      for (let k = 0; k < 11700; k++) {
        brush.fillStyle = random() > 0.58 ? "#ecdaab29" : "#08161131";
        brush.fillRect(544 * random(), 688 * random(), 0.5 + 2.6 * random(), 0.9 + random());
      }
      const print = new T2.CanvasTexture(label);
      print.colorSpace = T2.SRGBColorSpace;
      print.anisotropy = 4;
      const paper = new T2.MeshStandardMaterial({ map: print, roughness: 0.88, metalness: 0 });
      const rim = new T2.MeshStandardMaterial({ color: 11245168, roughness: 0.9, metalness: 0 });
      const card = piece(tree, g, [paper, rim]);
      card.name = "Cedar \u2022 porous fibre stock";
      const holeRim = piece(tree, new T2.TorusGeometry(204e-5, 25e-5, 7, 24), rim, 0, 0, 91e-5);
      const knot = piece(tree, new T2.SphereGeometry(155e-5, 10, 7), cordMat, 0, 6e-4, 155e-5);
      knot.scale.y = 1.68;
      const front = V(), rear = V(), wire = V();
      const inv = mirror.quaternion.clone().invert();
      function swing() {
        link.copy(sim.link).applyQuaternion(inv);
        tree.position.copy(link).multiplyScalar(sim.L);
        tree.quaternion.copy(sim.bodyQ).premultiply(inv);
        for (let j = 0; j < 2; j++) {
          const side = j ? 1 : -1;
          front.set(side * 325e-5, -68e-5, 0);
          rear.set(side * 48e-5, 54e-5, side * 144e-5).applyQuaternion(tree.quaternion).add(tree.position);
          wire.subVectors(rear, front);
          const cord = cords[j];
          cord.scale.y = wire.length();
          cord.position.copy(front).lerp(rear, 0.5);
          cord.quaternion.setFromUnitVectors(upright, wire.normalize());
        }
      }
      swing.step = sim.step;
      swing.reset = () => {
        sim.reset();
        swing();
      };
      swing.checkpoint = () => {
        const restore = sim.checkpoint();
        return () => {
          restore();
          swing();
        };
      };
      swing();
      return swing;
    }
    const glassCentre = 0.326;
    function glassTop(x) {
      const r = abs(x - glassCentre) / 0.76;
      return 0.514 - 0.046 * r * r - 0.014 * r * r * r * r;
    }
    function glassOpening(x) {
      const d = abs(x - glassCentre), u2 = sat((d - 0.605) / 0.135);
      return glassTop(x) - 0.098 * (1 - sqrt(1 - u2 * u2)) - 0.48 * max(0, d - 0.74);
    }
    const interlayer = `
  float px=abs(glass.x-.326);
  float q=px/.76; q*=q;
  float drop=.514-.046*q-.014*q*q-glass.y;
  float uCorner=clamp((px-.605)/.135,0.,1.);
  float margin=drop-.098*(1.-sqrt(max(0.,1.-uCorner*uCorner)))-.48*max(0.,px-.74);
  float density=1.-smoothstep(.0,.104,drop);
  outside*=exp(-vec3(1.09,.812,.699)*density);
  // Ceramic dot transition inside the glazing. Keep the integrated ink
  // coverage stable once the rows get smaller than a screen pixel.
  if(margin<.016){
    vec2 grid=vec2(glass.x,margin)/.00255;
    grid.x+=.5*mod(floor(grid.y),2.);
    float ink=.51*(1.-smoothstep(.0,.015,margin));
    float spacing=length(fract(grid)-.5);
    float dotted=1.-smoothstep(ink-.16,ink+.16,spacing);
    float area=3.14159*ink*ink;
    outside*=1.-.86*mix(area,dotted,.58);
  }
`;
    function mouldMesh(parent, mat, name, n, k, point, flip = false) {
      const pos = [], indices = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
        pos.push(...point(i / n, j / k, i, j));
        if (i < n && j < k) {
          const a = i * (k + 1) + j, b = a + k + 1;
          if (flip) indices.push(a, a + 1, b, b, a + 1, b + 1);
          else indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = piece(parent, geo, mat);
      mesh.name = name;
      return mesh;
    }
    function fitHeader(c, cloth, trim, rubber, black) {
      const C = cos(paneTilt), S = sin(paneTilt);
      const edge = (x, t = 0, h2 = 0) => {
        const y = glassOpening(x) + t, z = paneZ + h2;
        return [x, 0.943 + C * y - S * z, -1.077 + S * y + C * z];
      };
      const xAt = (u2) => glassCentre + 1.595 * (u2 - 0.5);
      const layers = [
        [black, "Glass bond", [[0.06, -9e-3], [0.016, -9e-3], [2e-3, -5e-3], [0, 0], [1e-3, 3e-3], [7e-3, 6e-3], [0.046, 9e-3]]],
        [rubber, "Window reveal", [[0.027, 1e-3], [9e-3, 2e-3], [6e-3, 4e-3], [6e-3, 8e-3], [9e-3, 0.011], [0.015, 0.013], [0.031, 0.01]]]
      ];
      for (const [mat, name, ring] of layers) {
        mouldMesh(c, mat, name, 248, ring.length - 1, (u2, v, i, j) => edge(xAt(u2), ...ring[j]));
      }
      const section = [
        [-9e-3, 0.081, 0],
        [-8e-3, 0.031, 0],
        [2e-3, 0.013, 0],
        [0.011, 0.01, 0],
        [0.017, 0.011, 0],
        [0.025, 0.014, 0.025],
        [0.043, 0.018, 0.25],
        [0.088, 0.02, 0.76],
        [0.144, 0.028, 1],
        [0.18, 0.047, 1],
        [0.18, 0.106, 1],
        [-9e-3, 0.081, 0]
      ];
      mouldMesh(c, cloth, "Formed roof crossmember", 248, section.length - 1, (u2, v, i, j) => {
        const x = xAt(u2), [_, y, z] = edge(x, 0.012, 8e-3);
        const [dz, dy, h2] = section[j];
        return [x, mix(y + dy, 1.346 + dy - 0.03, h2), mix(z + dz, -0.728 + dz, h2)];
      });
      const cord = Array.from({ length: 89 }, (_, i) => edge(xAt(i / 88), 0.017, 0.014));
      line3(c, cord, 48e-4, trim, 136, 9);
    }
    function fitCowl(dash, vinyl, soft, black, rubber, trim) {
      const step = (lo, hi, x) => {
        const u2 = sat((x - lo) / (hi - lo));
        return u2 * u2 * (3 - 2 * u2);
      };
      const edge = (x) => -0.715 + 0.016 * bell(x, driverAxisX + 0.04, 0.181) + 0.022 * bell(x, 0.376, 0.127) - 0.018 * bell(x, 0.695, 0.18) - 0.023 * step(0.646, 0.811, abs(x - 0.338));
      const centerSlot = (x) => -1.026 + 0.036 * ((x - 0.326) / 0.779) ** 2;
      const tray = (x, z) => {
        const dx = abs(x - 0.728) - 0.199, dz = abs(z + 0.864 - 0.019 * (x - 0.72)) - 0.045;
        return Math.hypot(max(0, dx), max(0, dz)) + min(max(dx, dz), 0) - 0.027;
      };
      const plane = (x, z) => {
        const d = (x - 0.325) / 0.79;
        const t = sat((-z - 0.73) / 0.369);
        const roll = bell(x, 0.315, 0.126) * bell(z, -0.75, 0.224);
        const rim = tray(x, z);
        const seam = 37e-4 * bell(rim, 0.012, 0.012);
        return 0.931 + 0.019 * roll + 0.01 * bell(x, driverAxisX - 0.018, 0.179) - 0.018 * d * d * d * d + 7e-3 * sin(PI * t) - 0.022 * t * t + 4e-3 * bell(x, 0.48, 0.06) - 0.0145 * (1 - step(-0.019, 8e-3, rim)) + seam - 45e-4 * bell(z, centerSlot(x), 0.019);
      };
      const inside = 0.204, breadth = 1.633, at = (k, d) => k < 0 ? d - 0.491 : 1.142 - d;
      const cubic = (a, b, c, d, t) => mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);
      function corner(k) {
        const depth = (d) => -edge(at(k, d)), end = depth(inside);
        const p = (s) => 0.084 + (s - 0.636) * Math.tan(0.48) + 7e-3 / cos(0.48);
        const endSlope = (depth(inside + 1e-4) - depth(inside - 1e-4)) / 2e-4;
        const path = (t) => {
          if (t < 0) {
            if (t >= -1) {
              const s = mix(0.569, 0.692, t + 1);
              return [p(s), s];
            }
            const f = t + 2;
            return [
              cubic(0.049, 0.049, p(0.569) - 0.013 * Math.tan(0.48), p(0.569), f),
              cubic(0.487, 0.53, 0.556, 0.569, f)
            ];
          }
          return [
            cubic(p(0.692), p(0.692) + 0.022 * Math.tan(0.48), inside - 0.042, inside, t),
            cubic(0.692, 0.714, end - 0.042 * endSlope, end, t)
          ];
        };
        const rows = [];
        function add(t) {
          const [d, s] = path(t), a = path(t - 1e-4), b = path(t + 1e-4);
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const nd = (b[1] - a[1]) / l, ns = (b[0] - a[0]) / l;
          const r = mix(0.022, 0.03, step(0.02, 0.85, t));
          const x = at(k, d), blend = step(0.02, 0.94, t);
          const y = mix(0.9295, plane(x, -s - r), blend);
          const gap = 145e-5 * bell(t, 0.48, 0.012);
          const cap = (u2, v, i, j) => {
            let D = d, S = s, Y = y;
            if (j < 3) {
              const inset = [0.03, 4e-3, 0][j] + gap;
              D -= nd * inset;
              S += ns * inset;
              Y = [0.796, 0.813, y - r - 0.01][j];
            } else if (j <= 11) {
              const arc = (11 - j) * PI / 16, offset = r * (1 - sin(arc)) + gap * sin(arc);
              D -= nd * offset;
              S += ns * offset;
              Y -= r * (1 - cos(arc)) + gap * cos(arc);
            } else {
              const f = (j - 11) / 18;
              const U = max(0, (t - 0.24) / 0.76);
              const outerD = mix(0.022, inside, U);
              const outerS = t < 0 ? s + 0.015 : mix(0.707, 0.831, min(1, t / 0.24));
              D = mix(d - nd * r, outerD, f);
              S = mix(s + ns * r, outerS, f);
              const w2 = mix(blend, step(0.01, 0.24, t), step(0, 1, f));
              Y = mix(0.9295, plane(at(k, D), -S), w2) - gap * (1 - step(0.52, 0.98, f));
            }
            return [at(k, D), Y, -S];
          };
          rows.push({ cap, t });
        }
        for (let i = 0; i < 32; i++) add(-2 + i / 16);
        for (let i = 0; i <= 100; i++) add(i * 0.01);
        const strip = rows.map((a) => a.cap);
        mouldMesh(dash, vinyl, "Fitted corner", strip.length - 1, 29, (u2, v, i, j) => strip[i](u2, v, i, j), k > 0);
      }
      corner(-1);
      corner(1);
      const x0 = at(-1, inside), x1 = at(1, inside);
      mouldMesh(dash, vinyl, "Contoured crash pad and passenger recess", 166, 29, (u2, v, i, j) => {
        const x = mix(x0, x1, u2), r = 0.03, nose = edge(x) - r;
        let y = plane(x, nose), z = nose;
        if (j === 0) return [x, 0.796, nose];
        if (j === 1) return [x, 0.813, nose + 0.026];
        if (j === 2) return [x, y - r - 0.01, nose + r];
        if (j <= 11) {
          const a = PI * 0.5 * (11 - j) / 8;
          y -= r * (1 - cos(a));
          z += r * sin(a);
        } else {
          z = mix(nose, -0.831, (j - 11) / 18);
          y = plane(x, z);
        }
        return [x, y, z];
      });
      const shelf = [
        ...Array.from({ length: 76 }, (_, i) => at(-1, mix(0.022, inside, i / 76))),
        ...Array.from({ length: 166 }, (_, i) => mix(x0, x1, i / 166)),
        ...Array.from({ length: 77 }, (_, i) => at(1, mix(inside, 0.022, i / 76)))
      ];
      mouldMesh(dash, vinyl, "Demister shelf", shelf.length - 1, 48, (u2, v, i, j) => {
        const x = shelf[i], z = mix(-0.831, -1.135, v);
        return [x, plane(x, z), z];
      });
      const outline = new T.CatmullRomCurve3([
        [-0.233, 0.899, -0.698],
        [-0.214, 0.936, -0.674],
        [-0.177, 0.98, -0.649],
        [-0.126, 0.997, -0.637],
        [-0.044, 1.003, -0.63],
        [0.041, 1.002, -0.631],
        [0.115, 0.996, -0.638],
        [0.166, 0.978, -0.649],
        [0.199, 0.945, -0.671],
        [0.227, 0.91, -0.698]
      ].map((p) => V(...p)));
      const profile = [[0.013, -0.024], [4e-3, -0.021], [-2e-3, -0.016], [-3e-3, -0.01], [-1e-3, -5e-3], [3e-3, -2e-3], [9e-3, 0]];
      function hood(u2, j) {
        const p = outline.getPoint(u2), x = driverAxisX + p.x, y = p.y, z = p.z;
        if (j <= 6) return [x, y + profile[j][1], z - profile[j][0]];
        const s = (j - 6) / 28, xx = x + 0.092 * s * p.x, zz = mix(z - 9e-3, -0.992 + 0.033 * (p.x / 0.231) ** 2, s);
        const yy = mix(y, plane(xx, zz) - 8e-3, step(0.025, 0.99, s));
        return [xx, yy + 5e-3 * sin(PI * s), zz];
      }
      mouldMesh(dash, soft, "Instrument hood and rolled leading edge", 78, 34, (u2, v, i, j) => hood(u2, j));
      mouldMesh(dash, black, "Instrument hood liner and back wall", 78, 14, (u2, v, i, j) => {
        const [x, y, z] = hood(u2, 0);
        if (j <= 6) return [x, y - 3e-3 * j / 6, z - 0.104 * j / 6];
        const a = min(1, (j - 6) / 6) * PI * 0.5;
        return [x, y - 3e-3 - 0.012 * (1 - cos(a)) - 0.066 * max(0, j - 12), z - 0.104 - 0.012 * sin(a)];
      }, true);
      mouldMesh(dash, black, "Instrument hood rear return", 78, 1, (u2, v) => {
        const [x, y, z] = hood(u2, 17);
        return [x, y - 0.105 * v, z];
      }, true);
      const seamPoints = Array.from({ length: 48 }, (_, i) => hood(i / 47, 0));
      line3(dash, seamPoints, 26e-4, rubber, 56, 7);
      function grille(x02, x12, f, n) {
        const G = (u2, v, h2 = 0) => {
          const x = mix(x02, x12, u2), z = f(x) + v * (0.0205 - 6e-3 * abs(2 * u2 - 1) ** 10);
          return [x, plane(x, z) + h2, z];
        };
        mouldMesh(dash, black, "Defrost vent recess", n + 2, 10, (u2, v, i, j) => {
          const lip = i === 0 || i === n + 2 || j === 0 || j === 10;
          const dx = 9e-4 / (x12 - x02);
          return G(i === 0 ? -dx : i === n + 2 ? 1 + dx : (i - 1) / n, j === 0 ? 1.06 : j === 10 ? -1.06 : 1 - (j - 1) * 0.25, lip ? -1e-3 : 17e-4);
        });
        for (const v of [-1, 1]) {
          line3(dash, Array.from({ length: 12 }, (_, i) => G(i / 11, v, 15e-4)), 195e-5, trim, 28, 5);
        }
        for (let j = 0; j < 4; j++) mouldMesh(dash, trim, "Demister vane", n, 3, (u2, v, i, l) => {
          const q = [[-0.074, 2e-3], [-0.035, 4e-3], [0.016, 5e-3], [0.074, 28e-4]][l];
          return G(0.012 + 0.976 * u2, 0.61 - j * 0.412 - q[0], q[1]);
        });
      }
      grille(-0.331, 0.181, centerSlot, 42);
      grille(0.212, 0.517, centerSlot, 25);
      grille(0.547, 0.968, centerSlot, 36);
      for (const side of [-1, 1]) {
        const x = side < 0 ? -0.378 : 1.027;
        grille(x - 0.043, x + 0.043, (v) => -0.897 + side * (v - x) * 0.35, 10);
      }
      const bead = Array.from({ length: 32 }, (_, i) => {
        const x = mix(-0.448, 1.124, i / 31), z = -1.071 + 7e-3 * ((x - 0.326) / 0.77) ** 2;
        return [x, plane(x, z) + 15e-4, z];
      });
      line3(dash, bead, 68e-4, rubber, 54, 10);
    }
    function fitWipers(base, box, barrel, black, trim, rubber, steel) {
      const wipers = [];
      const sill = (x) => {
        const u2 = abs(x - 0.325) / 0.78;
        return -0.011 + 7e-3 * u2 * u2 + 0.035 * u2 ** 26;
      };
      const channel = [[-0.099, 0.025], [-0.029, 0.018], [-9e-3, 0.013], [-2e-3, 7e-3], [0, 0], [-3e-3, -5e-3], [-0.012, -0.012], [-0.092, -8e-3]];
      mouldMesh(base, rubber, "Scuttle and glass gasket", 150, channel.length - 1, (u2, v, i, j) => {
        const x = mix(-0.472, 1.128, u2);
        return [x, sill(x) + channel[j][0], channel[j][1]];
      });
      const section = [[-0.5, -0.29], [-0.38, -0.5], [0.38, -0.5], [0.5, -0.29], [0.5, 0.29], [0.38, 0.5], [-0.38, 0.5], [-0.5, 0.29], [-0.5, -0.29]];
      function beam(p, m, name, steps) {
        const n = steps.length;
        const rows = steps.map(([x, y, z, w2, h2], i) => {
          const a = steps[max(0, i - 1)], b = steps[min(n - 1, i + 1)];
          const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
          return [x, y, z, w2, h2, -sin(angle), cos(angle)];
        });
        const ends = [[...rows[0]], [...rows[n - 1]]];
        for (const a of ends) {
          a[3] = 2e-4;
          a[4] = 2e-4;
        }
        rows.unshift(ends[0]);
        rows.push(ends[1]);
        mouldMesh(p, m, name, n + 1, 8, (u2, v, i, j) => {
          const [x, y, z, w2, h2, dx, dy] = rows[i], [a, b] = section[j];
          return [x + w2 * a * dx, y + w2 * a * dy, z + b * h2];
        }, true);
      }
      function join(p) {
        const cache = /* @__PURE__ */ new Map();
        p.updateMatrixWorld(true);
        const local = new T.Matrix4().copy(p.matrixWorld).invert(), a = new T.Matrix4();
        p.traverse((o) => {
          if (!o.isMesh) return;
          const g = o.geometry;
          a.multiplyMatrices(local, o.matrixWorld);
          g.applyMatrix4(a);
          if (!cache.has(o.material)) cache.set(o.material, { xyz: [], normal: [], indices: [] });
          const set = cache.get(o.material), offset = set.xyz.length / 3;
          set.xyz.push(...g.attributes.position.array);
          set.normal.push(...g.attributes.normal.array);
          if (g.index) {
            for (const i of g.index.array) set.indices.push(i + offset);
          } else {
            for (let i = 0; i < g.attributes.position.count; i++) set.indices.push(i + offset);
          }
          g.dispose();
        });
        p.clear();
        for (const [m, set] of cache) {
          const g = new T.BufferGeometry();
          g.setAttribute("position", new T.Float32BufferAttribute(set.xyz, 3));
          g.setAttribute("normal", new T.Float32BufferAttribute(set.normal, 3));
          g.setIndex(set.indices);
          piece(p, g, m);
        }
      }
      for (let i = 0; i < 2; i++) {
        const { pivotX, pivotY, halfBlade: L, bladeCross: Y } = blades[i];
        const w2 = group(base, pivotX, pivotY, paneZ);
        w2.name = i ? "Passenger wiper" : "Driver wiper";
        const p = group(w2);
        p.rotation.z = bladeCant;
        const X = bladeAlong, bend = Y / 0.069, span = L / 0.214;
        barrel(base, rubber, pivotX, pivotY, paneZ - 0.013, 0.021, 0.014);
        barrel(p, steel, 0, 0, -0.021, 9e-3, 0.025);
        barrel(p, trim, 0, 0, -0.029, 0.016, 0.018);
        barrel(p, black, 0, 0, -0.039, 0.011, 6e-3);
        beam(p, trim, "Spring housing", [
          [-5e-3, -1e-3, -0.029, 0.029, 0.016],
          [0.012, 3e-3 * bend, -0.029, 0.03, 0.017],
          [0.071, 0.021 * bend, -0.031, 0.02, 0.013],
          [0.088, 0.024 * bend, -0.032, 0.017, 0.012]
        ]);
        barrel(p, steel, 0.077, 0.022 * bend, -0.032, 6e-3, 0.02);
        beam(p, trim, "Pressed arm", [
          [0.076, 0.022 * bend, -0.032, 0.014, 9e-3],
          [0.092, 0.026 * bend, -0.033, 0.013, 85e-4],
          [X - 0.065, Y - 0.035 * bend, -0.035, 0.0105, 7e-3],
          [X - 0.037, Y - 0.032 * bend, -0.035, 0.01, 7e-3],
          [X - 0.022, Y - 0.024 * bend, -0.035, 0.01, 7e-3],
          [X - 0.012, Y - 8e-3 * bend, -0.034, 0.01, 7e-3],
          [X - 3e-3, Y - 2e-3 * bend, -0.033, 0.011, 7e-3],
          [X + 6e-3, Y, -0.032, 0.011, 8e-3]
        ]);
        const b = group(p, X, Y, 0);
        box(b, black, 0, 0, -24e-4, 2 * L, 66e-4, 48e-4, 9e-4);
        box(b, rubber, 0, 0, -7e-3, 2 * L - 2e-3, 0.011, 6e-3, 14e-4);
        box(b, steel, 0, 0, -9e-3, 2 * L - 4e-3, 0.012, 2e-3, 8e-4);
        for (const s of [-1, 1]) {
          box(b, trim, s * (L - 6e-3), 0, -6e-3, 0.012, 0.012, 0.01, 2e-3);
          const at = s * L * 0.59;
          beam(b, trim, "Articulated secondary yoke", [
            [at - 0.076 * span, 0, -0.01, 72e-4, 42e-4],
            [at - 0.061 * span, 0, -0.014, 8e-3, 42e-4],
            [at - 0.016 * span, 0, -0.018, 8e-3, 5e-3],
            [at + 0.016 * span, 0, -0.018, 8e-3, 5e-3],
            [at + 0.061 * span, 0, -0.014, 8e-3, 42e-4],
            [at + 0.076 * span, 0, -0.01, 72e-4, 42e-4]
          ]);
          for (const d of [-1, 1]) box(b, trim, at + d * 0.076 * span, 0, -0.011, 0.01, 0.013, 8e-3, 1e-3);
          box(b, steel, at, 0, -0.018, 9e-3, 0.012, 9e-3, 2e-3);
        }
        beam(b, trim, "Main blade carrier", [
          [-0.59 * L, 0, -0.018, 0.01, 5e-3],
          [-0.48 * L, 0, -0.022, 0.01, 6e-3],
          [-0.057, 0, -0.026, 0.011, 6e-3],
          [0, 0, -0.027, 0.013, 6e-3],
          [0.057, 0, -0.026, 0.011, 6e-3],
          [0.48 * L, 0, -0.022, 0.01, 6e-3],
          [0.59 * L, 0, -0.018, 0.01, 5e-3]
        ]);
        box(b, rubber, 0, 0, -0.024, 0.046, 0.017, 0.023, 3e-3);
        box(b, trim, 4e-3, 0, -0.032, 0.028, 0.019, 0.011, 3e-3);
        join(w2);
        w2.userData.blurBlade = i;
        wipers.push(w2);
      }
      return wipers;
    }
    const driverAxisX = -0.05;
    function buildInterior() {
      const c = cabin, mat = (color, roughness = 0.44, metalness = 0.02, extras = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extras });
      const finish = cabinFinish(T);
      const rubber = finish(mat(1184532, 0.734), [0.118, 0.088, 0.062, 0.16]), black = mat(592137, 0.91), silver = finish(mat(9145224, 0.342, 0.64), [0.061, 0.012, 0.017, 0.127]), steel = finish(mat(3421236, 0.322, 0.53), [0.068, 0.022, 0.028, 0.157]), trim = finish(mat(1775896, 0.546), [0.122, 0.087, 0.078, 0.247], [0.94, 0.76, 0]), plastic = finish(mat(2237222, 0.62), [0.113, 0.13, 0.087, 0.19], [0.48, 0.5, 0]), cloth = mat(3157293, 0.89);
      const vinyl = finish(mat(2236704, 0.548, 0.02), [0.211, 0.245, 0.138, 0.275], [0.64, 0.55, 1], false, 0.186), cushion = finish(mat(2434086, 0.54, 0.016), [0.236, 0.237, 0.16, 0.28], [0.93, 1, 0.51]), soft = finish(mat(1841947, 0.626, 0.017), [0.184, 0.177, 0.146, 0.204], [0.6, 0.57, 0.72]), doorSkin = finish(mat(2302498, 0.52, 0.02), [0.246, 0.212, 0.109, 0.282], [1, 0.94, 1], false, 0.358), doorPull = finish(mat(2236961, 0.466, 0.015), [0.184, 0.175, 0.094, 0.237], [1, 0.97, 0], false, 0.38), knob = finish(mat(2302501, 0.447, 0.016), [0.16, 0.19, 0.107, 0.232], [0, 0, 0], true);
      function box(p, m, x, y, z, w2, h2, d, r = 2e-3, rx = 0, ry = 0, rz = 0) {
        let geo = r > 0 ? new RoundedBoxGeometry(w2, h2, d, r > 0.01 ? 3 : 1, r) : new T.BoxGeometry(w2, h2, d);
        let a = piece(p, geo, m, x, y, z);
        a.rotation.set(rx, ry, rz, "YXZ");
        return a;
      }
      function barrel(p, m, x, y, z, r, d, rx = PI / 2) {
        let a = piece(p, new T.CylinderGeometry(r, r, d, 40), m, x, y, z);
        a.rotation.x = rx;
        return a;
      }
      if (phoneLayout) box(c, black, 0.326, 0.466, -0.937, 1.63, 0.69, 0.27, 5e-3);
      else {
        box(c, black, 0.639, 0.466, -0.937, 1.004, 0.69, 0.27, 5e-3);
        const felt = new T.MeshLambertMaterial({ color: 526345 });
        const board = [
          [0.29, -0.826],
          [0.35, -0.868],
          [0.421, -0.937],
          [0.463, -0.972],
          [0.488, -0.978],
          [0.58, -0.974],
          [0.635, -0.95],
          [0.708, -0.912],
          [0.816, -0.909]
        ];
        mouldMesh(c, felt, "Recessed driver footwell", 32, board.length - 1, (u2, v, i, j) => {
          const [y, z] = board[j], x = mix(-0.49, 0.18, u2);
          const well = smoothEdge(-0.416, -0.326, x) * (1 - smoothEdge(0.052, 0.15, x));
          return [x, y, mix(-0.812, z, well)];
        });
      }
      box(c, rubber, -0.417, 0.577, -0.924, 0.085, 0.648, 0.205);
      const dash = group(c);
      dash.name = "Moulded dashboard";
      fitCowl(dash, vinyl, soft, black, rubber, trim);
      box(dash, soft, 0.349, 0.769, -0.919, 1.564, 0.177, 0.36, 0.027);
      if (phoneLayout) box(dash, black, 0.349, 0.675, -0.982, 1.536, 0.284, 0.347, 0.024);
      else box(dash, black, 0.627, 0.675, -0.982, 0.98, 0.284, 0.347, 0.024);
      box(dash, trim, 0.35, 0.777, -0.748, 1.56, 0.011, 0.024, 25e-4);
      const knee = phoneLayout ? [
        [0.562, -0.815],
        [0.591, -0.782],
        [0.623, -0.753],
        [0.646, -0.741],
        [0.672, -0.735],
        [0.702, -0.733],
        [0.75, -0.734],
        [0.763, -0.736],
        [0.771, -0.742],
        [0.774, -0.751]
      ] : [
        [0.627, -0.989],
        [0.631, -0.945],
        [0.64, -0.88],
        [0.655, -0.817],
        [0.665, -0.787],
        [0.676, -0.761],
        [0.688, -0.747],
        [0.703, -0.739],
        [0.714, -0.736],
        [0.731, -0.736],
        [0.734, -0.739],
        [0.737, -0.736],
        [0.75, -0.735],
        [0.762, -0.737],
        [0.77, -0.743],
        [0.774, -0.751]
      ];
      const lowerTrim = phoneLayout ? soft : finish(mat(1315860, 0.91, 0), [0.164, 0.121, 0.081, 0.123], [0.42, 0.27, 0.28], false, 0.108);
      mouldMesh(dash, lowerTrim, "Driver knee bolster", 34, knee.length - 1, (u2, v, i, j) => {
        const [y, z] = knee[j], xx = mix(-0.438, 0.169, u2);
        return [xx, y, z - 0.015 * pow(1 - u2, 22) - 2e-3 * pow(u2, 7)];
      });
      box(dash, vinyl, 0.816, 0.675, -0.783, 0.535, 0.186, 0.154, 0.016, 0.027);
      box(dash, black, 0.764, 0.734, -0.695, 0.115, 0.033, 0.02, 4e-3);
      box(dash, trim, 0.764, 0.733, -0.681, 0.081, 0.017, 7e-3);
      barrel(dash, silver, 0.808, 0.733, -0.678, 5e-3, 6e-3);
      box(dash, black, 0.808, 0.733, -0.674, 5e-3, 15e-4, 1e-3);
      function doorRegister(door, k) {
        const pod = group(door, -k * 0.636, 0.86, 0.084);
        pod.name = "Door air register";
        pod.rotation.y = k * 0.48;
        box(pod, trim, 0, 0, 5e-3, 0.143, 0.083, 0.012, 45e-4);
        box(pod, black, 0, 3e-3, 0.01, 0.135, 0.07, 5e-3, 24e-4);
        for (let j = -4; j <= 4; j++)
          box(pod, rubber, 0.014 * j, 4e-3, 0.013, 15e-4, 0.061, 4e-3, 5e-4, 0, k * 0.22);
        for (let j = -2; j <= 2; j++) {
          box(pod, plastic, 0, 4e-3 + 0.01145 * j, 0.016, 0.131, 34e-4, 0.011, 135e-5, -0.18);
        }
        box(pod, trim, 3e-3, 4e-3, 0.021, 0.032, 0.011, 0.01, 3e-3, -0.12);
        box(pod, plastic, 3e-3, 56e-4, 0.026, 0.027, 26e-4, 2e-3, 8e-4);
        box(pod, black, 0, -0.034, 0.011, 0.047, 9e-3, 4e-3, 15e-4);
        box(pod, knob, 0, -0.034, 0.014, 0.025, 8e-3, 6e-3, 25e-4);
        for (let j = -4; j <= 4; j++) box(pod, trim, 245e-5 * j, -0.034, 0.017, 11e-4, 55e-4, 12e-4, 45e-5);
        for (const s of [-1, 1]) box(pod, steel, s * 0.018, -0.034, 0.013, 2e-3, 16e-4, 55e-5, 15e-5);
      }
      const stack = buildRadio(T, c);
      stack.traverse((o) => {
        if (!o.isMesh || o.material.emissiveMap || o.material.roughness > 0.75) return;
        const m = o.material;
        m.roughness += m.metalness > 0.3 ? 0.054 : 0.121;
        finish(m, [0.117, m.metalness > 0.3 ? 0.028 : 0.096, 0.052, 0.223], [0.85, 0.54, 0]);
      });
      const dials = group(dash, driverAxisX, 0.895, -0.688);
      dials.rotation.x = -0.215;
      box(dials, black, 0, 0, -0.045, 0.355, 0.154, 0.075, 0.025);
      const instrumentUpdate = buildCluster(T, dials);
      for (let side of [-1, 1]) box(dash, rubber, driverAxisX + 0.178 * side, 0.882, -0.681, 0.032, 0.133, 0.107, 0.012, 0.02, 0, 0.13 * side);
      for (const side of [-1, 1]) {
        const slot = group(dash, driverAxisX + side * 0.208, 0.858, -0.68);
        slot.rotation.y = -side * 0.23;
        box(slot, soft, 0, 0, -0.024, 0.059, 0.095, 0.064, 8e-3);
        box(slot, trim, 0, 0, 7e-3, 0.042, 0.08, 9e-3, 4e-3);
        box(slot, black, 0, 5e-4, 0.011, 0.035, 0.073, 4e-3, 17e-4);
        box(slot, rubber, 0, -3e-3, 0.013, 0.014, 0.058, 3e-3, 1e-3);
        box(slot, trim, 0, -5e-3, 0.02, 0.027, 0.012, 0.015, 3e-3, -0.14);
        box(slot, plastic, 0, -4e-3, 0.027, 0.023, 2e-3, 1e-3, 4e-4);
        for (let j = 0; j < 3; j++) box(slot, steel, -side * 0.013, 0.022 - j * 0.022, 0.013, 3e-3, 1e-3, 7e-4, 25e-5);
      }
      const hub = group(c, driverAxisX, 0.84, -0.485);
      hub.rotation.x = -0.35;
      barrel(hub, trim, 0, 0, -0.121, 0.066, 0.148);
      box(hub, soft, 0, -0.02, -0.159, 0.176, 0.122, 0.16, 0.029);
      for (let k of [-1, 1]) {
        line3(hub, [[k * 0.042, 0, -0.112], [k * 0.114, -6e-3, -0.084], [k * 0.198, 0.016, -0.078]], 7e-3, trim);
        box(hub, rubber, k * 0.202, 0.019, -0.079, 0.061, 0.021, 0.021, 8e-3, 0, 0, k * 0.22);
      }
      if (phoneLayout) {
        for (const side of [-1, 1]) {
          const leg = piece(c, new T.SphereGeometry(1, 36, 22), cloth, driverAxisX + side * 0.121, 0.523, -0.242);
          leg.scale.set(0.108, 0.105, 0.345);
          leg.rotation.x = 0.114;
          leg.rotation.y = -side * 0.106;
        }
      } else {
        const rows = [
          [0.15, 0.516, 0.105, 0.087, 0.072],
          [0.03, 0.519, 0.111, 0.094, 0.084],
          [-0.1, 0.522, 0.119, 0.099, 0.085],
          [-0.21, 0.53, 0.127, 0.097, 0.083],
          [-0.3, 0.539, 0.137, 0.093, 0.079],
          [-0.366, 0.545, 0.141, 0.087, 0.074],
          [-0.404, 0.547, 0.143, 0.083, 0.073],
          [-0.436, 0.544, 0.142, 0.081, 0.071],
          [-0.463, 0.535, 0.138, 0.077, 0.069],
          [-0.492, 0.521, 0.133, 0.073, 0.065],
          [-0.533, 0.493, 0.123, 0.068, 0.064],
          [-0.589, 0.454, 0.109, 0.066, 0.062],
          [-0.644, 0.421, 0.098, 0.059, 0.055],
          [-0.683, 0.403, 0.094, 0.057, 0.055],
          [-0.701, 0.401, 0.093, 0.058, 0.056],
          [-0.706, 0.398, 0.092, 0.047, 0.045],
          [-0.747, 0.392, 0.091, 0.048, 0.05],
          [-0.796, 0.401, 0.09, 0.052, 0.045],
          [-0.841, 0.419, 0.089, 0.053, 0.041],
          [-0.88, 0.45, 0.089, 0.048, 0.033],
          [-0.895, 0.462, 0.089, 0.035, 0.021],
          [-0.901, 0.467, 0.089, 1e-3, 1e-3]
        ];
        const fabric = new T.MeshLambertMaterial({ color: 2105638, vertexColors: true });
        const sections = 32;
        for (const side of [-1, 1]) {
          const colors = [];
          const leg = mouldMesh(c, fabric, side < 0 ? "Driver left leg" : "Driver right leg", sections, rows.length - 1, (u2, v, i, j) => {
            const [z, y, x, w2, h2] = rows[j], t = u2 * 2 * PI, s = sin(t), n = cos(t);
            const folds = j > 0 && j < 15 ? 32e-4 * sin(j * 2.7 + side * 0.81 + s * 2.6 + n * 0.49) : 0;
            const seam = j < 15 ? 18e-4 * pow(max(0, side * s), 18) : 0;
            const tone = j < 15 ? 1 + folds * 28 : 0.12;
            colors.push(tone, tone, tone);
            return [driverAxisX + side * x + s * (w2 + folds + seam), y + n * (h2 + folds), z];
          });
          const g2 = leg.geometry, normal2 = g2.attributes.normal;
          for (let j = 0; j < rows.length; j++) {
            const end = sections * rows.length + j;
            const avg = V().fromBufferAttribute(normal2, j).add(V().fromBufferAttribute(normal2, end)).normalize();
            for (const k of [j, end]) normal2.setXYZ(k, avg.x, avg.y, avg.z);
          }
          g2.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
        }
      }
      const rim = buildWheel(T, hub), moveHands = buildArms(T, c, {});
      const worn = /* @__PURE__ */ new Set();
      rim.traverse((o) => {
        if (!o.isMesh || !o.material.normalMap || worn.has(o.material)) return;
        worn.add(o.material);
        const grip = o.name === "Hand-finished rim";
        o.material.roughness = grip ? 0.546 : Math.min(0.729, o.material.roughness + 0.132);
        finish(o.material, [0.153, 0.076, 0.087, 0.2], [grip ? 1 : 0.22, 0, 0], true);
      });
      box(c, soft, 0.336, 0.474, -0.317, 0.299, 0.184, 0.917, 0.036, -0.1);
      box(c, trim, 0.32, 0.567, -0.448, 0.238, 0.052, 0.271, 0.016, -0.107);
      box(c, black, 0.32, 0.599, -0.394, 0.166, 0.012, 0.146, 6e-3, -0.1);
      for (let i = 0; i < 6; i++) box(c, cushion, 0.32 + 5e-3 * sin(i), 0.6 + i * 8e-3, -0.386, 0.153 - 0.017 * i, 0.019, 0.118 - 0.014 * i, 9e-3, -0.15, 0.058 * sin(i));
      const shift = group(c, 0.32, 0.662, -0.385);
      barrel(shift, steel, 0, -0.021, 0, 0.012, 0.047, 0);
      piece(shift, new T.SphereGeometry(0.027, 32, 20), knob).scale.set(1, 1.23, 1.06);
      barrel(shift, silver, 0, 0.027, 5e-3, 0.021, 3e-3, 0.24);
      const gc = document.createElement("canvas");
      gc.width = 256;
      gc.height = 256;
      const g = gc.getContext("2d");
      g.fillStyle = "#101010";
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = g.fillStyle = "#dddddc";
      g.font = "34px Arial";
      g.lineWidth = 6;
      g.fillText("1    3    5", 48, 76);
      g.fillText("2    4    R", 48, 211);
      g.fillRect(56, 126, 144, 6);
      for (let i = 0; i < 3; i++) g.fillRect(56 + 68 * i, 86, 6, 84);
      const gearTx = new T.CanvasTexture(gc);
      gearTx.colorSpace = T.SRGBColorSpace;
      let top = piece(shift, new T.CircleGeometry(0.019, 36), mat(16777215, 0.34, 0.1, { map: gearTx }), 0, 0.03, 6e-3);
      top.rotation.x = -1.33;
      for (let k of [-1, 1]) for (let i = 0; i < 2; i++) box(c, trim, 0.32 + k * 0.1, 0.582, -0.378 + i * 0.054, 0.029, 0.018, 0.044, 3e-3, -0.12);
      box(c, vinyl, 0.336, 0.564, 0.015, 0.187, 0.081, 0.339, 0.028);
      const parkMount = group(c, 0.286, 0.587, -0.014);
      box(parkMount, black, 0, 9e-3, -0.038, 0.066, 0.029, 0.173, 0.013);
      box(parkMount, rubber, 0, 0.022, -0.022, 0.052, 0.041, 0.101, 0.016);
      const parkLever = group(parkMount);
      parkLever.name = "Handbrake";
      box(parkLever, steel, 0, 0, -0.091, 0.022, 0.026, 0.186, 6e-3);
      for (let i = 0; i < 7; i++) {
        const h2 = 0.053 - i * 3e-3;
        box(parkLever, cushion, 0, 2e-3, -0.028 - i * 0.018, h2 * 0.92, h2, 0.028, 9e-3);
      }
      barrel(parkLever, trim, 0, 0, -0.164, 0.018, 0.039);
      barrel(parkLever, soft, 0, 0, -0.242, 0.0185, 0.135);
      for (let z of [-0.181, -0.185, -0.292, -0.303]) barrel(parkLever, trim, 0, 0, z, 0.019, 2e-3);
      barrel(parkLever, rubber, 0, 0, -0.309, 0.016, 9e-3);
      const parkButton = barrel(parkLever, steel, 0, 0, -0.319, 82e-4, 0.018);
      const parkTarget = V();
      for (let k of [-1, 1]) {
        const xs = k < 0 ? -0.491 : 1.142;
        const door = group(c, xs, 0, 0);
        door.rotation.y = k < 0 ? PI / 2 : -PI / 2;
        const D = (m, x, y, z, w2, h2, d, r = 2e-3, ang = 0) => box(door, m, -k * x, y, z, w2, h2, d, r, 0, 0, -k * ang);
        D(soft, 0.14, 0.561, -6e-3, 1.861, 0.726, 0.048, 0.019);
        D(black, 0.63, 0.604, -0.027, 0.825, 0.577, 0.062, 0.015);
        D(rubber, 0.04, 0.777, 0.018, 1.826, 0.117, 0.038, 7e-3);
        D(doorSkin, 0.04, 0.867, 0.021, 1.861, 0.127, 0.059, 0.025);
        doorRegister(door, k);
        D(rubber, 0.105, 0.928, 6e-3, 1.936, 0.014, 0.028, 5e-3);
        D(rubber, 0.108, 0.939, 2e-3, 1.934, 0.012, 0.014, 3e-3);
        D(steel, 0.114, 0.932, 0.021, 1.902, 5e-3, 6e-3, 1e-3);
        D(soft, 0.035, 0.67, 0.029, 1.74, 0.244, 0.019, 9e-3);
        for (let j = 0; j < 10; j++) D(cushion, 0.054, 0.775 - j * 0.023, 0.04, 1.69, 0.022, 9e-3, 4e-3);
        D(rubber, 0.016, 0.799, 0.041, 1.74, 7e-3, 8e-3);
        D(rubber, 0.603, 0.751, 0.045, 0.147, 0.053, 0.012, 6e-3);
        D(black, 0.603, 0.751, 0.052, 0.134, 0.042, 6e-3, 3e-3);
        D(trim, 0.599, 0.753, 0.057, 0.108, 0.015, 0.01, 4e-3);
        D(steel, 0.599, 0.758, 0.061, 0.092, 11e-4, 17e-4, 45e-5);
        D(doorSkin, -0.043, 0.634, 0.064, 0.576, 0.051, 0.081, 0.017);
        D(rubber, -0.04, 0.609, 0.056, 0.568, 9e-3, 0.057, 4e-3);
        D(rubber, 0.507, 0.773, 0.046, 0.078, 0.043, 9e-3, 4e-3, 0.046);
        D(doorSkin, 0.505, 0.773, 0.05, 0.066, 0.038, 9e-3, 4e-3, 0.046);
        const layout = [
          [0.144, 0.631, 0.078, 0.019, 0.02],
          [0.204, 0.635, 0.083, 0.022, 0.02],
          [0.236, 0.641, 0.087, 0.021, 0.019],
          [0.265, 0.651, 0.093, 0.017, 0.017],
          [0.313, 0.677, 0.102, 0.014, 0.015],
          [0.392, 0.721, 0.107, 0.0132, 0.0142],
          [0.449, 0.754, 0.101, 0.014, 0.0148],
          [0.476, 0.767, 0.091, 0.015, 0.0155],
          [0.494, 0.772, 0.073, 0.0156, 0.017],
          [0.504, 0.773, 0.049, 0.0167, 0.023],
          [0.509, 0.773, 0.032, 0.0167, 0.024]
        ];
        const rail = new T.CatmullRomCurve3(layout.map((a) => V(...a.slice(0, 3))));
        const sections = 76, K = 24, points = [], indices = [], seam = [];
        const rounded = (x) => Math.sign(x) * pow(abs(x), 0.704);
        for (let i = 0; i <= sections; i++) {
          const u2 = i / sections, f = u2 * (layout.length - 1), j = min(layout.length - 2, Math.floor(f));
          const p = rail.getPoint(u2), t = rail.getTangent(u2);
          const up = V(-t.y, t.x, 0).normalize(), out = t.clone().cross(up).normalize();
          const h2 = mix(layout[j][3], layout[j + 1][3], f - j);
          const width = mix(layout[j][4], layout[j + 1][4], f - j);
          for (let l = 0; l < K; l++) {
            const a = 2 * PI * l / K;
            const q = p.clone().addScaledVector(up, h2 * rounded(cos(a))).addScaledVector(out, width * rounded(sin(a)));
            points.push(-k * q.x, q.y, q.z);
            if (l === 8) seam.push([-k * q.x, q.y, q.z]);
            if (i < sections) {
              const m = i * K + l, n = i * K + (l + 1) % K;
              if (k < 0) indices.push(m, n, m + K, m + K, n, n + K);
              else indices.push(m, m + K, n, m + K, n + K, n);
            }
          }
        }
        const hg = new T.BufferGeometry();
        hg.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        hg.setIndex(indices);
        hg.computeVertexNormals();
        piece(door, hg, doorPull).name = "Tapered door pull";
        line3(door, seam, 68e-5, rubber, 64, 5);
        if (k < 0) {
          const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat(2631977, 0.27, 5e-3), 39);
          const marker = new T.Object3D();
          let seed = 22157;
          const noise = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
          for (let j = 0; j < drops.count; j++) {
            const f = noise(), rad = 55e-5 + 123e-5 * pow(f, 2);
            const u2 = (j < 13 ? 0.125 : j < 30 ? 0.17 : 0.209) + 0.035 * (noise() - 0.5);
            marker.position.set(u2, 0.6595 + rad * 0.16, 0.055 + noise() * 0.021);
            marker.scale.set(rad, rad * (0.39 + noise() * 0.48), rad * (0.71 + 0.72 * noise()));
            marker.rotation.set(noise() * 0.4, noise() * PI, 0.38 * noise());
            marker.updateMatrix();
            drops.setMatrixAt(j, marker.matrix);
          }
          door.add(drops);
        }
        D(soft, 0.919, 0.669, 0.048, 0.327, 0.4, 0.073, 0.012);
        D(rubber, 0.953, 0.884, 0.023, 0.255, 0.029, 0.045, 9e-3);
        const railX = xs - k * 0.041;
        box(c, black, railX, 1.359, 0.039, 0.114, 0.103, 1.313, 0.023, -0.014);
        box(c, cloth, xs - k * 0.076, 1.338, 0.042, 0.098, 0.084, 1.328, 0.027, -0.012);
        box(c, rubber, xs - k * 0.05, 1.345, -0.595, 0.102, 0.079, 0.184, 0.023, -0.163);
        box(c, cloth, xs - k * 0.094, 1.341, -0.598, 0.117, 0.07, 0.185, 0.022, -0.16);
        const ptop = [xs - k * 0.076, 1.284, -0.639], pbot = [xs - k * 0.015, 0.901, -1.082];
        const edge = [[xs - k * 0.028, 1.313, 0.69], [xs - k * 0.043, 1.313, -0.365], [xs - k * 0.06, 1.302, -0.549], ptop, [xs - k * 0.056, 1.207, -0.776], [xs - k * 0.017, 0.966, -1.044], pbot];
        line3(c, edge, 0.0355, soft, 56, 20);
        line3(c, edge.map(([x, y, z]) => [x + k * 0.011, y - 0.029, z + 0.02]), 0.012, rubber, 56, 10);
        line3(c, edge.map(([x, y, z]) => [x + k * 0.021, y - 0.035, z + 0.031]), 5e-3, trim, 56, 8);
        const reveal = edge.map(([x, y, z]) => [x - k * 0.022, y + 0.023, z - 0.023]);
        reveal.push([xs - k * 0.037, 0.898, -1.099]);
        line3(c, reveal, 0.011, rubber, 64, 8);
        D(trim, -0.31, 1.12, -0.014, 0.083, 0.466, 0.069, 0.018);
        line3(c, edge.map(([x, y, z]) => [x + k * 0.011, y - 0.012, z + 0.013]), 0.027, soft, 56, 12);
        box(c, rubber, xs - k * 0.036, 0.8975, -1.066, 0.086, 0.045, 0.083, 0.015, -0.055, 0, k * 0.115).name = "A-pillar foot seal";
      }
      const driverSeat = group(c);
      for (let x of [0, 0.686]) {
        const seat = x === 0 ? driverSeat : c;
        box(seat, cushion, x, 0.421, 0.032, 0.501, 0.136, 0.577, 0.071);
        box(seat, cushion, x, 0.743, 0.26, 0.51, 0.63, 0.162, 0.065, 0.21);
        for (let k of [-1, 1]) {
          box(seat, vinyl, x + 0.192 * k, 0.473, 0.029, 0.107, 0.139, 0.546, 0.046);
          box(seat, cushion, x + 0.188 * k, 0.771, 0.19, 0.118, 0.549, 0.161, 0.051, 0.23);
        }
        for (let j = 0; j < 7; j++) box(seat, soft, x, 0.482, -0.224 + j * 0.057, 0.284, 0.042, 0.057, 0.016);
      }
      box(c, black, 0.326, 1.396, 0.146, 1.682, 0.072, 1.792, 0.024, -0.016);
      box(c, cloth, 0.326, 1.382, 0.18, 1.609, 0.124, 1.808, 0.038, -0.014);
      fitHeader(c, cloth, trim, rubber, black);
      for (let x of [-0.072, 0.769]) box(c, soft, x, 1.308, -0.465, 0.566, 0.045, 0.291, 0.021, 0.11);
      box(c, plastic, 0.344, 1.328, -0.489, 0.257, 0.069, 0.187, 0.016, -0.18);
      box(c, black, 0.344, 1.295, -0.449, 0.15, 0.011, 0.071, 4e-3, -0.18);
      for (let j = 0; j < 4; j++) box(c, trim, 0.293 + j * 0.036, 1.288, -0.451, 0.032, 0.014, 0.061, 3e-3, -0.18);
      box(c, rubber, 0.33, 0.275, -0.348, 1.63, 0.127, 1.466);
      box(c, soft, 0.32, 0.58, 0.681, 1.56, 0.505, 0.168, 0.03);
      for (const side of [-0.365, 1.05]) box(c, cloth, side, 1.064, 0.697, 0.16, 0.51, 0.19, 0.026, 0.13);
      box(c, soft, 0.32, 0.857, 0.635, 1.56, 0.07, 0.29, 0.031);
      const mirrorTarget = new T.WebGLRenderTarget(640, 208, { type: T.HalfFloatType });
      const back = new T.PerspectiveCamera(43, 640 / 208, 0.15, 75);
      const mirror = group(c, 0.326, 1.237, -0.638);
      const normal = V(driverAxisX, 1.083, 0.14).sub(mirror.position).normalize().add(V(0, -0.08, 1).normalize()).normalize();
      mirror.rotation.set(-Math.asin(normal.y), Math.atan2(normal.x, normal.z), 0, "YXZ");
      const cabinOutline = mirrorOutline(0);
      mirrorMould(mirror, rubber, "Rear mirror \u2022 tapered back", cabinOutline, [
        [-20, 77, 18],
        [-18, 109, 23],
        [-13, 129, 28],
        [-8, 136, 31],
        [-2, 139, 33],
        [6, 139.8, 33.7],
        [10, 139.6, 33.5],
        [12, 138.9, 33],
        [13, 137.6, 32.2],
        [13.5, 135.2, 30],
        [13.2, 133, 27.6],
        [11.3, 132.7, 27.3]
      ], true);
      mirrorMould(mirror, trim, "Rear mirror \u2022 glass retaining bead", cabinOutline, [
        [11, 137.7, 31.7],
        [13.35, 137.4, 31.5],
        [14, 136.8, 31.2],
        [14.2, 134, 28.5],
        [13.65, 133, 27.65],
        [11.65, 132.5, 27.4]
      ]);
      const rearMat = new T.MeshBasicMaterial({ map: mirrorTarget.texture, color: 12303806 });
      mirrorFace(mirror, rearMat, cabinOutline, 0.012, 0);
      const socket = group(c, glassCentre, 0.943, -1.077);
      socket.rotation.x = paneTilt;
      barrel(socket, black, 0, 0.529, paneZ + 3e-3, 0.023, 7e-3);
      barrel(socket, trim, 0, 0.529, paneZ + 0.01, 0.019, 0.013);
      const base = V(0, 0.529, paneZ + 0.016).applyQuaternion(socket.quaternion).add(socket.position);
      const tip = V(0, 5e-3, -0.023).applyQuaternion(mirror.quaternion).add(mirror.position);
      const stem = line3(c, [base.toArray(), [0.326, 1.303, -0.691], [0.326, 1.284, -0.669], tip.toArray()], 0.0115, trim, 20, 14);
      stem.name = "Interior mirror \u2022 stalk";
      piece(mirror, new T.SphereGeometry(0.016, 20, 12), rubber, 0, 5e-3, -0.023);
      box(mirror, black, 0, -0.033, -3e-3, 0.024, 9e-3, 0.017, 3e-3);
      box(mirror, trim, 0, -0.039, 1e-3, 0.03, 0.011, 0.016, 3e-3, -0.31);
      for (let i = -3; i <= 3; i++) box(mirror, rubber, 36e-4 * i, -0.04, 86e-4, 12e-4, 6e-3, 16e-4, 5e-4, -0.31);
      const doorPivots = [];
      for (const k of [-1, 1]) {
        const doorX = k < 0 ? -0.491 : 1.142;
        const pivot = group(c, doorX, 0.992, -0.984);
        pivot.name = k < 0 ? "Left mirror pillar pivot" : "Right mirror pillar pivot";
        const assembly = group(pivot, -doorX, -0.992, 0.984);
        doorPivots.push({ pivot, k, home: pivot.position.clone() });
        const m = group(assembly, doorX + k * 0.141, 1.012, -0.908);
        m.rotation.set(-0.019, k < 0 ? 0.224 : -0.339, -k * 0.016, "YXZ");
        mirrorFoot(c, assembly, k, black, rubber, trim);
        const contour2 = mirrorOutline(k);
        mirrorMould(m, trim, "Door mirror \u2022 moulded cap", contour2, [
          [-52, 39, 26, -18 * k, 1],
          [-48, 66, 40, -14 * k, 1],
          [-40, 84, 48, -10 * k, 1],
          [-25, 98, 55, -5 * k],
          [-7, 105, 58.8, -1.8 * k],
          [10, 108, 60.2],
          [21, 108.5, 60.6],
          [28, 108.2, 60.2],
          [31, 107.8, 59.7],
          [32, 106.4, 58.5]
        ], true);
        mirrorMould(m, rubber, "Door mirror \u2022 rolled surround", contour2, [
          [30, 107.2, 59.2],
          [31, 108.1, 60.1],
          [34, 108, 60.1],
          [42, 107.1, 59.6],
          [47, 106, 58.7],
          [50, 104.1, 56.9],
          [51.8, 101, 54],
          [52.1, 98.8, 51],
          [51.4, 97.3, 49.5],
          [48, 96, 48.1],
          [39, 95.4, 47.2],
          [34, 94, 46]
        ]);
        mirrorMould(m, black, "Door mirror \u2022 recessed seal", contour2, [
          [34, 95, 47.2],
          [47.6, 95.85, 47.6],
          [49.1, 94.5, 46],
          [49.55, 93.2, 44.6],
          [49.3, 92.4, 44.15],
          [46, 91.8, 43.7]
        ]);
        const panel = mirrorFace(m, new T.MeshBasicMaterial({ map: mirrorTarget.texture, color: 10468049 }), contour2, 0.0486, k);
        addMirrorWeather(T, m, panel, k, finish, lightUniforms);
      }
      const glassBase = group(c, 0, 0.943, -1.077);
      glassBase.rotation.x = paneTilt;
      const wipers = fitWipers(glassBase, box, barrel, black, trim, rubber, steel);
      const swing = hangFir(T, mirror, finish);
      const makeSun = (size) => {
        let a = new T.DirectionalLight(16777215, 1);
        a.castShadow = true;
        a.userData.fullShadowSize = size;
        const edge = detail.compactShadows ? 640 : size;
        a.shadow.mapSize.set(edge, edge);
        Object.assign(a.shadow.camera, { left: -1.32, right: 1.32, bottom: -1.25, top: 1.25, near: 0.1, far: 16 });
        a.shadow.normalBias = 15e-4;
        a.shadow.bias = -15e-5;
        a.shadow.radius = 2;
        a.target.position.set(0.13, 0.852, -0.52);
        room.add(a, a.target);
        return a;
      };
      const lampsInside = [makeSun(1024), makeSun(1024)];
      if (!endless) lampsInside.push(makeSun(768));
      const weakMaps = lampsInside.map(() => ({ valid: false, source: new T.Vector4(), key: new T.Vector4(), position: V() }));
      function refreshWeak(i, L, lp, key, state, phase) {
        const saved = weakMaps[i], age = state.t - saved.time;
        const behind = lp.z + state.s > 0;
        const weight = 1 - T.MathUtils.smoothstep(L.intensity, 0.015, behind ? 0.102 : 0.47);
        const limit = weight / 13;
        if (saved.valid && saved.lamp === lp && saved.source.equals(lp) && saved.nearest === key && saved.key.equals(key) && age > 0 && age < limit && state.t > saved.last && Math.abs(state.x - saved.x) < 1.9 && Math.abs(state.s - saved.s) < 1.9 && L.position.distanceToSquared(saved.position) < 0.035 && Math.abs(rim.rotation.z - saved.rim) < 0.085 && Math.abs(phase - saved.phase) < 0.048 && !state.crashAge && !state.polePower && state.shift < 0 && state.hbReach < 0.02) {
          saved.last = state.t;
          return false;
        }
        saved.valid = true;
        saved.lamp = lp;
        saved.nearest = key;
        saved.source.copy(lp);
        saved.key.copy(key);
        saved.position.copy(L.position);
        saved.last = saved.time = state.t;
        saved.x = state.x;
        saved.s = state.s;
        saved.rim = rim.rotation.z;
        saved.phase = phase;
        return true;
      }
      skipDarkCabinLights(T, c);
      const warm = new T.Color(16756581), cold = new T.Color(16185599);
      c.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = !o.userData.reflect && !o.material.transparent;
          o.receiveShadow = true;
        }
      });
      const gateX = (g2) => g2 === 1 || g2 === 2 ? -0.028 : g2 === 5 || g2 === -1 ? 0.028 : 0;
      const gateZ = (g2) => g2 === 0 ? 0 : g2 === 1 || g2 === 3 || g2 === 5 ? -0.023 : 0.023;
      const backAim = new T.Quaternion().setFromEuler(new T.Euler(-0.112, PI, 0, "YXZ"));
      const shellQ = new T.Quaternion(), toLocal = new T.Quaternion(), shellAxes = new T.Euler();
      const mirrorArm = V(0.35, 1.186, -0.663).sub(cockpitMassCentre);
      function poseDriver(state) {
        driverSeat.position.set(driverAxisX, 0.01 * driverCamera.y, -0.01 * driverCamera.forward);
        const { t, s, x, angle, sorted, body, gear, shift: progress } = state;
        const from = progress >= 0 ? state.fromGear ?? gear : gear, to = progress >= 0 ? state.nextGear ?? gear : gear;
        const smooth = T.MathUtils.smoothstep;
        const dx = mix(gateX(from), gateX(to), smooth(progress, 0.446, 0.554));
        const dz = gateZ(from) * (1 - smooth(progress, 0.33, 0.447)) + gateZ(to) * smooth(progress, 0.553, 0.67);
        shift.position.set(0.32 + dx, 0.662 - (dx * dx + dz * dz) / 0.3, -0.385 + dz);
        shift.rotation.set(Math.atan2(dz, 0.15), 0, -Math.atan2(dx, 0.15));
        const raised = state.hbLift;
        parkLever.rotation.x = 0.229 + 0.623 * raised;
        parkButton.position.z = -0.319 + 6e-3 * state.hbReach;
        parkTarget.set(0, 1e-3, -0.251).applyQuaternion(parkLever.quaternion).add(parkMount.position);
        rim.rotation.z = rimFromGrip(angle);
        moveHands(progress, angle, hub, shift.position, state, parkTarget, parkLever.rotation.x);
      }
      const setDepthBatches = phoneLayout ? null : buildCabinDepthBatches(c, lampsInside);
      function updateCar2(state, rear) {
        if (setDepthBatches) setDepthBatches(rear !== "full");
        const { t, s, x, sorted, body } = state;
        poseDriver(state);
        swing();
        instrumentUpdate(t, state.speed * 3.6, state.rpm);
        const phase = bladePhase(t);
        for (let i = 0; i < 2; i++) wipers[i].rotation.z = bladeRest + sweepAngle[i] * phase;
        shellQ.setFromEuler(shellAxes.set(state.roadPitch + state.bodyPitch, -body, state.roadRoll + state.bodyRoll, "YXZ"));
        toLocal.copy(shellQ).invert();
        for (let i = 0; i < lampsInside.length; i++) {
          const L = lampsInside[i], lp = sorted[i];
          const edge = detail.compactShadows ? 640 : L.userData.fullShadowSize;
          if (L.shadow.mapSize.x !== edge) {
            L.shadow.mapSize.set(edge, edge);
            L.shadow.map?.dispose();
            L.shadow.map = null;
            L.shadow.needsUpdate = true;
          }
          const throttle = i > 0 && detail.weakShadow && rear !== "full" && L.shadow.map && !L.shadow.needsUpdate;
          if (!throttle || lp.w < 0) weakMaps[i].valid = false;
          if (lp.w < 0) {
            L.intensity = 0;
            L.shadow.autoUpdate = !L.shadow.map;
            continue;
          }
          const local = V(lp.x - x, lp.y - 1 - state.roadY, lp.z + s).applyQuaternion(toLocal);
          const d = local.length();
          L.position.copy(local.normalize().multiplyScalar(5)).add(L.target.position);
          L.color.copy(lp.w >= 3 ? lanternColors[lp.w - 3] : lp.w === 2 ? roseLampColor : lp.w ? warm : cold);
          L.intensity = 312 / (d * d + 6) * (1 - T.MathUtils.smoothstep(d, 23, 37));
          if (detail.mobileDrive) L.intensity *= 1 - T.MathUtils.smoothstep(d, 28, 32);
          L.shadow.autoUpdate = L.intensity > 0 || !L.shadow.map;
          if (throttle) {
            if (L.intensity > 0 && L.intensity < lampsInside[0].intensity)
              L.shadow.autoUpdate = refreshWeak(i, L, lp, sorted[0], state, phase);
            else weakMaps[i].valid = false;
          }
        }
        if (rear) {
          back.quaternion.multiplyQuaternions(shellQ, backAim);
          back.position.copy(mirrorArm).applyQuaternion(shellQ);
          back.position.x += x;
          back.position.y += cockpitMassCentre.y + 0.217 + state.ht + state.roadY;
          back.position.z -= s;
          const fog = lightUniforms.fogLimit.value, samples = lightUniforms.fogSamples.value;
          const compact = rear !== "full" && detail.mirror;
          const far = compact ? 46 : 75;
          if (back.far !== far) {
            back.far = far;
            back.updateProjectionMatrix();
          }
          mirrorTarget.setSize(compact ? 320 : 640, compact ? 104 : 208);
          try {
            lightUniforms.fogLimit.value = compact ? 42 : 70;
            lightUniforms.fogSamples.value = compact ? 1 : samples;
            updRoad(t, s, back);
            cacheFog(back);
            renderer.setRenderTarget(mirrorTarget);
            if (rear === "full") renderer.render(world, back);
            else updForest.renderRear(renderer, back, compact);
          } finally {
            lightUniforms.fogLimit.value = fog;
            lightUniforms.fogSamples.value = samples;
          }
        }
      }
      updateCar2.pose = poseDriver;
      updateCar2.setMirrors = (cm, percent) => {
        const rise = cm * 0.01;
        for (const { pivot, k, home } of doorPivots) {
          pivot.position.set(home.x - k * (0.039 / 0.241) * rise, home.y + rise, home.z + 0.268 / 0.241 * rise);
          pivot.scale.setScalar(percent * 0.01);
        }
      };
      updateCar2.movingParts = [rim, ...moveHands.parts, parkLever, shift];
      updateCar2.step = swing.step;
      updateCar2.reset = () => {
        for (const entry of weakMaps) entry.valid = false;
        swing.reset();
      };
      updateCar2.checkpoint = swing.checkpoint;
      return updateCar2;
    }
    function buildCabinDepthBatches(root, lights) {
      const layer = 28, limit = 48, sources = [], bucket = /* @__PURE__ */ new Map();
      root.updateWorldMatrix(true, true);
      root.traverseVisible((o) => {
        if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || o.morphTargetInfluences || o.customDepthMaterial || o.layers.mask !== 1) return;
        const g = o.geometry, m = o.material, p = g.attributes.position;
        if (!m || Array.isArray(m) || !m.visible || m.wireframe || m.alphaTest || m.alphaToCoverage || m.displacementMap || m.transparent || m.clippingPlanes || m.shadowSide != null || !p || !(p.array instanceof Float32Array) || p.itemSize !== 3 || p.normalized || p.isInterleavedBufferAttribute || p.usage !== T.StaticDrawUsage || p.count > 4096 || g.drawRange.start || isFinite(g.drawRange.count) || o.matrixWorld.determinant() <= 0) return;
        if (!bucket.has(m.side)) bucket.set(m.side, []);
        bucket.get(m.side).push(o);
      });
      const group2 = new T.Group(), used = new Int16Array(8192), remap = new Uint32Array(4096);
      group2.name = "Cabin depth batches";
      group2.visible = false;
      for (const [side, list] of bucket) {
        for (let j = 0; j < list.length; j += limit) {
          const parts = list.slice(j, j + limit);
          if (parts.length < 3) continue;
          let vertices = 0, count = 0;
          for (const { geometry: g } of parts) {
            vertices += g.attributes.position.count;
            count += g.index ? g.index.count : g.attributes.position.count;
          }
          const xyz = new Float32Array(3 * vertices), part = new Uint8Array(vertices);
          const ids = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count);
          let base = 0, n = 0;
          for (let k = 0; k < parts.length; k++) {
            const g = parts[k].geometry, p = g.attributes.position, idx = g.index;
            const bits = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
            used.fill(-1);
            for (let v = 0; v < p.count; v++) {
              const i = 3 * v, x = bits[i], y = bits[i + 1], z = bits[i + 2];
              let hash = Math.imul(x, 131) ^ Math.imul(y, 65521) ^ Math.imul(z, 2654435761);
              hash = (hash ^ hash >>> 16) & used.length - 1;
              let prev;
              while ((prev = used[hash]) >= 0) {
                const a = 3 * prev;
                if (bits[a] === x && bits[a + 1] === y && bits[a + 2] === z) break;
                hash = hash + 1 & used.length - 1;
              }
              if (prev < 0) {
                used[hash] = v;
                xyz[3 * base] = p.array[i];
                xyz[3 * base + 1] = p.array[i + 1];
                xyz[3 * base + 2] = p.array[i + 2];
                part[base] = k;
                remap[v] = base++;
              } else remap[v] = remap[prev];
            }
            if (idx) for (let q = 0; q < idx.count; q++) ids[n++] = remap[idx.array[q]];
            else for (let q = 0; q < p.count; q++) ids[n++] = remap[q];
          }
          const geometry = new T.BufferGeometry();
          geometry.setAttribute("position", new T.BufferAttribute(xyz.slice(0, 3 * base), 3));
          geometry.setAttribute("cabinPart", new T.BufferAttribute(part.slice(0, base), 1));
          geometry.setIndex(new T.BufferAttribute(base < 65536 && ids.BYTES_PER_ELEMENT === 4 ? new Uint16Array(ids) : ids, 1));
          const matrices = new Float32Array(16 * limit), mv = new T.Matrix4();
          const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side }));
          mesh.castShadow = true;
          mesh.layers.set(layer);
          mesh.frustumCulled = false;
          mesh.customDepthMaterial = new T.ShaderMaterial({
            uniforms: { partView: { value: matrices } },
            vertexShader: `
         attribute float cabinPart;
         uniform mat4 partView[${limit}];
         void main(){
           vec4 mvPosition=partView[int(cabinPart)]*vec4(position,1.);
           gl_Position=projectionMatrix*mvPosition;
         }`,
            fragmentShader: "void main(){gl_FragColor=vec4(1.);}"
          });
          mesh.onBeforeShadow = (_renderer, _object, _camera2, shadowCamera) => {
            for (let p = 0; p < parts.length; p++) {
              mv.multiplyMatrices(shadowCamera.matrixWorldInverse, parts[p].matrixWorld);
              mv.toArray(matrices, p * 16);
            }
          };
          group2.add(mesh);
          sources.push(...parts);
        }
      }
      room.add(group2);
      for (const light of lights) light.shadow.camera.layers.enable(layer);
      return (enabled) => {
        if (group2.visible === enabled) return;
        for (const source of sources) source.castShadow = !enabled;
        group2.visible = enabled;
      };
    }
