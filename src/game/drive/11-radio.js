// @module: штатная магнитола в салоне (3D) (первую строку build.mjs срезает; исходник — legacy v93)
    function buildRadio(THREE, cabin2) {
      const T2 = THREE;
      const canvas = document.createElement("canvas");
      canvas.width = 2048;
      canvas.height = 1024;
      const g = canvas.getContext("2d");
      g.fillStyle = "#000";
      g.fillRect(0, 0, canvas.width, canvas.height);
      const texture = new T2.CanvasTexture(canvas);
      texture.colorSpace = T2.SRGBColorSpace;
      texture.anisotropy = 4;
      const finish = (color, roughness, metalness = 0.02, extras = {}) => new T2.MeshStandardMaterial({ color, roughness, metalness, ...extras });
      const resin = finish(1907740, 0.57), recess = finish(394759, 0.88);
      const graphite = finish(2302499, 0.39), satin = finish(5526101, 0.28, 0.19);
      const dial = finish(1052688, 0.48), nickel = finish(7960436, 0.27, 0.54);
      const symbols = finish(1578775, 0.47, 0.03, { emissive: 16770785, emissiveMap: texture, emissiveIntensity: 2.55 });
      const source = new T2.Object3D(), pose = new T2.Matrix4(), arrays = /* @__PURE__ */ new Map();
      function panel(x, y, z, rx) {
        source.position.set(x, y, z);
        source.rotation.set(rx, -0.14, 0, "YXZ");
        source.scale.setScalar(1e-3);
        source.updateMatrix();
        pose.copy(source.matrix);
        source.scale.setScalar(1);
      }
      function part(geometry, m, x, y, z, rx = 0, ry = 0, rz = 0) {
        source.position.set(x, y, z);
        source.rotation.set(rx, ry, rz, "ZYX");
        source.updateMatrix();
        geometry.applyMatrix4(source.matrix).applyMatrix4(pose);
        if (!arrays.has(m)) arrays.set(m, { p: [], n: [], uv: [], i: [] });
        const a = arrays.get(m), base = a.p.length / 3, attrs = geometry.attributes;
        a.p.push(...attrs.position.array);
        a.n.push(...attrs.normal.array);
        a.uv.push(...attrs.uv.array);
        if (geometry.index) for (const e of geometry.index.array) a.i.push(e + base);
        else for (let j = 0; j < attrs.position.count; j++) a.i.push(j + base);
        geometry.dispose();
      }
      function box(m, x, y, z, w2, h2, d, r = 0, rx = 0, ry = 0, rz = 0) {
        const div = r ? 3 : 1;
        const geo = new T2.BoxGeometry(w2, h2, d, div, div, div);
        if (r > 0) {
          const p = geo.attributes.position, n = geo.attributes.normal;
          const half = [w2 / 2, h2 / 2, d / 2];
          r = Math.min(r, ...half) * 0.995;
          const vector = new T2.Vector3(), anchor = new T2.Vector3();
          for (let j = 0; j < p.count; j++) {
            vector.fromBufferAttribute(p, j);
            anchor.copy(vector);
            for (let a = 0; a < 3; a++) {
              const v = vector.getComponent(a), s = Math.sign(v);
              const inner = s * (half[a] - r);
              anchor.setComponent(a, inner);
              if (Math.abs(v) < half[a] * 0.8) vector.setComponent(a, inner);
            }
            vector.sub(anchor).normalize();
            n.setXYZ(j, vector.x, vector.y, vector.z);
            vector.multiplyScalar(r).add(anchor);
            p.setXYZ(j, vector.x, vector.y, vector.z);
          }
        }
        part(geo, m, x, y, z, rx, ry, rz);
      }
      function cyl(m, x, y, z, r, d) {
        part(new T2.CylinderGeometry(r, r + 0.23, d, 36), m, x, y, z, Math.PI * 0.5);
      }
      let u0 = 8, v0 = 8, nextH = 0;
      const amber2 = "#f28348", dim = "#b65a31", bright = "#ffa05d", red = "#f04023", rad = Math.PI / 180;
      function label(x, y, z, w2, h2, draw, rz = 0) {
        const s = 6, W = Math.ceil(w2 * s), H = Math.ceil(h2 * s);
        if (u0 + W >= canvas.width - 6) {
          v0 += nextH + 12;
          u0 = 8;
          nextH = 0;
        }
        nextH = Math.max(nextH, H);
        const geo = new T2.PlaneGeometry(w2, h2), uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, (u0 + W * uv.getX(i)) / canvas.width, 1 - (v0 + H * (1 - uv.getY(i))) / canvas.height);
        }
        g.save();
        g.translate(u0 + W / 2, v0 + H / 2);
        g.scale(s, s);
        g.beginPath();
        g.rect(-w2 / 2, -h2 / 2, w2, h2);
        g.clip();
        g.lineJoin = "round";
        g.lineCap = "round";
        g.shadowBlur = 3.4;
        g.shadowColor = "#9a2200";
        draw();
        g.restore();
        u0 += W + 12;
        part(geo, symbols, x, y, z, 0, 0, rz);
      }
      function text(str, x, y, size, color = amber2, stretch = 0.86) {
        g.save();
        g.font = "bold " + size + "px Arial, Helvetica, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.translate(x, y);
        g.scale(stretch, 1);
        g.fillStyle = color;
        g.fillText(str, 0, 0.13);
        g.restore();
      }
      function line(points, w2 = 1, color = amber2, loop = false) {
        g.beginPath();
        g.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
        if (loop) g.closePath();
        g.lineWidth = w2;
        g.strokeStyle = color;
        g.stroke();
      }
      panel(0.312, 0.855, -0.695, -0.045);
      box(resin, 0, 0, -13, 255, 75, 35, 6);
      box(recess, 0, 2, 4, 247, 60, 7, 3.8);
      for (const k of [-1, 1]) {
        const x = k * 54.5;
        box(dial, x, 2, 6, 106, 52, 5, 2.4);
        box(recess, x, 2, 9, 101, 47, 2, 0.75);
        for (let i = 0; i < 9; i++) box(dial, x + (i - 4) * 10.8, 2, 13, 1.3, 44, 8, 0.35, 0, 0.27 * k);
        for (let i = 0; i < 5; i++) {
          const y = 2 + (i - 2) * 9.1;
          box(graphite, x, y, 17, 100, 2.2, 15, 0.9, -0.15);
          box(satin, x, y + 1.04, 24.21, 99, 0.58, 1.16, 0.22, -0.15);
        }
        box(dial, x - k * 3, -7, 26, 16.3, 4.2, 5, 1.2);
        box(satin, x - k * 3, -6.8, 28.5, 15, 1.2, 0.65, 0.25);
        for (let i = 0; i < 5; i++) box(graphite, x - k * 3 + (i - 2) * 2.65, -7, 29, 1, 3.1, 0.68, 0.21);
        box(dial, k * 115, 2, 11, 11.3, 40, 9, 2);
        for (let i = -6; i <= 6; i++) {
          const a = i * 0.146;
          box(i === 0 ? nickel : satin, k * 115, 2 + 17 * Math.sin(a), 6 + 16 * Math.cos(a), 8.9, 1.4, 1.5, 0.4, -a);
        }
        box(satin, k * 115, 21, 10, 6, 0.86, 1);
        box(satin, k * 115, -17, 10, 6, 0.86, 1);
      }
      box(satin, 0, -34, 4, 245, 0.75, 1.1, 0.29);
      panel(0.312, 0.691, -0.652, -0.216);
      box(resin, 0, 0, -39, 268, 243, 79, 10.5);
      box(recess, 0, 9, -0.23, 253, 202, 5, 3);
      box(graphite, 0, 106, 0.2, 253, 2, 2, 0.83);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 39.9;
        box(dial, x, 85, 3, 36, 32, 5, 2);
        box(resin, x, 85, 6.9, 30.5, 25, 9, 2.03, -0.078);
        if (i === 0 || i === 5) continue;
        label(x, 85, 12.25, 24, 17, () => {
          if (i === 3) {
            line([-6, 4, 0, -5, 6, 4], 1.22, red, true);
            line([-3.5, 2.75, 0, -2.62, 3.5, 2.75], 0.61, "#992411", true);
          } else if (i === 2) {
            line([-6, 4, -6, -3.6, 6, -3.6, 6, 4], 0.9, bright, true);
            for (let j = -1; j < 2; j++) {
              let p = j * 3;
              line([p, 2, p + 0.42, 0.36, p - 0.4, -1.24, p, -2.2], 0.87, bright);
            }
          } else if (i === 1) {
            line([0, -3.3, 3, -3.3, 5, -2, 5, 2, 3, 3.3, 0, 3.3], 1.25, bright, true);
            for (let j = -1; j <= 1; j++) line([-6, j * 2.35 + 1, -1.8, j * 2.35], 1.11, bright);
            line([-3.94, -4, -3.16, 0, -4, 4], 0.75, bright);
          } else text("A/C", 0, 0, 4.85, "#5b2416");
        });
      }
      {
        const chunks = __RADIO_TEXTURE_CHUNKS__;
        const lit = (color, emissive, emissiveIntensity) => finish(color, 0.38, 0.09, { emissive, emissiveIntensity });
        const materials = {
          shell: lit(1973791, 4469805, 0.078),
          key: lit(2302755, 7815473, 0.075),
          black: lit(1052688, 4864049, 0.042),
          gloss: finish(1513241, 0.245, 0.21, { emissive: 3548706, emissiveIntensity: 0.065 }),
          metal: finish(5395284, 0.325, 0.45, { emissive: 10322546, emissiveIntensity: 0.053 }),
          glass: finish(592912, 0.32, 0.11),
          ink: lit(12631476, 16772832, 0.23),
          warm: lit(10298649, 16736556, 1.86),
          rim: lit(6951187, 15274506, 0.41),
          red: lit(8983051, 16724498, 1.87)
        };
        const decode = (Type, b64) => new Type(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
        for (const [name, [v, f]] of Object.entries(chunks)) {
          const geometry = new T2.BufferGeometry(), raw = decode(Int16Array, v);
          const pos = new Float32Array(raw.length / 2), normal = new Float32Array(pos.length);
          for (let i = 0, j = 0; i < raw.length; i += 6, j += 3) for (let k = 0; k < 3; k++) {
            pos[j + k] = raw[i + k] / 200;
            normal[j + k] = raw[i + k + 3] / 32767;
          }
          const attr = (key, array, n) => geometry.setAttribute(key, new T2.Float32BufferAttribute(array, n));
          attr("position", pos, 3);
          attr("normal", normal, 3);
          attr("uv", new Float32Array(raw.length / 3), 2);
          geometry.setIndex(Array.from(decode(Uint16Array, f)));
          let m = materials[name];
          if (name.startsWith("spin")) {
            const grey = [42, 78, 117, 166, 210][+name.slice(-1)];
            m = lit(grey * 65793, grey * 65793, 0.15);
            m.metalness = 0.48;
          }
          geometry.scale(0.995, 0.962, 1);
          part(geometry, m, -32, 37, 6);
        }
        const screen = document.createElement("canvas");
        screen.width = 1344;
        screen.height = 320;
        const lcd = new T2.CanvasTexture(screen);
        lcd.colorSpace = T2.SRGBColorSpace;
        lcd.anisotropy = 4;
        const face = finish(592397, 0.36, 0.15, { emissive: 16775664, emissiveMap: lcd, emissiveIntensity: 2.52 });
        part(new T2.PlaneGeometry(73.1, 17), face, -7.59, 37.45, 12.86);
        window.pioneer.linkLevel(face);
        window.pioneer.attach(screen, lcd);
      }
      box(resin, 93, 37, 6, 59, 55, 8, 2);
      box(recess, 93, 54, 10.5, 54, 14, 2, 0.8);
      label(93, 54, 11.63, 50, 12, () => text(" 2:14", 0, -0.3, 7.17, "#803218", 1.22));
      const keys = ["HR", "MIN", "TEMP", "RANGE", "SPEED", "DATE", "TIMER", "SET", "MEMO"];
      for (let i = 0; i < 9; i++) {
        const x = 76 + i % 3 * 17, y = 40 - Math.floor(i / 3) * 11;
        box(graphite, x, y, 11.1, 15.4, 9.16, 5.7, 0.84);
        label(x, y, 14, 14.3, 7.7, () => text(keys[i], 0, 0, 3.24, amber2, 0.76));
      }
      box(resin, 0, -33, 3, 245, 80, 5, 2);
      for (const k of [-1, 1]) {
        const x = k * 88, y = -32;
        label(x, y, 5.76, 64, 67, () => {
          for (let i = 0; i <= 12; i++) {
            const a2 = (-125 + 250 * i / 12) * rad, color = k === 1 ? i % 3 === 0 ? bright : dim : i < 4 ? "#4688bc" : i >= 9 ? red : amber2;
            let l = i % 3 === 0 ? 23.67 : 25.89;
            line([Math.sin(a2) * l, -Math.cos(a2) * l, 28.22 * Math.sin(a2), -28.22 * Math.cos(a2)], i % 3 === 0 ? 1.26 : 0.81, color);
            if (k === 1 && i % 3 === 0) text(i / 3, 30.4 * Math.sin(a2), -30.4 * Math.cos(a2), 3.7, amber2);
          }
        });
        cyl(recess, x, y, 7.3, 22, 3.3);
        cyl(satin, x, y, 9.3, 20, 2.1);
        cyl(dial, x, y, 15, 19.53, 10.05);
        cyl(graphite, x, y, 20.36, 18.55, 1.57);
        const a = k === 1 ? 0.44 : -0.72;
        box(resin, x, y, 24.9, 8.6, 34, 9, 2.7, 0, 0, a);
        label(x - 12 * Math.sin(a), y + 12 * Math.cos(a), 29.5, 3.1, 6.3, () => line([0, -2, 0, 2], 1.3, bright), a);
      }
      for (let i = 0; i < 3; i++) {
        const y = -13.6 - 18.7 * i;
        box(recess, -8, y, 6, 80, 5.4, 1.38, 0.68);
        box(graphite, -8, y - 2.6, 6, 80, 0.72, 1.43);
        box(dial, [13, -26, -5][i], y, 12, 9.53, 12.2, 13.4, 1.5);
        label([13, -26, -5][i], y, 18.8, 7.64, 8.27, () => line([0, -2.54, 0, 2.54], 1.37, bright));
        label(44, y, 6.1, 20, 15, () => {
          if (!i) {
            line([-6, -3, 0, -4, 6, -3, 4, 3, -4, 3], 0.89, amber2, true);
            for (let j = -1; j <= 1; j++) line([j * 2, 1.5, j * 2 + 0.6, -1.8], 0.68, amber2);
          } else {
            const d = i === 1 ? 0 : 3;
            line([-5, -d, 1, d, -1.96, d + 0.93, 1, d, -0.31, d - 2.9], 1.1, amber2);
            line([4, -4, 2, -1, 3, 1, 5, 1, 6, 4], 0.9, dim);
          }
        });
      }
      label(0, -64, 6, 91, 7, () => text("AIR CONTROL", 0, 0, 3.66, dim, 1.03));
      box(recess, 0, -95, 2, 240, 40, 6, 1.8);
      box(resin, 0, -96, 5, 235, 35, 7, 1.7);
      box(dial, 0, -84, 10, 108, 5, 9, 1.6);
      box(satin, 0, -82.33, 14.2, 103, 0.72, 0.68);
      texture.needsUpdate = true;
      const group2 = new T2.Group();
      group2.name = "Ventilation and analogue centre stack";
      cabin2.add(group2);
      for (const [m, b] of arrays) {
        const geo = new T2.BufferGeometry();
        geo.setIndex(b.i);
        geo.setAttribute("position", new T2.Float32BufferAttribute(b.p, 3));
        geo.setAttribute("normal", new T2.Float32BufferAttribute(b.n, 3));
        geo.setAttribute("uv", new T2.Float32BufferAttribute(b.uv, 2));
        const obj = new T2.Mesh(geo, m);
        obj.name = m === symbols ? "Backlit key legends" : "Console moulding";
        obj.castShadow = true;
        obj.receiveShadow = true;
        group2.add(obj);
      }
      return group2;
    }
