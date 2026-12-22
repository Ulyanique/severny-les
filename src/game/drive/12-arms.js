// @module: руки водителя на руле (3D) (первую строку build.mjs срезает; исходник — legacy v93)
    function buildArms(THREE, cabin2, matLib) {
      const V2 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pi = Math.PI, tau = 2 * pi, { sin: sin2, cos: cos2, abs: abs2, pow: pow2, exp: exp2, max: max2, min: min2 } = Math, clamp2 = (t) => max2(0, min2(t, 1)), curve2 = (a, b, x) => {
        const u2 = clamp2((x - a) / (b - a));
        return u2 * u2 * (3 - 2 * u2);
      }, gauss = (x) => exp2(-x * x), powS = (x, d = 0.78) => Math.sign(x) * pow2(abs2(x), d);
      let seed = 93487;
      function noise() {
        seed = 1664525 * seed + 1013904223 >>> 0;
        return seed / 4294967296;
      }
      const texels = new Uint8Array(256 * 256 * 4), nrm = new Uint8Array(texels.length);
      const yarn = new Uint8Array(4096);
      for (let i = 0; i < 4096; i++) yarn[i] = Math.round(75 * noise() + 110);
      seed = 93487;
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        let i = (y * 256 + x) * 4, k = sin2((x + y) * pi / 2) * cos2((x - y) * pi / 4), a = yarn[(y >> 2 << 6) + (x >> 2)] - 147, b = sin2(tau * (x - y) / 8 + sin2(tau * (x + y) / 16)), h2 = 204 + 0.78 * a + 16 * k + 44 * (noise() - 0.5) + 9 * b;
        const dx = 0.5 * k + 0.011 * a, dy = 0.45 * b + 7e-3 * (yarn[((y + 6) % 256 >> 2 << 6) + ((x + 1) % 256 >> 2)] - 147), mag = 126 / Math.hypot(dx, dy, 1);
        nrm[i] = 128 + dx * mag;
        nrm[i + 1] = 128 + dy * mag;
        nrm[i + 2] = 128 + mag;
        nrm[i + 3] = 255;
        texels[i] = texels[i + 1] = texels[i + 2] = h2;
        texels[i + 3] = 255;
      }
      const weave = new THREE.DataTexture(texels, 256, 256);
      weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
      weave.magFilter = THREE.LinearFilter;
      weave.minFilter = THREE.LinearMipmapLinearFilter;
      weave.generateMipmaps = true;
      weave.anisotropy = 4;
      weave.needsUpdate = true;
      const knurl = new THREE.DataTexture(nrm, 256, 256);
      knurl.wrapS = knurl.wrapT = THREE.RepeatWrapping;
      knurl.magFilter = THREE.LinearFilter;
      knurl.minFilter = THREE.LinearMipmapLinearFilter;
      knurl.anisotropy = 4;
      knurl.generateMipmaps = true;
      knurl.needsUpdate = true;
      const fabric = (roughness, detail2) => new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: weave,
        normalMap: knurl,
        normalScale: new THREE.Vector2(detail2, detail2),
        roughness,
        metalness: 0
      });
      const gloveMat = fabric(0.72, 0.37), coatMat = fabric(0.7, 0.44);
      let verts = [], open = [], colors = [], uvs = [], index = [];
      function patch(m, n, surface, tone, flip = false, stretch = [2, 2], morph = false) {
        const base = verts.length / 3, col = new THREE.Color();
        for (let i = 0; i <= m; i++) {
          const u2 = i / m;
          for (let j = 0; j <= n; j++) {
            const v = j / n, a = surface(u2, v, 0), b = morph ? surface(u2, v, 1) : a;
            verts.push(a.x / 1e3, a.y / 1e3, a.z / 1e3);
            open.push(b.x / 1e3, b.y / 1e3, b.z / 1e3);
            const ink = typeof tone === "function" ? tone(u2, v) : tone;
            if (Array.isArray(ink)) col.setHex(ink[0]).multiplyScalar(ink[1]);
            else col.setHex(ink);
            colors.push(col.r, col.g, col.b);
            uvs.push(u2 * stretch[0], v * stretch[1]);
            if (i < m && j < n) {
              let k = base + i * (n + 1) + j, l = k + n + 1;
              if (flip) index.push(k, k + 1, l, l, k + 1, l + 1);
              else index.push(k, l, k + 1, l, l + 1, k + 1);
            }
          }
        }
      }
      function highGrip(x, y, z) {
        let f = curve2(0.01, 0.087, z), a = f * 1.04, c = cos2(a), s = sin2(a);
        return V2(
          0.013 + (x - 0.013) * c - (z - 0.016) * s,
          y + 0.024 * curve2(0.05, 0.101, z),
          0.016 + (z - 0.016) * c + (x - 0.013) * s + 7e-3 * f
        );
      }
      function finish(hasPose = false) {
        const g = new THREE.BufferGeometry(), attr = (a, m = 3) => new THREE.Float32BufferAttribute(a, m);
        g.setIndex(index);
        g.setAttribute("position", attr(verts));
        g.setAttribute("color", attr(colors));
        g.setAttribute("uv", attr(uvs, 2));
        g.computeVertexNormals();
        if (hasPose) {
          const shape = new THREE.BufferGeometry();
          shape.setIndex(g.index);
          shape.setAttribute("position", attr(open));
          shape.computeVertexNormals();
          const upper = new THREE.BufferGeometry(), top = new Float32Array(verts.length);
          for (let j = 0; j < verts.length; j += 3) highGrip(verts[j], verts[j + 1], verts[j + 2]).toArray(top, j);
          upper.setIndex(g.index);
          upper.setAttribute("position", attr(top));
          upper.computeVertexNormals();
          g.morphAttributes.position = [shape.attributes.position, upper.attributes.position];
          g.morphAttributes.normal = [shape.attributes.normal, upper.attributes.normal];
        }
        verts = [];
        open = [];
        colors = [];
        uvs = [];
        index = [];
        return g;
      }
      function sample(rows, t) {
        const z = clamp2(t) * (rows.length - 1), k = Math.min(Math.floor(z), rows.length - 2), b = z - k;
        const c = rows[k], d = rows[k + 1], a = rows[max2(k - 1, 0)], e2 = rows[min2(k + 2, rows.length - 1)];
        return c.map((q, i) => q + 0.5 * b * (d[i] - a[i] + b * (2 * a[i] - 5 * q + 4 * d[i] - e2[i] + b * (3 * (q - d[i]) + e2[i] - a[i]))));
      }
      const hand = [
        [1, -65, 111, 32, 1, 1, 0, 22, 21],
        [1, -56, 99, 32, 0, -1, 0, 22, 20],
        [2, -45, 85, 32, 0, -2, 0, 21, 19],
        [4, -35, 72, 31, 0, -4, 0, 21, 22],
        [4, -25, 59, 33, 0, -5, -1, 25, 20],
        [4, -15, 47, 32, 0, -5, -2, 30, 19],
        [5, -6, 37, 31, 0, -5, -4, 37, 15],
        [11, 0, 27, 25, 0, -7, -5, 42, 11],
        [19, 1, 17, 15, 0, -7, -2, 42, 5],
        [22, 1, 10, 11, 0, -4, -2, 39, 2],
        [25, 1, 7, 7, 0, -2, -2, 34, 2],
        [26, 1, 5, 0.15, 0, 0, 0, 0.3, 0]
      ];
      function back(u2, v, lift = 0) {
        const p = sample(hand, u2), theta = tau * v, X = powS(cos2(theta), 0.78), Y = powS(sin2(theta), 0.78), fold = 1 + 0.033 * gauss((u2 - 0.255) / 0.108) * sin2(124 * u2 + 2.7 * X + sin2(5 * theta)) + 0.018 * gauss((u2 - 0.56) / 0.15) * sin2(24 * u2 + 4 * theta) + 0.024 * gauss((u2 - 0.73) / 0.14) * cos2(12 * Y);
        let r = fold + lift / 27;
        return V2(p[0] + r * (X * p[3] + Y * p[6]), p[1] + (curve2(0.065, 0.7, u2) * 14 - 9) + r * (X * p[4] + Y * p[7]), p[2] + r * (X * p[5] + Y * p[8]));
      }
      patch(48, 40, (u2, v) => back(u2, v), (u2, v) => {
        const trim = 0.353 + 0.041 * sin2(tau * v + 0.4), wrap = 0.19 + 0.02 * cos2(tau * v);
        let shade = u2 < wrap ? 2105638 : u2 < trim ? 1579293 : v > 0.48 && v < 0.92 ? 1381914 : u2 > 0.715 ? 2171687 : 3421498;
        return [shade, 0.71 + 0.24 * sin2(u2 * pi) + 0.08 * cos2(4 * pi * v)];
      }, false, [1.15, 2]);
      function stripe(pts, width, color, lift = 0.52, steps = 10) {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], dx = (b[0] - a[0]) * 159, dy = (b[1] - a[1]) * 178, r = width / Math.max(1e-3, Math.hypot(dx, dy));
          patch(steps, 3, (u2, v) => {
            let t = u2 * (1 + 0.58 * r) - 0.29 * r, z = (v - 0.5) * r;
            return back(a[0] + (b[0] - a[0]) * t - z * dy / 159, a[1] + (b[1] - a[1]) * t + z * dx / 178, lift + 0.28 * sin2(pi * v));
          }, color, false, [0.33, 0.06]);
        }
      }
      const ivory = 15722972, putty = 13025718;
      stripe([[0.105, -0.075], [0.111, 0.178], [0.145, 0.211], [0.148, 0.32]], 3.8, ivory, 0.82, 20);
      stripe([[0.175, -0.06], [0.173, 0.25], [0.192, 0.38]], 1, 5461079, 0.7, 24);
      stripe([[0.372, -0.09], [0.374, 0.087], [0.409, 0.158], [0.407, 0.303], [0.375, 0.388]], 2.8, ivory, 0.56, 19);
      stripe([[0.645, -0.037], [0.651, 0.1], [0.641, 0.156], [0.655, 0.258], [0.647, 0.413]], 1.5, putty, 0.8, 20);
      stripe([[0.731, 0.057], [0.749, 0.171], [0.75, 0.243], [0.721, 0.379]], 0.96, putty, 0.85, 16);
      stripe([[0.412, 0.324], [0.555, 0.355], [0.645, 0.388]], 1, 9605520);
      for (let i = 0; i < 18; i++) {
        let u2 = 0.426 + 0.014 * i;
        stripe([[u2, 0.325 + (u2 - 0.426) * 0.24], [u2 + 8e-3, 0.327 + (u2 - 0.426) * 0.24]], 0.56, 8749691, 0.77, 2);
      }
      patch(12, 48, (u2, v) => {
        let f = (v - 0.5) * 0.8 + 0.27;
        return back(
          0.145 + u2 * 0.124 + 0.014 * sin2(tau * f + 0.7),
          f,
          0.45 + 1.6 * curve2(0, 0.1, u2) * curve2(1, 0.9, u2) + 0.21 * cos2(14 * pi * u2)
        );
      }, (u2, v) => [u2 < 0.1 || u2 > 0.9 ? 1052950 : 2105638, 1 + 0.145 * cos2(14 * pi * u2)], false, [0.42, 1.3]);
      stripe([[0.225, 0.083], [0.224, 0.109], [0.204, 0.12], [0.197, 0.215], [0.197, 0.299]], 3.8, ivory, 3, 14);
      stripe([[0.249, 0.108], [0.241, 0.207], [0.242, 0.326]], 0.79, 6579296, 3, 17);
      for (let i = 0; i < 17; i++) {
        let v = 0.094 + i * 0.018;
        stripe([[0.178, v], [0.178, v + 7e-3]], 0.78, 6644839, 2.65, 2);
      }
      for (const yy of [0.27, 0.293, 0.311]) {
        stripe([[yy, 0.015], [yy + 0.012, 0.097], [yy, 0.19], [yy + 0.015, 0.27], [yy + 6e-3, 0.385]], 2.25, 1710879, 0.75, 9);
      }
      stripe([[0.729, 0.166], [0.765, 0.204], [0.787, 0.284], [0.824, 0.324]], 1.62, putty, 0.86);
      const mark = [[0.452, 0.205], [0.538, 0.173], [0.575, 0.066], [0.581, 0.165], [0.673, 0.22], [0.56, 0.216], [0.516, 0.264], [0.513, 0.212], [0.452, 0.205]];
      stripe(mark.map(([u2, v]) => [0.519 + 0.9 * (u2 - 0.544), 0.246 + 1.2 * (v - 0.183)]), 2.65, ivory, 1.32, 12);
      stripe([[0.444, 0.207], [0.488, 0.153], [0.514, 0.089]], 1.9, putty, 1.16);
      stripe([[0.424, 0.168], [0.468, 0.136]], 1.8, putty, 1.16);
      function finger(closed, released, isThumb, ordinal) {
        const ring = (u2, v, o) => {
          const rows = o ? released : closed, p = sample(rows, u2), a = sample(rows, u2 - 2e-3), b = sample(rows, u2 + 2e-3), t = V2(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = V2().crossVectors(t, isThumb ? V2(-1, 0, 0) : V2(0, 1, 0)).normalize(), y = V2().crossVectors(x, t), q = tau * v, f = 1 - 0.056 * gauss((u2 - 0.33) / 0.07) * cos2(130 * u2 + q) - 0.055 * gauss((u2 - 0.62) / 0.074) * cos2(140 * u2 - q), r = p[3] * f;
          return V2(p[0], p[1], p[2]).addScaledVector(x, powS(cos2(q), 0.91) * r * 1.03).addScaledVector(y, powS(sin2(q), 0.91) * r);
        };
        patch(29, 18, ring, (u2, v) => [
          v > 0.51 && v < 0.83 ? 2368809 : isThumb ? 3289652 : 2763568,
          (0.87 + 0.12 * cos2(tau * v)) * (1 - 0.23 * gauss((u2 - 0.326) / 0.028) - 0.33 * gauss((u2 - 0.612) / 0.025))
        ], false, [0.83, 0.56], true);
        for (const angle of isThumb ? [0.105, 0.69] : [0.16, 0.83]) {
          patch(24, 2, (u2, v, o) => {
            let s = 0.16 + 0.72 * u2, w2 = angle + 0.015 * (v - 0.5);
            const p = ring(s, w2, o), c = sample(o ? released : closed, s);
            return p.lerp(V2(c[0], c[1], c[2]), -0.046);
          }, ordinal === 0 && angle === 0.16 ? putty : isThumb ? 8684166 : 5526608, false, [0.61, 0.01], true);
        }
      }
      [32, 11, -10, -29].forEach((y, i) => {
        const d = -y * y / 356, r = [10.9, 11.3, 10.45, 9.3][i], k = [0, 2, -1, -7][i], l = i * 0.65;
        const base = [13 + d, y, 27 + l, 11.5], joint = [24 + d, y, 16 + l, r * 1.05];
        finger(
          [
            base,
            joint,
            [28 + d, y, 4, r],
            [27 + d, y, -10, r * 0.97],
            [19 + d, y, -21 - k * 0.24, r],
            [6 + d - k, y, -27, r * 0.93],
            [-7 + d - k, y + 1, -25, r * 0.87],
            [-13 + d - k, y + 1, -22, r * 0.65],
            [-16 + d - k, y + 1, -19, 0.3]
          ],
          [
            base,
            [26 + d, y, 18 + l, r * 1.05],
            [37 + d, y * 1.037, 8 + l, r],
            [47 + d, y * 1.08, -1 + l, r * 0.98],
            [53 + d, y * 1.097, -13 + l, r],
            [54 + d, y * 1.12, -26 - k, r * 0.93],
            [50 + d, y * 1.15, -37 - k, r * 0.87],
            [46 + d, y * 1.15, -43 - k, r * 0.63],
            [42 + d, y * 1.15, -45 - k, 0.3]
          ],
          false,
          i
        );
      });
      const heel = [-5, -24, 57, 15], root = [-13, -8, 46, 16.9];
      finger(
        [heel, root, [-20, 8, 32, 16.9], [-26, 21, 24, 15.4], [-32, 32, 16, 14], [-36, 41, 9, 13.2], [-37, 47, 3, 10], [-37, 50, -2, 0.4]],
        [heel, root, [-27, 4, 38, 15.6], [-37, 18, 32, 14], [-44, 32, 25, 12.7], [-48, 45, 19, 12], [-48, 51, 17, 9], [-48, 55, 15, 0.4]],
        true,
        4
      );
      const glove = finish(true);
      function sleevePattern(side) {
        const folds = [];
        for (let i = 0; i < 8; i++) {
          const length = 49 + 41 * i + noise() * 12;
          folds.push([length, 12 + 24 * noise(), (i % 2 ? 1 : -1) * side * (0.29 + noise() * 0.78), 5 + noise() * 6, 4.5 + noise() * 5]);
        }
        function coat(u2, v, out = 0, paint = false) {
          const theta = tau * v, z = 430 * u2, arm = curve2(9, 43, z), bicep = curve2(32, 240, z);
          let r = 35 + arm * 10 + bicep * 11 + 2.6 * sin2(3 * theta + 0.021 * z) * arm;
          let wrinkle = 0;
          for (let i = 0; i < folds.length; i++) {
            const [dist, slant, axis, breadth, depth] = folds[i], th = theta + axis;
            const w2 = (z - dist - slant * sin2(th) - 4 * sin2(3 * theta + axis)) / breadth;
            wrinkle += depth * (0.43 + 0.49 * cos2(th - 1.6 * i)) * (gauss(w2 + 0.98) - 1.4 * gauss(w2) + 0.5 * gauss(w2 - 1.33));
          }
          wrinkle = arm * (wrinkle + 1.3 * sin2(7 * theta + 0.048 * z) + 1.4 * cos2(11 * theta - 0.024 * z) + 1.1 * sin2(3 * theta - 0.15 * z) + 0.61 * sin2(8 * theta + 0.27 * z) + 0.63 * sin2(5 * theta - 0.23 * z));
          const seam = abs2(sin2(theta - 0.14 - 0.2 * sin2(3 * u2)));
          r += wrinkle + 1.9 * gauss((z - 5) / 2.4) - 1.8 * gauss((z - 15) / 1.8) + 2.4 * gauss((z - 23) / 2.6) - 2.95 * gauss(seam / 0.052) + 1.4 * gauss((seam - 0.071) / 0.023) + out;
          if (paint) return [
            z < 19 ? 1644828 : seam < 0.048 ? 1052949 : 1710878,
            (0.91 + 0.026 * wrinkle + 0.065 * cos2(5 * theta + side)) * (0.62 + 0.38 * curve2(0, 34, z))
          ];
          return V2(r * cos2(theta), r * sin2(theta) * 0.96, z);
        }
        patch(103, 48, (u2, v) => coat(u2, v), (u2, v) => coat(u2, v, 0, true), true, [4, 3.8]);
        patch(3, 48, (u2, v) => coat(0, v, -15 * (1 - u2)), 1184277, true);
        for (let j = 0; j < 2; j++) {
          patch(
            65,
            2,
            (u2, v) => coat(u2, 0.5 * j + (0.24 + 0.2 * sin2(3 * u2) + 0.011 * (v - 0.5)) / tau, 0.62),
            (u2) => u2 < 0.07 ? 1316121 : 3750462,
            true,
            [3, 0.06]
          );
        }
        return finish();
      }
      const arms = [-1, 1].map((side) => {
        const hand2 = new THREE.Mesh(glove, gloveMat), jacket = new THREE.Mesh(sleevePattern(side), coatMat);
        hand2.name = (side > 0 ? "Right" : "Left") + " glove";
        jacket.name = (side > 0 ? "Right" : "Left") + " jacket sleeve";
        hand2.scale.x = side;
        cabin2.add(hand2, jacket);
        return { hand: hand2, jacket, side };
      });
      const raisedWrist = highGrip(1e-3, -0.06, 0.095), wheelAxis = V2(0, 0, 1), wrist = V2(), shoulder = V2(), delta = V2(), hinge = V2(), point = V2(), e = V2(), dir = V2(), qx = new THREE.Quaternion(), gearQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.22, 0.04, 0.18, "YXZ"));
      const leverQ = new THREE.Quaternion(), leverAxes = new THREE.Euler();
      function updateArms(progress, angle, hub, knob, state, brakeHandle, leverAngle) {
        const motion = state.gripMotion, reach = state.hbReach;
        leverQ.setFromEuler(leverAxes.set(leverAngle - pi * 0.5, -0.33, 0.06, "XYZ"));
        const change = curve2(0, 0.33, progress) * (1 - curve2(0.67, 1, progress));
        for (const { hand: hand2, jacket, side } of arms) {
          const pose = gripPose(angle, side, motion);
          const oneHand = side < 0 ? curve2(0, 1, state.leftHold ?? max2(reach, change)) : 0;
          const turn = pose.pitch + (state.leftGrip - pose.pitch) * oneHand;
          const release = pose.release * (1 - oneHand);
          const theta = turn * side, sh = side > 0 ? change : 0, flight = 4 * sh * (1 - sh);
          const reachR = side > 0 ? reach : 0, pass = 4 * reachR * (1 - reachR);
          const grip = 0.178 + 0.022 * release;
          hand2.position.set(side * grip * cos2(theta), side * grip * sin2(theta), 0.044 * release);
          hand2.position.applyQuaternion(hub.quaternion).add(hub.position);
          qx.setFromAxisAngle(wheelAxis, theta);
          hand2.quaternion.copy(hub.quaternion).multiply(qx);
          if (sh > 0) {
            point.copy(knob);
            point.y += 0.021;
            hand2.position.lerp(point, sh);
            hand2.position.z += 0.058 * flight;
            hand2.position.y += 0.032 * flight;
            hand2.position.x += 0.014 * flight;
            hand2.quaternion.slerp(gearQ, sh);
          }
          if (reachR > 0) {
            hand2.position.lerp(brakeHandle, reachR);
            hand2.position.z += 0.049 * pass;
            hand2.position.y += 0.045 * pass;
            hand2.position.x += 0.048 * pass;
            hand2.quaternion.slerp(leverQ, reachR);
          }
          const feed = angle * side < 0 ? 0.17 * motion * curve2(0.6, 1.2, -side * angle) * (1 - curve2(2.24, 2.8, -side * angle)) * (1 - oneHand) : 0;
          hand2.morphTargetInfluences[0] = min2(1, ((0.89 * release + feed) * (1 - sh) + 0.94 * flight + 0.13 * sh) * (1 - reachR) + 0.91 * pass);
          const flex = curve2(0.13, 1.71, turn) * (1 - sh) * (1 - reachR);
          hand2.morphTargetInfluences[1] = flex;
          wrist.set(1e-3, -0.06, 0.095).lerp(raisedWrist, flex);
          wrist.x *= side;
          wrist.applyQuaternion(hand2.quaternion).add(hand2.position);
          shoulder.set(hub.position.x + side * 0.215, 0.868 + 0.01 * driverCamera.y, 0.035 - 0.01 * driverCamera.forward);
          delta.subVectors(shoulder, wrist);
          const d = max2(0.012, delta.length()), lower = 0.296, upper = 0.309, along = (d * d + lower * lower - upper * upper) / (2 * d), bend = Math.sqrt(max2(2e-4, lower * lower - along * along));
          delta.multiplyScalar(1 / d);
          const tucked = curve2(0, 9, driverCamera.forward) * (0.46 + 0.54 * curve2(-3, 7, driverCamera.y));
          hinge.set(side < 0 ? -0.165 + 0.065 * tucked : 0.28, -1, 0.19);
          hinge.addScaledVector(delta, -hinge.dot(delta)).normalize();
          e.copy(wrist).addScaledVector(delta, along).addScaledVector(hinge, bend);
          dir.subVectors(e, wrist).normalize();
          jacket.position.copy(wrist).addScaledVector(dir, -9e-3);
          jacket.quaternion.setFromUnitVectors(wheelAxis, dir);
        }
      }
      updateArms.parts = arms.flatMap(({ hand: hand2, jacket }) => [hand2, jacket]);
      return updateArms;
    }
