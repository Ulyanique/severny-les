// @module: проходы стекла: blur щёток, вода, плёнка (первую строку build.mjs срезает; исходник — legacy v93)
    const bladeBlurGLSL = `__GLSL_BLADE_BLUR_GLSL_1__${(Math.max(...blades.map((b) => b.rMax)) + 0.036) ** 2})return vec4(0.);
  vec4 mid=sweepProjection*vec4(glass,${paneZ}__GLSL_BLADE_BLUR_GLSL_2__${blades[0].pivotX},${blades[0].pivotY}),sweepExposure.x,uv,glass);
  vec4 r=integrateWiper(sweepRight,sweepBoxR,vec2(${blades[1].pivotX},${blades[1].pivotY}__GLSL_BLADE_BLUR_GLSL_3__`;
    function makeBladeBlur(T2, renderer2, room2, cam2, cockpit2, uniforms) {
      const pivots = [], lights = [];
      room2.traverse((o) => {
        if (Number.isInteger(o.userData?.blurBlade)) pivots[o.userData.blurBlade] = o;
        if (o.isLight) lights.push(o);
      });
      const units = [29, 30], masks = [1 << 29, 1 << 30], both = masks[0] | masks[1];
      const layers = [[], []];
      const originalLights = lights.map((o) => [o.layers.mask, o.shadow?.camera.layers.mask]);
      const rects = [new T2.Vector4(), new T2.Vector4()];
      const travel = new T2.Vector2(), plane = new T2.Matrix4(), pv = new T2.Matrix4();
      const clip = new T2.Matrix4(), crop = new T2.Matrix4(), corner = new T2.Vector3(), clear = new T2.Color();
      const projection = new T2.Matrix4(), inverse = new T2.Matrix4();
      const targets = units.map(() => new T2.WebGLRenderTarget(1, 1, {
        type: T2.HalfFloatType,
        samples: Math.min(2, cockpit2.samples),
        depthBuffer: true,
        resolveDepthBuffer: !handheld,
        minFilter: T2.LinearFilter,
        magFilter: T2.LinearFilter
      }));
      Object.assign(uniforms, {
        sweepLeft: { value: targets[0].texture },
        sweepRight: { value: targets[1].texture },
        sweepBoxL: { value: rects[0] },
        sweepBoxR: { value: rects[1] },
        sweepExposure: { value: travel },
        sweepProjection: { value: plane }
      });
      if (pivots[0] && pivots[1]) for (let i = 0; i < 2; i++) {
        pivots[i].traverse((o) => {
          if (!o.isMesh) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          layers[i].push([o, o.layers.mask]);
        });
      }
      function base() {
        renderer2.setRenderTarget(cockpit2);
        renderer2.render(room2, cam2);
      }
      function bounds(i) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const [mesh] of layers[i]) {
          clip.multiplyMatrices(pv, mesh.matrixWorld);
          const b = mesh.geometry.boundingBox;
          for (let j = 0; j < 8; j++) {
            corner.set(j & 1 ? b.max.x : b.min.x, j & 2 ? b.max.y : b.min.y, j & 4 ? b.max.z : b.min.z);
            corner.applyMatrix4(clip);
            const x = corner.x * 0.5 + 0.5, y = corner.y * 0.5 + 0.5;
            x0 = Math.min(x, x0);
            x1 = Math.max(x, x1);
            y0 = Math.min(y, y0);
            y1 = Math.max(y, y1);
          }
        }
        const box = rects[i];
        if (x1 < -0.035 || x0 > 1.035 || y1 < -0.06 || y0 > 1.06) {
          box.set(0, 0, 0, 0);
          return false;
        }
        const W = cockpit2.width, H = cockpit2.sensorHeight || cockpit2.height;
        x0 = (Math.floor(Math.max(x0, -0.045) * W) - 4) / W;
        y0 = (Math.floor(Math.max(y0, -0.075) * H) - 4) / H;
        x1 = (Math.ceil(Math.min(x1, 1.045) * W) + 4) / W;
        y1 = (Math.ceil(Math.min(y1, 1.075) * H) + 4) / H;
        box.set(x0, y0, x1 - x0, y1 - y0);
        return true;
      }
      function drawLayer(i) {
        if (!bounds(i)) return;
        const rect = rects[i], rt = targets[i];
        const size = Math.max(256, Math.ceil((cockpit2.sensorHeight || cockpit2.height) * 0.563 / 16) * 16);
        const aa = Math.min(2, cockpit2.samples);
        if (rt.samples !== aa) {
          rt.dispose();
          rt.samples = aa;
        }
        rt.setSize(size, size);
        const sx = rect.z, sy = rect.w;
        crop.set(
          1 / sx,
          0,
          0,
          (1 - 2 * rect.x - sx) / sx,
          0,
          1 / sy,
          0,
          (1 - 2 * rect.y - sy) / sy,
          0,
          0,
          1,
          0,
          0,
          0,
          0,
          1
        );
        cam2.projectionMatrix.multiplyMatrices(crop, projection);
        cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
        cam2.layers.set(units[i]);
        renderer2.setRenderTarget(rt);
        renderer2.render(room2, cam2);
      }
      return function drawCockpit2(t, skip) {
        travel.set(0, 0);
        if (skip || !layers[0].length || !layers[1].length || bladePhase(t) < 1e-5) return base();
        const half = 48e-4;
        const step = bladePhase(t + half) - bladePhase(t - half);
        if (Math.abs(step * sweepAngle[0]) < 135e-5) return base();
        travel.set(step * sweepAngle[0], step * sweepAngle[1]);
        const oldMask = cam2.layers.mask, oldAuto = renderer2.shadowMap.autoUpdate;
        let oldNeeds = renderer2.shadowMap.needsUpdate;
        const oldClearAlpha = renderer2.getClearAlpha(), oldAutoClear = renderer2.autoClear;
        renderer2.getClearColor(clear);
        projection.copy(cam2.projectionMatrix);
        inverse.copy(cam2.projectionMatrixInverse);
        try {
          for (let i = 0; i < 2; i++) for (const [mesh] of layers[i]) mesh.layers.set(units[i]);
          for (const light of lights) {
            light.layers.mask |= both;
            if (light.shadow) light.shadow.camera.layers.mask |= both;
          }
          cam2.layers.mask = oldMask & ~both;
          base();
          oldNeeds = renderer2.shadowMap.needsUpdate;
          pv.multiplyMatrices(projection, cam2.matrixWorldInverse);
          plane.multiplyMatrices(pv, pivots[0].parent.matrixWorld);
          renderer2.shadowMap.autoUpdate = false;
          renderer2.shadowMap.needsUpdate = false;
          renderer2.autoClear = true;
          renderer2.setClearColor(0, 0);
          drawLayer(0);
          drawLayer(1);
        } finally {
          for (let i = 0; i < 2; i++) for (const [mesh, mask] of layers[i]) mesh.layers.mask = mask;
          for (let i = 0; i < lights.length; i++) {
            lights[i].layers.mask = originalLights[i][0];
            if (lights[i].shadow) lights[i].shadow.camera.layers.mask = originalLights[i][1];
          }
          cam2.layers.mask = oldMask;
          cam2.projectionMatrix.copy(projection);
          cam2.projectionMatrixInverse.copy(inverse);
          renderer2.shadowMap.autoUpdate = oldAuto;
          renderer2.shadowMap.needsUpdate = oldNeeds;
          renderer2.autoClear = oldAutoClear;
          renderer2.setClearColor(clear, oldClearAlpha);
          renderer2.setRenderTarget(cockpit2);
        }
      };
    }
    const bladeWaterSize = 256;
    function makeBladeWater(T2) {
      const N = bladeWaterSize, dt = strokeTime / (N - 1);
      const pixels = new Uint8Array(N * N * 4);
      const texture = new T2.DataTexture(pixels, N, N, T2.RGBAFormat, T2.UnsignedByteType);
      texture.name = "Rubber moisture by radius and contact time";
      texture.minFilter = texture.magFilter = T2.LinearFilter;
      texture.wrapS = texture.wrapT = T2.ClampToEdgeWrapping;
      texture.generateMipmaps = false;
      const strips = blades.map(({ rMin, rMax }) => {
        const dr = (rMax - rMin) / (N - 1);
        return {
          dr,
          diffusion: min(0.18, dt * 58e-7 / (dr * dr)),
          stored: new Float32Array(N),
          next: new Float32Array(N),
          transfer: new Float32Array(N),
          hits: new Float32Array(N)
        };
      });
      const response = 1 - exp(-dt / 0.02);
      let row, pair, from, to;
      function reset() {
        pixels.fill(0);
        row = -1;
        pair = 1;
        from = 0;
        to = N - 1;
        for (const s of strips) {
          s.stored.fill(0);
          s.hits.fill(0);
          s.transfer.fill(0);
        }
      }
      function begin(rest) {
        pair = 1 - pair;
        row = -1;
        const remaining = exp(-max(0, rest) / 1.8);
        for (const s of strips) {
          s.hits.fill(0);
          for (let i = 0; i < N; i++) s.transfer[i] = s.stored[i] *= remaining;
        }
        advance(0);
      }
      function pickup(k, r, radius) {
        const { dr, hits } = strips[k];
        const centre = (r - blades[k].rMin) / dr, sigma = (165e-5 + 0.74 * radius) / dr;
        const lo = max(0, Math.floor(centre - 3.5 * sigma)), hi = min(N - 1, Math.ceil(centre + 3.5 * sigma));
        const volume = (radius / 25e-4) ** 3 / (sqrt(2 * PI) * sigma);
        for (let i = lo; i <= hi; i++) {
          const d = (i - centre) / sigma;
          hits[i] += volume * exp(-0.5 * d * d);
        }
      }
      function advance(cycle) {
        const last = min(N - 1, Math.ceil(cycle / dt));
        for (let j = row + 1; j <= last; j++) {
          const delta = j ? abs(sin(PI * j / (N - 1)) ** 1.5 - sin(PI * (j - 1) / (N - 1)) ** 1.5) : 0;
          for (let k = 0; k < 2; k++) {
            const s = strips[k], { stored, next, hits, transfer, dr, diffusion } = s;
            const { rMin, sweep } = blades[k], angle = delta * sweep;
            let keep = j ? exp(-dt * 0.87 - angle * rMin * 2.68) : 1;
            const falloff = exp(-angle * dr * 2.68);
            for (let i = 0; i < N; i++) {
              const v = stored[i], left = i ? stored[i - 1] : v, right = i + 1 < N ? stored[i + 1] : v;
              const spread = v + diffusion * (left + right - 2 * v);
              const flow = min(0.12, angle * 8e-3 * (rMin + i * dr) / dr);
              const load = (spread + flow * (left - v)) * keep;
              transfer[i] += (load - transfer[i]) * response;
              next[i] = load + (j === last ? hits[i] : 0);
              pixels[(j * N + i) * 4 + 2 * pair + k] = Math.round(255 * (1 - exp(-2.35 * transfer[i])));
              keep *= falloff;
            }
            s.stored = next;
            s.next = stored;
            if (j === last) hits.fill(0);
          }
        }
        if (last > row) {
          from = min(from, row + 1);
          to = max(to, last);
          row = last;
        }
      }
      function upload() {
        if (to < from) return;
        texture.clearUpdateRanges();
        if (to - from < 16) for (let y = from; y <= to; y++) texture.addUpdateRange(y * N * 4, N * 4);
        texture.needsUpdate = true;
        from = N;
        to = -1;
      }
      function checkpoint() {
        const saved = structuredClone({ row, pair, pixels, strips });
        return () => {
          row = saved.row;
          pair = saved.pair;
          pixels.set(saved.pixels);
          for (let k = 0; k < strips.length; k++) {
            for (const key of ["stored", "next", "transfer", "hits"]) strips[k][key].set(saved.strips[k][key]);
          }
          from = 0;
          to = N - 1;
          texture.clearUpdateRanges();
          texture.needsUpdate = true;
        };
      }
      return { texture, reset, begin, pickup, advance, upload, checkpoint, get pair() {
        return pair;
      } };
    }
    const bladeMoistGLSL = `__GLSL_BLADE_MOIST_GLSL_1__${strokeTime}-contact);
    pair=1.-pair;
  }
  vec2 q=vec2((radius-span.x)/(span.y-span.x),contact/${strokeTime});
  vec2 uv=(.5+clamp(q,0.,1.)*${bladeWaterSize - 1}.)/${bladeWaterSize}__GLSL_BLADE_MOIST_GLSL_2__`;
    function makeSlushFilm(snow) {
      const atlas = new T.WebGLRenderTarget(2304, 1376, { depthBuffer: false, stencilBuffer: false });
      atlas.texture.name = "Glass \u2022 slush, melting beads and slipstream rivulets";
      u.slushMap = { value: atlas.texture };
      u.slushOn = { value: 0 };
      const tint = u.slushTint = { value: V() };
      const room2 = new T.Scene(), geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
      const N = (slushLimit + waterLineLimit) * 4;
      const coords = new Float32Array(N), form = new Float32Array(N), detail2 = new Float32Array(N);
      const attribs = [coords, form, detail2].map((v, i) => {
        const a = new T.InstancedBufferAttribute(v, 4);
        a.setUsage(T.DynamicDrawUsage);
        geo.setAttribute(["slushPatch", "pose", "liquid"][i], a);
        return a;
      });
      const material = new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        transparent: true,
        blending: T.CustomBlending,
        blendEquation: T.MaxEquation,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        vertexShader: `__GLSL_23_GLASS_PASSES_VERT__`,
        fragmentShader: `__GLSL_23_GLASS_PASSES_FRAG__`
      });
      const mesh = new T.Mesh(geo, material);
      mesh.frustumCulled = false;
      room2.add(mesh);
      return function paintSlush(t) {
        let n = 0;
        for (const p of snow.patches) {
          const age = t - p.start;
          if (age <= 0) continue;
          const v = Math.hypot(p.vx, p.vy), stretch = 1 + min(2.9, 10.5 * v);
          const r = 0.33 * p.r * (1 + 0.22 * exp(-age * 18) * sin(46 * age));
          const hit = 1 + (0.41 + 0.19 * p.mobility) * exp(-age * 18);
          const rx = max(95e-5, p.bead / sqrt(stretch)) * hit, ry = p.bead * stretch * hit;
          const span = max(rx * 1.35, ry * 1.18, r * (p.ice > 1e-3 ? 2.45 : 0.01));
          coords[n] = p.x;
          coords[n + 1] = p.y;
          coords[n + 2] = coords[n + 3] = span;
          form[n] = p.pane;
          form[n + 1] = p.ice;
          form[n + 2] = p.phase;
          form[n + 3] = sat(120 * age) * sat((p.dryAt - age) * 1.3);
          detail2[n] = rx;
          detail2[n + 1] = ry;
          detail2[n + 2] = Math.atan2(-p.vx, -p.vy);
          detail2[n + 3] = r;
          n += 4;
        }
        for (const l of snow.lines) {
          const age = t - l.start;
          if (age < 0) continue;
          const span = l.len + l.r;
          coords[n] = l.x;
          coords[n + 1] = l.y;
          coords[n + 2] = coords[n + 3] = span;
          form[n] = l.pane;
          form[n + 1] = -1;
          form[n + 2] = l.phase;
          form[n + 3] = 0.92 * (1 - age / l.life) ** 2;
          detail2[n] = l.r;
          detail2[n + 1] = l.len;
          detail2[n + 2] = l.ang;
          detail2[n + 3] = 0;
          n += 4;
        }
        u.slushOn.value = +!!n;
        if (!n) return;
        const colour = tint.value.set(7e-3, 9e-3, 0.012);
        for (const lp of lightUniforms.lamps.value) {
          const d = wc.position.distanceTo(lp);
          const f = 5.6 * (1 - smoothEdge(21, 40, d)) / (d * d + 7);
          if (lp.w >= 3) {
            const rgb = lanternColors[lp.w - 3];
            colour.x += f * rgb.r;
            colour.y += f * rgb.g;
            colour.z += f * rgb.b;
            continue;
          }
          colour.x += f;
          colour.y += f * (lp.w === 2 ? roseLampColor.g : lp.w ? 0.57 : 1.04);
          colour.z += f * (lp.w === 2 ? roseLampColor.b : lp.w ? 0.28 : 1.12);
        }
        geo.instanceCount = n / 4;
        for (const a of attribs) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, n);
          a.needsUpdate = true;
        }
        renderer.setRenderTarget(atlas);
        renderer.render(room2, eyeQuad);
      };
    }
    function buildGlassFilm() {
      const rubber = makeBladeWater(T);
      const live = glassSolver = liveGlass(rubber);
      const paintSlush = makeSlushFilm(live.snow);
      const { drops, trails } = live;
      u.bladeWater = { value: rubber.texture };
      u.wipeState = { value: new T.Vector3(-1, 2.41, 1) };
      u.sideWet = { value: new T.Vector2(0.18, 0.18) };
      const field = new T.WebGLRenderTarget(2304, 864, { depthBuffer: false, stencilBuffer: false });
      field.texture.name = "Windscreen \u2022 height, liquid, ice, trail";
      const room2 = new T.Scene(), g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
      const MAX = glassDropLimit + glassTrailLimit, A = new Float32Array(4 * MAX), B = new Float32Array(4 * MAX);
      const attr = new T.InstancedBufferAttribute(A, 4), detail2 = new T.InstancedBufferAttribute(B, 4);
      attr.setUsage(T.DynamicDrawUsage);
      detail2.setUsage(T.DynamicDrawUsage);
      g.setAttribute("dropPatch", attr);
      g.setAttribute("shape", detail2);
      const filmMat = new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        transparent: true,
        blending: T.CustomBlending,
        blendEquation: T.MaxEquation,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
        vertexShader: `__GLSL_23_GLASS_PASSES_VERT_490_1__`,
        fragmentShader: `__GLSL_23_GLASS_PASSES_FRAG_501_1__`
      });
      const mesh = new T.Mesh(g, filmMat);
      mesh.frustumCulled = false;
      room2.add(mesh);
      u.film = { value: field.texture };
      let prior = -1, revision = -1;
      // Плёнка не перерисовывается при неизменном t (пауза); новый контекст требует перерисовки.
      renderer.domElement.addEventListener("webglcontextrestored", () => {
        prior = revision = -1;
      });
      return function flushFilm2(t) {
        if (t === prior && revision === live.revision) return;
        prior = t;
        revision = live.revision;
        const cycle = Number.isFinite(live.start) ? min(60, t - live.start) : -1;
        const age = Number.isFinite(live.previous) ? t - live.previous - strokeTime : t + 2.41;
        u.wipeState.value.set(cycle, min(60, age), rubber.pair);
        u.sideWet.value.set(live.left, live.right);
        rubber.upload();
        paintSlush(t);
        let m = 0;
        for (let i = 0; i < live.count; i++) {
          const p = drops[i], age2 = t - p.start, vy = abs(p.vy);
          const hit = exp(-age2 * 24.4), r = p.r * (1 + 0.395 * p.ice + 0.36 * hit);
          const squash = 1 + min(0.51, 1.56 * vy) + 0.07 * sin(8 * t + p.phase) * min(1, vy * 12);
          A[m] = p.x;
          A[m + 1] = p.y;
          A[m + 2] = r / sqrt(squash);
          A[m + 3] = r * squash * (0.87 + 0.28 * p.seed);
          B[m] = Math.atan2(p.vx, 0.035 + vy) + 0.12 * sin(p.phase);
          B[m + 1] = sat(age2 * 70.4) * sat((4.8 - age2) * 3.3);
          B[m + 2] = p.ice;
          B[m + 3] = p.phase;
          m += 4;
        }
        for (let i = 0; i < live.threads; i++) {
          const p = trails[i];
          const age2 = t - p.start;
          A[m] = p.x;
          A[m + 1] = p.y;
          A[m + 2] = p.r;
          A[m + 3] = p.length;
          B[m] = p.a;
          B[m + 1] = (0.7 + 0.27 * p.s) * exp(-age2 * (2.5 + 2.6 * (1 - p.flow))) * (0.69 + 0.37 * p.flow) * sat((p.end - t) * 42);
          B[m + 2] = -1;
          B[m + 3] = p.s;
          m += 4;
        }
        g.instanceCount = m / 4;
        if (m) for (let a of [attr, detail2]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, m);
          a.needsUpdate = true;
        }
        renderer.setRenderTarget(field);
        renderer.render(room2, eyeQuad);
      };
    }
    const wetGlass = `
uniform sampler2D film;
${bladeMoistGLSL}__GLSL_WET_GLASS_1__${bladeCant + bladeRest}__GLSL_WET_GLASS_2__${strokeTime}/3.14159265);
 float back=${strokeTime}__GLSL_WET_GLASS_3__${strokeTime}__GLSL_WET_GLASS_4__${blades[0].pivotX},${blades[0].pivotY}),${sweepAngle[0]},0.,cycle,age,vec3(${blades[0].rMin},${blades[0].rMax},${blades[0].bladeCross}));
 vec4 r=bladeFilm(p-vec2(${blades[1].pivotX},${blades[1].pivotY}),${sweepAngle[1]},1.,cycle,age,vec3(${blades[1].rMin},${blades[1].rMax},${blades[1].bladeCross}));
 return max(l,r);
}
`;
