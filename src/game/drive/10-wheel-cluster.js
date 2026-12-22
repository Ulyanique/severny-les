// @module: колесо BMW и цифровая приборная панель (первую строку build.mjs срезает; исходник — legacy v93)
    function buildWheel(THREE, hub) {
      const root = new THREE.Group();
      root.name = "BMW \u2022 leather steering wheel";
      hub.add(root);
      const TAU = 2 * Math.PI, sin2 = Math.sin, cos2 = Math.cos, sq = (x) => x * x;
      const R = 0.178, r = 0.018, round = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
      const V2 = (...a) => new THREE.Vector3(...a);
      let seed = 81432;
      const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      function grain() {
        const N = 256, m = 32, cell = N / m;
        const points = Array.from({ length: m * m }, () => [random(), random(), random()]);
        const relief = new Float32Array(N * N);
        const normals = new Uint8Array(N * N * 4), gloss = new Uint8Array(N * N * 4);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const u2 = x / cell + 0.085 * sin2(0.32 * y) + 0.05 * cos2(0.61 * x);
          const v = y / cell + 0.071 * cos2(0.52 * x);
          let nearest = 100, next = 100, tone = 0;
          for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
            for (let i = Math.floor(u2) - 1; i <= Math.floor(u2) + 1; i++) {
              const [sx, sy, s] = points[(j + m) % m * m + (i + m) % m];
              const d = sq(i + sx - u2) + sq(j + sy - v);
              if (d < nearest) {
                next = nearest;
                nearest = d;
                tone = s;
              } else if (d < next) next = d;
            }
          }
          const plateau = Math.min(1, 2.4 * (Math.sqrt(next) - Math.sqrt(nearest)));
          const h2 = plateau * 0.56 + tone * 0.31 + random() * 0.13;
          relief[y * N + x] = h2;
          const t = 255 - Math.round(46 * h2);
          gloss.set([t, t, t, 255], (y * N + x) * 4);
        }
        const H = (x, y) => relief[(y + N) % N * N + (x + N) % N];
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const dx = (H(x - 1, y) - H(x + 1, y)) * 0.62, dy = (H(x, y - 1) - H(x, y + 1)) * 0.62;
          const f = 127 / Math.hypot(dx, dy, 1);
          normals.set([128 + f * dx, 128 + f * dy, 128 + f, 255], (y * N + x) * 4);
        }
        function make(buf) {
          let t = new THREE.DataTexture(buf, N, N, THREE.RGBAFormat);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.generateMipmaps = true;
          t.magFilter = THREE.LinearFilter;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.anisotropy = 4;
          t.needsUpdate = true;
          return t;
        }
        return [make(normals), make(gloss)];
      }
      const [normalMap, roughnessMap] = grain();
      const mat = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
      const leather = (color, roughness, relief) => mat(color, roughness, 0.025, {
        normalMap,
        roughnessMap,
        normalScale: new THREE.Vector2(relief, relief),
        envMapIntensity: 0.7
      });
      const grip = leather(1513241, 0.39, 0.62), pad = leather(2368293, 0.55, 1.05);
      const spoke = leather(1907999, 0.49, 0.95), vinyl = leather(1513242, 0.54, 0.67);
      const rubber = mat(526345, 0.82), thread = mat(4999494, 0.68), blackChrome = mat(3618876, 0.26, 0.56);
      const bright = mat(12172995, 0.23, 0.74, { envMapIntensity: 1.04 });
      const add = (g, m, name) => {
        const mesh = new THREE.Mesh(g, m);
        mesh.name = name;
        root.add(mesh);
        return mesh;
      };
      function grid(n, k, compute, m, name, wrapU = false, wrapV = false) {
        const p = [], uv = [], tri = [];
        for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) {
          const [x, y, z, u2, v] = compute(i / n, j / k, i, j);
          p.push(x, y, z);
          uv.push(u2, v);
          if (i < n && j < k) {
            const a = j * (n + 1) + i, b = a + n + 1;
            tri.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(tri);
        g.computeVertexNormals();
        function weldNormals(i, j) {
          const attr = g.attributes.normal, a = V2().fromBufferAttribute(attr, i), b = V2().fromBufferAttribute(attr, j);
          a.add(b).normalize();
          attr.setXYZ(i, a.x, a.y, a.z);
          attr.setXYZ(j, a.x, a.y, a.z);
        }
        if (wrapU) for (let j = 0; j <= k; j++) weldNormals(j * (n + 1), j * (n + 1) + n);
        if (wrapV) for (let i = 0; i <= n; i++) weldNormals(i, k * (n + 1) + i);
        return add(g, m, name);
      }
      function turned(profile, m, name, planar = false) {
        let d = [0];
        for (let i = 1; i < profile.length; i++) d.push(d[i - 1] + Math.hypot(
          profile[i][0] - profile[i - 1][0],
          profile[i][1] - profile[i - 1][1]
        ));
        return grid(96, profile.length - 1, (u2, v, i, j) => {
          const [radius, z] = profile[j], x = cos2(TAU * u2) * radius, y = sin2(TAU * u2) * radius;
          return [x * 1e-3, y * 1e-3, z * 1e-3, planar ? x / 47 : u2 * 10, planar ? y / 47 : d[j] / 47];
        }, m, name, true);
      }
      function ring(radius, width, z, m, name) {
        const mesh = add(new THREE.TorusGeometry(radius * 1e-3, width * 1e-3, 10, 96), m, name);
        mesh.position.z = z * 1e-3;
        return mesh;
      }
      const joinAngles = [0.32, Math.PI - 0.32, Math.PI + 0.27, TAU - 0.27, Math.PI * 1.5 - 0.22, Math.PI * 1.5 + 0.22];
      const distance = (a, b) => Math.abs(Math.atan2(sin2(a - b), cos2(a - b)));
      function rimCoords(a, b, offset = 0) {
        const extra = 38e-4 * Math.exp(-sq((Math.abs(cos2(a)) - 0.937) / 0.044)) * Math.max(0, sin2(a) * 3);
        const inner = Math.max(0, -cos2(b));
        let groove = 63e-5 * Math.exp(-sq(distance(b, Math.PI - 0.32) / 0.062));
        for (const angle of joinAngles) groove += 48e-5 * Math.exp(-sq(distance(a, angle) / 7e-3));
        const thickness = r + offset - groove;
        const d = R + round(cos2(b), 0.96) * (thickness + inner * extra);
        const z = round(sin2(b), 0.95) * (thickness * 0.956 + extra * 0.31);
        return [d * cos2(a), d * sin2(a), z];
      }
      grid(320, 40, (u2, v) => [...rimCoords(u2 * TAU, v * TAU), u2 * 27, v * 3], grip, "Hand-finished rim", true, true);
      const seamData = [], seamNormals = [], seamFaces = [];
      function cord(samples, radius) {
        const curve2 = new THREE.CatmullRomCurve3(samples);
        const geo = new THREE.TubeGeometry(curve2, Math.max(3, samples.length - 1), radius, 5, false);
        const offset = seamData.length / 3;
        seamData.push(...geo.attributes.position.array);
        seamNormals.push(...geo.attributes.normal.array);
        for (const i of geo.index.array) seamFaces.push(i + offset);
        geo.dispose();
      }
      function finishCords(material, name) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(seamData, 3));
        geo.setAttribute("normal", new THREE.Float32BufferAttribute(seamNormals, 3));
        geo.setIndex(seamFaces.slice());
        add(geo, material, name);
        seamData.length = seamNormals.length = seamFaces.length = 0;
      }
      const run = (n, fn) => Array.from({ length: n + 1 }, (_, i) => V2(...fn(i / n)));
      for (const a of joinAngles) cord(run(31, (t) => rimCoords(a, t * TAU, 26e-5)), 46e-5);
      cord(run(256, (t) => rimCoords(t * TAU, Math.PI - 0.32, 53e-5)), 55e-5);
      finishCords(rubber, "Recessed leather panel seams");
      for (let i = 0; i < 164; i++) {
        const a = TAU * i / 164;
        if (joinAngles.some((x) => distance(a, x) < 0.022)) continue;
        for (let side of [-1, 1]) {
          cord(run(3, (t) => rimCoords(a + 0.026 * t, Math.PI - 0.32 + side * (0.14 - 0.12 * t), 46e-5 + 12e-5 * sin2(Math.PI * t))), 32e-5);
        }
      }
      finishCords(thread, "Cross stitches on inner rim");
      turned([[32, -86], [40, -84], [42, -80], [42, -53], [50, -50], [52, -35], [50, -28]], rubber, "Steering boss");
      turned([[45, -56], [52, -53], [56, -47], [65, -41], [71, -31], [73, -21], [73, -15], [69, -11], [51, -9]], vinyl, "Horn bucket");
      ring(71.1, 1.2, -17, rubber, "Horn return gap");
      function arm(angle, bottom) {
        const lens = bottom ? [
          [39, 0, -15, 49, 21],
          [59, 0, -16, 39, 20],
          [72, 0, -17, 32, 18],
          [85, 0, -17, 26, 17],
          [100, 0, -16, 23, 16],
          [114, 0, -13, 21, 15],
          [120, 0, -11, 20.5, 15],
          [130, 0, -9, 20, 15],
          [141, 0, -6, 20, 15],
          [151, 0, -4, 22, 15],
          [159, 0, -2, 26, 14.4],
          [165, 0, -1, 30, 13],
          [171, 0, 0, 33, 11.8]
        ] : [
          [38, 0, -17, 43, 22],
          [51, 0, -16, 37, 22],
          [64, 0, -16, 32, 21],
          [76, 0, -15, 29, 20],
          [83, 0, -14, 27.3, 19],
          [91, 0, -13, 26.5, 18.3],
          [109, 0, -10, 25, 17.1],
          [128, 0, -7, 23.5, 16.3],
          [141, 0, -5, 22, 15.2],
          [152, 0, -3, 22.4, 14.8],
          [160, 0, -1.7, 25, 14.2],
          [165, 0, -1, 29, 13],
          [171, 0, 0, 33, 11.4]
        ];
        const gap = bottom ? 122 : 84;
        const frame = (x, b, e = 0) => {
          let k = 1;
          while (k < lens.length - 1 && lens[k][0] < x) k++;
          const l = lens[k - 1], r2 = lens[k], f = (x - l[0]) / (r2[0] - l[0]);
          const [, off, depth, w2, h2] = l.map((v, i) => v + (r2[i] - v) * f);
          const y = off + round(cos2(b), 0.69) * (w2 + e);
          const z = depth - round(sin2(b), 0.69) * (h2 + e);
          return [(x * cos2(angle) - y * sin2(angle)) * 1e-3, (x * sin2(angle) + y * cos2(angle)) * 1e-3, z * 1e-3];
        };
        const part = (x1, x2, m, name, extra) => {
          const knots = [x1, ...lens.map((l) => l[0]).filter((x) => x > x1 && x < x2), x2];
          grid(knots.length - 1, 36, (u2, v, i, j) => {
            const x = knots[i], bevel = i === 0 || i === knots.length - 1 ? -0.7 : 0;
            return [...frame(x, v * TAU, extra + bevel), x / 39, v * 4];
          }, m, name, false, true);
        };
        part(39, gap - 1.6, pad, "Padded horn wing", 0.6);
        part(gap - 1.6, gap + 1.6, rubber, "Inset switch gap", -0.35);
        part(gap + 1.6, 171, spoke, "Spoke collar", 0);
        const trim = (x1, x2, m, e) => {
          grid(4, 36, (u2, v) => [...frame(x1 + (x2 - x1) * u2, v * TAU, e + 0.4 * sin2(u2 * Math.PI)), u2, v], m, "Trim", false, true);
        };
        trim(gap - 2.9, gap - 1.2, blackChrome, 0.22);
        if (bottom) trim(gap + 1.1, gap + 3.1, bright, 0.14);
        trim(146, 147.2, rubber, -0.12);
      }
      arm(0.122, false);
      arm(Math.PI - 0.122, false);
      arm(-Math.PI / 2, true);
      turned([[55, -33], [63, -31], [69, -24], [71, -15], [70.7, -9], [69, -6], [65, -3], [62, -2], [57, -1]], spoke, "Horn rim");
      ring(61.5, 0.85, -2.1, rubber, "Horn rim reveal");
      turned([
        [57, -6],
        [60, -3],
        [60.8, -1],
        [60.4, 0.85],
        [58.2, 2.3],
        [55, 3.8],
        [47, 5.1],
        [36, 6.45],
        [30, 6.7],
        [27.2, 6.3],
        [25, 5.3],
        [23.9, 4.4],
        [23, 4.2],
        [21.5, 4.2],
        [20, 5]
      ], pad, "Embossed horn pad", true);
      turned([[22.5, 3.6], [23.1, 4], [23.4, 4.7], [23.25, 5.7], [22.7, 6.4], [21.6, 6.7], [20.7, 6.6]], blackChrome, "Roundel recess");
      ring(21.3, 0.73, 6.7, bright, "Polished roundel bezel");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const c = canvas.getContext("2d");
      c.translate(256, 256);
      c.fillStyle = "#07090c";
      c.fillRect(-256, -256, 512, 512);
      function circle(rad, stroke, width) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.beginPath();
        c.arc(0, 0, rad, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? "#f1f3f5" : "#1675c5";
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 151, i * TAU / 4, (i + 1) * TAU / 4);
        c.closePath();
        c.fill();
      }
      c.strokeStyle = "#c9ccd0";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-151, 0);
      c.lineTo(151, 0);
      c.moveTo(0, -151);
      c.lineTo(0, 151);
      c.stroke();
      circle(153, "#d7d9de", 5);
      circle(247, "#a3abb0", 3);
      circle(251, "#fafbfc", 3);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "900 88px Arial, sans-serif";
      c.fillStyle = "#f8f8fa";
      for (let j = 0; j < 3; j++) {
        c.save();
        c.rotate((j - 1) * 0.86);
        c.translate(0, -196);
        c.scale(1.05, 0.95);
        c.fillText("BMW"[j], 0, 0);
        c.restore();
      }
      const badge = new THREE.CanvasTexture(canvas);
      badge.colorSpace = THREE.SRGBColorSpace;
      badge.anisotropy = 4;
      const enamel = new THREE.MeshPhysicalMaterial({
        map: badge,
        roughness: 0.27,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.74
      });
      grid(96, 8, (u2, v) => {
        const radius = 1 - v, x = radius * cos2(u2 * TAU), y = radius * sin2(u2 * TAU);
        return [0.0212 * x, 0.0212 * y, 69e-4 + 135e-5 * (1 - radius * radius), 0.5 + x * 0.5, 0.5 + y * 0.5];
      }, enamel, "BMW enamel roundel", true);
      return root;
    }
    function buildCluster(THREE, cluster) {
      const scale = 7, tau = Math.PI * 2, deg = Math.PI / 180;
      const frame = new THREE.Group();
      frame.scale.set(1e-3, 1e-3, 42e-5);
      frame.name = "Analogue instruments";
      cluster.add(frame);
      function paint(w2, h2, ratio = scale) {
        const c = document.createElement("canvas");
        c.width = w2 * ratio;
        c.height = h2 * ratio;
        const g2 = c.getContext("2d");
        g2.setTransform(ratio, 0, 0, ratio, c.width / 2, c.height / 2);
        return g2;
      }
      function map(ctx) {
        const tex = new THREE.CanvasTexture(ctx.canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
      }
      const main = paint(324, 134);
      let g = main;
      const hot = "#ff9f66", orange = "#ff804a", small = "#dc693c", red = "#ff3920";
      function rect(x, y, w2, h2, c) {
        g.fillStyle = c;
        g.fillRect(x, y, w2, h2);
      }
      function disk(x, y, r, c) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, tau);
        g.fill();
      }
      function grad(x, y, r, stops) {
        const q = g.createRadialGradient(x, y, 0, x, y, r);
        for (const [a, b] of stops) q.addColorStop(a, b);
        disk(x, y, r, q);
      }
      function segment(x, y, x1, y1, w2, c) {
        g.strokeStyle = c;
        g.lineWidth = w2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x1, y1);
        g.stroke();
      }
      function text(s, x, y, size, c = hot, compress = 0.84, face2 = "Arial") {
        g.save();
        g.fillStyle = c;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = "bold " + size + "px " + face2 + ", Helvetica, sans-serif";
        g.translate(x, y);
        g.scale(compress, 1);
        g.fillText(String(s), 0, 0.05 * size);
        g.restore();
      }
      function ring(r, a, b, w2, c) {
        g.strokeStyle = c;
        g.lineWidth = w2;
        g.beginPath();
        g.arc(0, 0, r, (a - 90) * deg, (b - 90) * deg);
        g.stroke();
      }
      function tick(r, d, len, w2, c) {
        const sn = Math.sin(d * deg), cs2 = -Math.cos(d * deg);
        segment((r - len) * sn, (r - len) * cs2, r * sn, r * cs2, w2, c);
      }
      function label(s, r, d, size, c = hot, compress = 0.84) {
        text(s, r * Math.sin(d * deg), -r * Math.cos(d * deg), size, c, compress);
      }
      function local(x, y, draw) {
        g.save();
        g.translate(x, y);
        draw();
        g.restore();
      }
      function counter(x, y, s, w2, h2, dec) {
        const left = x - s.length * w2 * 0.5;
        rect(left - 0.8, y - h2 * 0.5 - 0.8, s.length * w2 + 1.6, h2 + 1.6, "#29140c");
        rect(left - 0.6, y - h2 * 0.5 - 0.6, s.length * w2 + 1.2, h2 + 1.2, "#040303");
        for (let i = 0; i < s.length; i++) {
          const pale = dec && i === s.length - 1, l = left + w2 * i;
          const shade = g.createLinearGradient(0, y - h2 * 0.5, 0, y + h2 * 0.5);
          shade.addColorStop(0, pale ? "#5c3221" : "#090604");
          shade.addColorStop(0.57, pale ? "#fdb172" : "#2f1812");
          shade.addColorStop(1, pale ? "#834727" : "#0d0705");
          rect(l + 0.16, y - h2 * 0.5, w2 - 0.32, h2, shade);
          text(s[i], l + w2 * 0.49, y + (i === s.length - 1 ? 0.09 : 0), h2 * 0.91, pale ? "#34180e" : "#f19563", 0.83, "Courier New");
        }
      }
      rect(-162, -67, 324, 134, "#070707");
      const gauges = [[-51, -8, 46], [51, -8, 46], [-125, 14, 20], [125, 14, 20]];
      for (const [x, y, r] of gauges) {
        local(x, y, () => {
          grad(0, 0, r + 0.12, [[0, "#040202"], [0.49, "#060301"], [0.83, "#090302"], [0.956, "#050202"], [1, "#070303"]]);
          ring(r - 1, 0, 360, 0.32, "#38150d");
        });
      }
      local(-51, -8, () => {
        for (let k = 0; k <= 48; k++) {
          const t = -131 + 262 * k / 48;
          if (k % 4 === 0) {
            tick(43, t, 6.45, 1.53, hot);
            label(k * 5, 32.45, t, 6.2, hot, 0.76);
          } else if (k % 2 === 0) tick(43, t, 4.35, 0.97, orange);
          else tick(43, t, 1.95, 0.49, small);
        }
        for (let k = 1; k < 15; k++) {
          const t = -131 + 262 * k * 16.0934 / 240;
          tick(27.5, t, k % 2 ? 1.05 : 1.75, 0.41, "#d96939");
          if (k % 2 === 0) label(k * 10, 23.1, t, 3.3, "#da7c4c", 0.75);
        }
        counter(0, -11.6, "183626", 4.38, 6.1, false);
        counter(0, 11.1, "3046", 4.53, 5.75, true);
        text("km/h", 0, 26.8, 4.45, orange, 0.89);
        text("MPH", 0, 31.7, 2.4, "#c77345", 0.91);
        text("VDO", 0, 38.8, 2.05, "#945031", 0.96);
      });
      local(51, -8, () => {
        ring(40.15, 85, 110, 5.31, "#c0210b");
        for (let i = 0; i < 6; i++) tick(42.85, 85 + i * 4.4, 5.5, 0.9, red);
        for (let k = 0; k <= 28; k++) {
          const t = -111 + 221 * k / 28;
          if (k % 4 === 0) {
            tick(43, t, 7.23, 1.55, k === 28 ? "#ff8b57" : hot);
            label(k / 4, 31.7, t, 7.05, hot, 0.89);
          } else if (k % 2 === 0) tick(43, t, 4.25, 0.875, orange);
          else tick(43, t, 1.7, 0.45, small);
        }
        text("1/min", 0, -16, 3.91, orange, 0.93);
        text("x 1000", 0, -11.4, 3.9, orange, 0.93);
        ring(40, 132, 228, 7, "#170906");
        for (let k = 0; k <= 20; k++) {
          const t = 226 - 92 * k / 20;
          tick(42, t, k % 5 === 0 ? 5.4 : 2.6, k % 5 === 0 ? 1.02 : 0.42, k % 5 === 0 ? hot : orange);
          if (k % 5 === 0) label(k, 33.4, t, 3.85, orange, 0.82);
        }
        text("l/100 km", 0, 24, 2.94, orange, 0.8);
      });
      local(-125, 14, () => {
        ring(16.7, -63, -52, 3.4, "#ae270f");
        for (let k = 0; k <= 4; k++) tick(17.9, -62 + k * 31, k % 2 === 0 ? 4.6 : 2.56, k % 2 === 0 ? 1.25 : 0.85, hot);
        label("0", 10.8, -65, 3.44);
        label("1/2", 10.77, 0, 3.64);
        label("1", 10.8, 65, 3.44);
        rect(-2, -4.7, 3.6, 5.4, orange);
        rect(-1.46, -4.1, 2.57, 2.03, "#35120a");
        rect(-2.51, 0.7, 4.65, 0.78, hot);
        segment(1.7, -4.45, 3.45, -2.81, 0.61, orange);
        segment(3.35, -3, 3.35, 0, 0.61, orange);
        segment(3.35, 0, 2.35, 0, 0.61, orange);
        segment(2.35, 0, 2.35, -2, 0.61, orange);
      });
      local(125, 14, () => {
        ring(16.43, -65, -46, 3.95, "#57758f");
        ring(16.41, 46, 65, 3.92, red);
        for (let i = -1; i <= 1; i++) tick(18.35, 30 * i, i === 0 ? 5 : 3.85, 1.06, hot);
        segment(-1.3, -7, -1.3, -1, 1.07, orange);
        disk(-1.3, -1, 1.49, hot);
        for (let i = 0; i < 3; i++) segment(-1.17, -6.95 + i * 1.6, 0.59, -6.95 + i * 1.6, 0.54, orange);
        for (let i = 0; i < 2; i++) for (let j = -4; j < 4; j++) segment(j, 2 + i * 1.6 + 0.5 * Math.sin(j * 2.35), j + 1, 2 + i * 1.6 + 0.5 * Math.sin((j + 1) * 2.35), 0.51, orange);
      });
      const bleed = document.createElement("canvas");
      bleed.width = g.canvas.width;
      bleed.height = g.canvas.height;
      bleed.getContext("2d").drawImage(g.canvas, 0, 0);
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "lighter";
      for (const [px2, opacity] of [[0.68, 0.22], [1.83, 0.112]]) {
        g.filter = "blur(" + scale * px2 + "px)";
        g.globalAlpha = opacity;
        g.drawImage(bleed, 0, 0);
      }
      g.restore();
      const face = paint(324, 134);
      g = face;
      const enamel = g.createLinearGradient(0, -67, 0, 67);
      enamel.addColorStop(0, "#070606");
      enamel.addColorStop(0.48, "#100d0d");
      enamel.addColorStop(1, "#080808");
      rect(-162, -67, 324, 134, enamel);
      let seed = 64073;
      const rnd2 = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      for (let i = 0; i < 24e3; i++) disk(rnd2() * 324 - 162, rnd2() * 134 - 67, rnd2() * 0.16, "rgba(151,133,118,.05)");
      const ink = "#373534";
      rect(-147, 41, 294, 16, "#020202");
      rect(-147, 41.25, 294, 0.57, "#1d1918");
      function lamp(cx, cy, s) {
        rect(cx - 7.6, cy - 4.8, 15.2, 9.6, "#0e0e0e");
        if (s) text(s, cx, cy, 4.17, ink, 0.91);
      }
      const warnings = ["", "(!)", "ABS", "", "CHECK", "", "", ""];
      for (let i = 0; i < 8; i++) lamp(18 + i * 17, 49, warnings[i]);
      local(18, 49, () => {
        grad(0, 0, 10, [[0, "rgba(255,169,66,.85)"], [0.27, "rgba(255,134,41,.37)"], [1, "rgba(253,119,42,0)"]]);
        rect(-2.96, -1.27, 5.92, 2.54, "#ffb84e");
        rect(-1.82, -0.79, 3.64, 1.58, "#ffeeb9");
      });
      local(69, 49, () => {
        rect(-4, -2.45, 8, 4.64, ink);
        rect(-3.45, -1.88, 6.9, 3.5, "#121212");
        rect(-2.9, -3.15, 1.5, 0.7, ink);
        rect(1.4, -3.15, 1.5, 0.7, ink);
        text("-  +", 0, -0.17, 3.23, ink);
      });
      local(103, 49, () => {
        rect(-3, -1.7, 5.5, 3.6, ink);
        segment(-3, 1, -5, -2, 1.03, ink);
        segment(-5, -2, -2.6, -2, 0.65, ink);
        segment(2, 0, 5, -2, 1, ink);
        segment(-0.5, -1, -0.5, -3, 0.75, ink);
        segment(-2, -3, 1, -3, 0.68, ink);
        disk(5.2, 0.53, 0.74, ink);
      });
      local(120, 49, () => {
        ring(2.7, 0, 360, 0.57, ink);
        text("P", 0, 0, 3.75, ink);
      });
      local(137, 49, () => {
        for (let i = -1; i <= 1; i++) segment(-4, -0.92 + i * 1.24, -1.35, -1.6 + i * 1.24, 0.5, ink);
        ring(2.4, 0, 180, 0.7, ink);
      });
      for (let i = 0; i < 7; i++) rect(-32 + 5.23 * i, 47.41, 4.2, 2.92, i === 6 ? "#210f0e" : "#0d1810");
      text("SERVICE", -15, 52.55, 2.35, "#312e28");
      local(-85, 49, () => {
        ring(2.6, -72, 74, 0.68, ink);
        segment(0.66, -2.36, 0.66, 2.4, 0.62, ink);
        for (let i = -1; i < 2; i++) segment(-3.55, 1.56 * i, -0.41, 1.56 * i, 0.58, ink);
      });
      for (const dir of [-1, 1]) {
        local(dir * 11, -51, () => {
          g.scale(dir, 1);
          rect(-3.6, -0.87, 4.38, 1.74, "#131b13");
          g.beginPath();
          g.moveTo(0.3, -2.6);
          g.lineTo(3.67, 0);
          g.lineTo(0.3, 2.6);
          g.closePath();
          g.fill();
        });
      }
      for (const [x, y] of [[0, -37], [-95, 26], [95, 26]]) {
        grad(x, y, 2.8, [[0, "#181615"], [0.77, "#0b0909"], [0.9, "#282425"], [1, "#080707"]]);
        segment(x - 1, y - 0.67, x + 1, y + 0.67, 0.6, "#030303");
      }
      function addMesh(geo, material, z, name) {
        const obj = new THREE.Mesh(geo, material);
        obj.name = name;
        obj.position.z = z;
        frame.add(obj);
        return obj;
      }
      function unlit(ctx, opts = {}) {
        return new THREE.MeshBasicMaterial({ map: map(ctx), toneMapped: false, ...opts });
      }
      addMesh(new THREE.PlaneGeometry(324, 134), unlit(main, { color: new THREE.Color(2.62, 1.11, 1.03) }), -5, "Illuminated instrument faces");
      const plate = new THREE.Shape();
      plate.moveTo(-162, -67);
      plate.lineTo(-162, 67);
      plate.lineTo(162, 67);
      plate.lineTo(162, -67);
      plate.closePath();
      const ps = [], cs = [], ids = [];
      for (const [x, y, r] of gauges) {
        const hole = new THREE.Path();
        hole.absarc(x, -y, r + 1.45, 0, tau, false);
        plate.holes.push(hole);
        const layers = [[r + 1.55, -0.56, 0.014], [r + 0.99, -0.09, 9e-3], [r + 0.46, -0.08, 5e-3], [r, -0.56, 27e-4], [r - 0.02, -4.97, 12e-4]];
        const count = r < 30 ? 64 : 112;
        for (let a = 0; a < count; a++) {
          const alpha = a * tau / count, co = Math.cos(alpha), si = Math.sin(alpha);
          for (let j = 0; j < layers.length; j++) {
            const [radius, z, grey] = layers[j];
            const shade = grey * (1 - 0.53 * si + 0.18 * co);
            const id = ps.length / 3, next = a === count - 1 ? id - (count - 1) * layers.length : id + layers.length;
            ps.push(x + radius * co, -y + radius * si, z);
            cs.push(shade, shade * 0.9, shade * 0.88);
            if (j < layers.length - 1) ids.push(id, next, id + 1, next, next + 1, id + 1);
          }
        }
      }
      const front = new THREE.ShapeGeometry(plate, 56);
      const pos = front.getAttribute("position"), uv = front.getAttribute("uv");
      for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 324, 0.5 + pos.getY(i) / 134);
      addMesh(front, new THREE.MeshStandardMaterial({ map: map(face), roughness: 0.65 }), -0.56, "Graphite warning panel");
      const bevel = new THREE.BufferGeometry();
      bevel.setIndex(ids);
      bevel.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3));
      bevel.setAttribute("color", new THREE.Float32BufferAttribute(cs, 3));
      bevel.computeVertexNormals();
      const grain = new Float32Array(ps.length / 3);
      for (let i = 0; i < grain.length; i++) {
        grain[i] = 0.023 * Math.sin(ps[i * 3] * 1.73 + ps[i * 3 + 1] * 0.83) + 0.013 * Math.sin(i * 31.7);
      }
      bevel.setAttribute("grain", new THREE.BufferAttribute(grain, 1));
      const graphite = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        metalness: 0,
        side: THREE.DoubleSide
      });
      graphite.name = "Matte graphite instrument bezels";
      graphite.onBeforeCompile = (shader) => {
        shader.vertexShader = "attribute float grain; varying float vBezelGrain;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBezelGrain=grain;");
        shader.fragmentShader = "varying float vBezelGrain;\n" + shader.fragmentShader.replace("#include <lights_fragment_begin>", `
        float bezelRoughness=material.roughness;
        material.roughness=min(1.0,bezelRoughness+vBezelGrain);
        #include <lights_fragment_begin>
        material.roughness=bezelRoughness;
      `);
      };
      addMesh(bevel, graphite, 0, "Bevels and recessed gauge wells");
      function pointer(x, y, length, width, tail, diameter, z, name) {
        const w2 = diameter + 6, h2 = length + tail + 6;
        g = paint(w2, h2, 10);
        g.translate(0, h2 * 0.5 - tail - 3);
        const geom = new THREE.PlaneGeometry(w2, h2);
        geom.translate(0, (length - tail) * 0.5, 0);
        g.shadowColor = "rgba(0,0,0,.86)";
        g.shadowBlur = 10;
        g.shadowOffsetX = 5;
        g.shadowOffsetY = 9;
        segment(0, tail, 0, -length, width * 1.05, "#731b08");
        g.shadowOffsetX = g.shadowOffsetY = 0;
        g.shadowColor = "#fb3909";
        g.shadowBlur = 17;
        g.beginPath();
        g.moveTo(-width * 0.78, tail);
        g.lineTo(-width * 0.28, -length);
        g.lineTo(width * 0.28, -length);
        g.lineTo(width * 0.78, tail);
        g.closePath();
        g.fillStyle = "#ff8d50";
        g.fill();
        g.shadowBlur = 0;
        segment(0, tail - 0.35, 0, -length, 0.49 * width, "#ffddac");
        const r = diameter * 0.5;
        grad(0, 0, r, [[0, "#211b18"], [0.75, "#160d0a"], [0.86, "#361c12"], [0.93, "#140c08"], [1, "#080505"]]);
        ring(r * 0.79, -73, 29, 0.28, "#563526");
        const m = unlit(g, { color: new THREE.Color(2.25, 1.58, 1.53), transparent: true, depthWrite: false, alphaTest: 8e-3 });
        const p = addMesh(geom, m, z, name);
        p.position.x = x;
        p.position.y = -y;
        return p;
      }
      const speedHand = pointer(-51, -8, 40, 1.55, 7, 8, -2.1, "Road speed");
      const tachHand = pointer(51, -8, 39, 1.58, 7, 8, -2.1, "Engine speed");
      const fuelHand = pointer(-125, 14, 16, 1.16, 5, 4, -2.3, "Fuel");
      const tempHand = pointer(125, 14, 16, 1.19, 5, 4, -2.3, "Coolant");
      const ecoHand = pointer(51, -8, 19, 0.78, 3, 3, -3.7, "Econometer");
      ecoHand.position.y -= 22;
      function updateGauges(t, speed, rpm) {
        speedHand.rotation.z = deg * (131 - 262 * Math.min(1, Math.max(0, speed / 240)));
        tachHand.rotation.z = deg * (111 - 221 * Math.min(1, Math.max(0, rpm / 7e3)));
        fuelHand.rotation.z = deg * (43 + 0.46 * Math.sin(t * 1.7));
        tempHand.rotation.z = deg * (3.25 + 0.4 * Math.cos(t * 0.42));
        ecoHand.rotation.z = deg * (180 + 52 * Math.max(-1, Math.min(1, (rpm - 4450) / 2510)) + 4 * Math.sin(2.7 * t));
      }
      updateGauges(0, 80, 3700);
      return updateGauges;
    }
