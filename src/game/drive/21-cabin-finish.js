// @module: отделка салона и зеркала заднего вида (первую строку build.mjs срезает; исходник — legacy v93)
    function skipDarkCabinLights(T2, root) {
      const chunk = T2.ShaderChunk.lights_fragment_begin;
      const guarded = chunk.replace(
        /(getDirectionalLightInfo\( directionalLight, directLight \);)([\s\S]*?RE_Direct\( directLight,[^;]*;)/,
        "$1\n if(any(notEqual(directLight.color,vec3(0.)))){\n$2\n }"
      );
      if (guarded === chunk) return;
      const seen = /* @__PURE__ */ new Set();
      root.traverse((o) => {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m.isMeshStandardMaterial || seen.has(m)) continue;
          seen.add(m);
          const original = m.onBeforeCompile, key = m.customProgramCacheKey();
          m.customProgramCacheKey = () => key + "-cabin-active-lights";
          m.onBeforeCompile = function(shader, renderer2) {
            original.call(this, shader, renderer2);
            shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_begin>", guarded);
          };
        }
      });
    }
    function cabinFinish(T2) {
      let seed = 807921;
      const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      function field(size) {
        const grid = Float32Array.from({ length: size * size }, () => rand() - 0.5);
        const mask = size - 1;
        return (a, b) => {
          const x = a * size, y = b * size, i = Math.floor(x), j = Math.floor(y);
          let u2 = x - i, v = y - j;
          u2 *= u2 * (3 - 2 * u2);
          v *= v * (3 - 2 * v);
          const r = (j & mask) * size, k = (j + 1 & mask) * size, l = i & mask, m = i + 1 & mask;
          return mix(mix(grid[r + l], grid[r + m], u2), mix(grid[k + l], grid[k + m], u2), v);
        };
      }
      function pack(N, H, G, wet, amount) {
        const out = new Uint8ClampedArray(4 * N * N), mask = N - 1;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          let i = y * N + x;
          out[4 * i] = 128 + amount * (H[y * N + (x + 1 & mask)] - H[y * N + (x - 1 & mask)]);
          out[4 * i + 1] = 128 + amount * (H[(y + 1 & mask) * N + x] - H[(y - 1 & mask) * N + x]);
          out[4 * i + 2] = 128 + G[i] * 127;
          out[4 * i + 3] = wet ? wet[i] * 255 : 0;
        }
        const t = new T2.DataTexture(new Uint8Array(out.buffer), N, N, T2.RGBAFormat);
        t.wrapS = t.wrapT = T2.RepeatWrapping;
        t.generateMipmaps = true;
        t.anisotropy = 4;
        t.minFilter = T2.LinearMipmapLinearFilter;
        t.magFilter = T2.LinearFilter;
        t.needsUpdate = true;
        return t;
      }
      function emboss() {
        const N = 512, M = 64, dots = Float32Array.from({ length: M * M * 3 }, rand);
        const H = new Float32Array(N * N), G = new Float32Array(N * N);
        const ripple = field(128), ripple2 = field(32);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const i = y * N + x, u2 = x / N, v = y / N, n = ripple(u2, v), m = ripple2(u2, v);
          const a = M * u2 + 0.26 * n + 0.66 * m, b = M * v + 0.28 * ripple(v, u2) + 0.49 * ripple2(v, u2);
          const ax = Math.floor(a), ay = Math.floor(b);
          let d = 10, f = 10, k = 0;
          for (let j = ay - 1; j <= ay + 1; j++) for (let l = ax - 1; l <= ax + 1; l++) {
            const idx = 3 * ((j & 63) * M + (l & 63)), dx = l + dots[idx] - a, dy = j + dots[idx + 1] - b;
            let dd = dx * dx + dy * dy;
            if (dd < d) {
              f = d;
              d = dd;
              k = dots[idx + 2];
            } else if (dd < f) f = dd;
          }
          const edge = sqrt(f) - sqrt(d), lip = 1 - exp(-edge * 6);
          H[i] = 0.46 * lip - 0.24 * d + 0.23 * k + 0.19 * n + 0.128 * rand() - (rand() < 6e-3 ? 0.38 : 0);
          G[i] = 0.47 - 0.71 * lip + 0.72 * (k - 0.5) + 0.63 * n + 0.4 * m + 0.28 * (rand() - 0.5);
        }
        return pack(N, H, G, null, 245);
      }
      function wear() {
        const N = 1024, mask = N - 1, n = N * N;
        const H = new Float32Array(n), G = new Float32Array(n), wet = new Float32Array(n);
        const a = field(8), b = field(32), c = field(128), d = field(256);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          let u2 = x / N, v = y / N, i = y * N + x;
          const low = a(u2, v), med = b(u2, v), fine = c(u2, v), high = d(u2, v);
          H[i] = 1.64 * low + 0.68 * med + 0.205 * fine + 0.081 * high + 0.043 * rand();
          G[i] = 0.78 * low + 0.58 * med + 0.33 * fine + 0.22 * high + 0.32 * (rand() - 0.5);
        }
        function dab(x, y, rx, ry, angle, depth, gloss, drop = 0) {
          const cc = cos(angle), ss = sin(angle), dx = max(1, Math.ceil(abs(rx * cc) + abs(ry * ss))), dy = max(1, Math.ceil(abs(ry * cc) + abs(rx * ss)));
          for (let j = Math.floor(y) - dy; j <= y + dy; j++) for (let k = Math.floor(x) - dx; k <= x + dx; k++) {
            const X = (cc * (k - x) + ss * (j - y)) / rx, Y = (cc * (j - y) - ss * (k - x)) / ry;
            let q = X * X + Y * Y;
            if (q > 1) continue;
            const i = (j & mask) * N + (k & mask), m = (1 - q) * (1 - q);
            H[i] += m * depth;
            G[i] += m * gloss;
            wet[i] = max(wet[i], m * drop);
          }
        }
        for (let i = 0; i < 207; i++) {
          let r = 3 + rand() ** 3 * 23;
          dab(rand() * N, rand() * N, r, r * (0.27 + 0.54 * rand()), rand() * PI, -r * (0.028 + 0.058 * rand()), rand() * 0.65 - 0.18);
        }
        for (let i = 0; i < 124; i++) {
          let x = rand() * N, y = rand() * N, t = (rand() - 0.5) * 0.81;
          for (let j = 0; j < 1 + rand() * 5; j++) {
            dab(x + rand() * 11, y + rand() * 6, 5 + rand() ** 2 * 46, 0.72 + rand() * 0.95, t + rand() * 0.09, -(0.08 + rand() * 0.135), -0.39 - rand() * 0.55);
          }
        }
        for (let i = 0; i < 450; i++) {
          const x = rand() * N, y = rand() * N;
          for (let j = 0; j < 7; j++) {
            const r = 1.2 + rand() ** 3 * 3.4;
            dab(x + rand() * 38, y + rand() * 14, r, r * (0.65 + 0.65 * rand()), rand() * PI, 0, 0, 0.62 + rand());
          }
        }
        return pack(N, H, G, wet, 194);
      }
      const micro = emboss(), macro = wear();
      const vary = `varying vec3 surfaceP,surfaceN;`;
      const common2 = `
 uniform sampler2D hideMap,wearMap;
 uniform vec4 finish;
 uniform vec3 touch;
 vec3 specNormal;
 float specStrength;
 uniform float specBase;
 // Blend the three projections in gradient space. All sizes are in metres.
 vec3 surfaceDetail(sampler2D pattern,vec3 p,vec3 w,out vec2 masks){
   vec4 a=texture2D(pattern,p.zy);
   vec4 b=texture2D(pattern,p.xz);
   vec4 c=texture2D(pattern,p.xy);
   masks=(a.ba*w.x+b.ba*w.y+c.ba*w.z);
   vec2 zero=vec2(128./255.);
   vec2 u=(a.rg-zero)*w.x,vv=(b.rg-zero)*w.y,t=(c.rg-zero)*w.z;
   return vec3(vv.x+t.x,u.y+t.y,u.x+vv.y)*2.;
 }
 float rub(vec3 p,vec3 extent){
   vec3 q=p/extent;
   return exp(-dot(q,q));
 }
 vec3 pinch(vec3 d,vec3 r,float depth){
   vec3 q=d/r;
   return (q/r)*(2.*depth*exp(-dot(q,q)));
 }
 `;
      const response = `
   vec3 p=surfaceP;
   vec3 w=abs(normalize(surfaceN)); w*=w;w*=w;w/=max(.001,w.x+w.y+w.z);
   vec2 microFinish,patina;
   vec3 fine=surfaceDetail(hideMap,p/finish.x,w,microFinish);
   vec3 aging=surfaceDetail(wearMap,p/.756+vec3(.143,.079,.32),w,patina);
   float hand=0.,damp=0.;
   vec3 compression=vec3(0.);
   #ifdef MOVING_TRIM
     float rimBand=smoothstep(.115,.155,length(p.xy));
     hand=touch.x*rimBand*exp(-pow(abs((abs(p.y)-.046)/.087),2.));
   #else
     // The pull, elbow rest and sill have contact polish. The upper
     // crash pad has a few shallow, oblique thumb-size impressions.
     hand=touch.x*(rub(p-vec3(-.386,.734,-.344),vec3(.055,.122,.114))+
          .68*rub(p-vec3(-.444,.906,-.183),vec3(.036,.054,.143))+
          .87*rub(p-vec3(-.412,.656,-.109),vec3(.058,.046,.179))+
          .72*rub(p-vec3(.324,.79,-.67),vec3(.14,.08,.063)));
     damp=touch.y*patina.y*(1.-smoothstep(.76,.889,p.y));
     compression=touch.z*(
       pinch(p-vec3(.399,.917,-.724),vec3(.016,.03,.014),.00073)+
       pinch(p-vec3(.423,.912,-.719),vec3(.008,.025,.013),.00031)+
       pinch(p-vec3(.696,.93,-.824),vec3(.043,.048,.024),.00086)+
       pinch(p-vec3(.561,.921,-.728),vec3(.026,.034,.011),.00032)+
       pinch(p-vec3(-.446,.916,-.377),vec3(.019,.013,.022),.00077)+
       pinch(p-vec3(-.444,.923,-.532),vec3(.017,.018,.009),.00052));
   #endif
   float polished=clamp(hand*(.88+.84*patina.x),0.,1.);
   vec3 g=finish.y*fine*(1.-.52*polished)+finish.z*aging+compression;
   roughnessFactor=clamp(roughnessFactor+
         finish.w*(1.34*(patina.x-.5)+.78*(microFinish.x-.5))-
         .105*polished-.24*damp,.235,.96);
   // Surface gradient in view space. The diffuse normal stays intact.
   vec3 dr=dFdx(-vViewPosition),ds=dFdy(-vViewPosition);
   vec3 ar=cross(ds,normal),as=cross(normal,dr);
   float area=dot(dr,ar);
   vec3 grad=(dot(dFdx(surfaceP),g)*ar+dot(dFdy(surfaceP),g)*as)*sign(area)/max(abs(area),1.e-10);
   specNormal=normalize(normal-grad);
   // Suppress the uniform sheen of a perfectly clean dielectric. The mask
   // describes the specular intensity of the grain and contact surfaces.
   float grainMask=clamp(1.0+.45*(.5-microFinish.x)+.9*(.5-patina.x),.55,1.45);
   specStrength=clamp(specBase*grainMask+.102*polished+.31*damp,.066,1.);
 `;
      const direct = T2.ShaderChunk.lights_physical_pars_fragment.replace(
        "vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );",
        `float specLit = min(1., max(0.,dot(specNormal,directLight.direction))/max(.00001,dotNL));
    float specView = smoothstep(0.,.04,dot(specNormal,geometryViewDir));
    vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, specNormal, material ) * specStrength * specLit * specView;`
      );
      function apply(m, params, contacts = [0, 0, 0], mobile = false, gloss = m.metalness > 0.3 ? 0.81 : mobile ? 0.52 : 0.325) {
        m.customProgramCacheKey = () => mobile ? "trimLocal5" : "trimFixed5";
        m.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, {
            specBase: { value: gloss },
            hideMap: { value: micro },
            wearMap: { value: macro },
            finish: { value: new T2.Vector4(...params) },
            touch: { value: new T2.Vector3(...contacts) }
          });
          shader.vertexShader = vary + "\n" + shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\n" + (mobile ? "surfaceP=transformed;surfaceN=objectNormal;" : "surfaceP=(modelMatrix*vec4(transformed,1.)).xyz; surfaceN=mat3(modelMatrix)*objectNormal;")
          );
          shader.fragmentShader = (mobile ? "#define MOVING_TRIM\n" : "") + vary + "\n" + common2 + shader.fragmentShader.replace("#include <lights_physical_pars_fragment>", direct).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + response);
        };
        return m;
      }
      return apply;
    }
    function mirrorOutline(side) {
      const s = new T.Shape();
      if (!side) {
        s.moveTo(-117, -27.5);
        s.bezierCurveTo(-60, -28.3, 60, -28.3, 117, -27.5);
        s.bezierCurveTo(127, -27.4, 132, -23.5, 133, -16);
        s.bezierCurveTo(134.3, -5, 133.7, 7, 131, 16);
        s.bezierCurveTo(128.8, 24.6, 123, 27, 114, 27.2);
        s.bezierCurveTo(52, 28.5, -52, 28.5, -114, 27.2);
        s.bezierCurveTo(-123, 27, -128.8, 24.6, -131, 16);
        s.bezierCurveTo(-133.7, 7, -134.3, -5, -133, -16);
        s.bezierCurveTo(-132, -23.5, -127, -27.4, -117, -27.5);
      } else {
        s.moveTo(-73, -43.8);
        s.bezierCurveTo(-24, -45, 33, -45, 69, -43.7);
        s.bezierCurveTo(83, -43.2, 90, -39.2, 91.7, -27);
        s.bezierCurveTo(93.7, -13, 94, 5, 91.9, 17);
        s.bezierCurveTo(89.3, 34.4, 81, 39, 66, 40.5);
        s.bezierCurveTo(30, 44.1, -28, 45.8, -67, 44.6);
        s.bezierCurveTo(-81.3, 44.2, -85, 41.2, -87.5, 28);
        s.bezierCurveTo(-90.7, 12, -92.1, -7, -92.8, -26);
        s.bezierCurveTo(-93.1, -39, -86.9, -43.4, -73, -43.8);
      }
      const path = s.getPoints(10);
      path.pop();
      if (side < 0) {
        path.reverse();
        for (const p of path) p.x = -p.x;
      }
      return path;
    }
    function mirrorMould(parent, material, name, path, rings, cap = false) {
      const pts = [], indices = [], n = path.length;
      const rx = Math.max(...path.map((p) => Math.abs(p.x))), ry = Math.max(...path.map((p) => Math.abs(p.y)));
      for (const [z, w2, h2, cx = 0, cy = 0] of rings) {
        const start = pts.length / 3;
        for (let j = 0; j < n; j++) {
          const a = start + j, b = start + (j + 1) % n, p = path[j];
          pts.push(1e-3 * (cx + w2 * p.x / rx), 1e-3 * (cy + h2 * p.y / ry), 1e-3 * z);
          if (start) indices.push(a - n, b - n, a, b - n, b, a);
        }
      }
      if (cap) for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const part = piece(parent, geo, material);
      part.name = name;
      return part;
    }
    function mirrorFace(parent, material, path, z, side) {
      const shape = new T.Shape(path.map((p) => p.clone().multiplyScalar(1e-3)));
      const geo = new T.ShapeGeometry(shape), { position, uv } = geo.attributes;
      const midX = 0.5 - 0.237 * side, midY = side ? 0.429 : 0.538;
      const w2 = side ? 0.186 : 0.267, h2 = side ? 0.089 : 0.0564;
      const covX = side ? 0.301 : 0.5, covY = side ? 0.54 : 0.38;
      for (let i = 0; i < position.count; i++)
        uv.setXY(i, midX - covX * position.getX(i) / w2, midY + covY * position.getY(i) / h2);
      const glass = piece(parent, geo, material, 0, 0, z);
      glass.userData.reflect = true;
      glass.name = side ? "Door mirror glass" : "Interior mirror glass";
      return glass;
    }
    function mirrorFoot(c, assembly, k, black, rubber, trim) {
      const doorX = k < 0 ? -0.491 : 1.142;
      const sail = group(c, doorX, 0, 0);
      sail.rotation.y = -k * Math.PI / 2;
      const flushEdge = new T.CubicBezierCurve(
        new T.Vector2(0.915, 1.067),
        new T.Vector2(0.993, 0.981),
        new T.Vector2(0.959, 0.945),
        new T.Vector2(0.837, 0.943)
      );
      const edge = flushEdge.getPoints(32);
      const shape = new T.Shape();
      shape.moveTo(-k * 1.055, 0.928);
      for (const p of edge) shape.lineTo(-k * p.x, p.y);
      shape.lineTo(-k * 0.837, 0.928);
      shape.closePath();
      const cover2 = new T.ExtrudeGeometry(shape, {
        depth: 0.012,
        bevelThickness: 4e-3,
        bevelSize: 32e-4,
        bevelSegments: 5
      });
      const pos = cover2.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i), z = pos.getZ(i);
        const t = T.MathUtils.smoothstep(y, 0.944, 1.022);
        pos.setZ(i, z + t * (0.011 + 0.33 * z));
      }
      cover2.computeVertexNormals();
      const plate = piece(sail, cover2, rubber, 0, 0, -5e-3);
      plate.name = "Door mirror \u2022 sail";
      const pad = group(assembly, doorX, 0, 0);
      pad.rotation.y = k * Math.PI / 2;
      function section(coords) {
        const outline = coords.getPoints(8);
        outline.pop();
        if (k < 0) {
          outline.reverse();
          for (const p of outline) p.x = -p.x;
        }
        return outline;
      }
      const tri = new T.Shape();
      tri.moveTo(-0.92, -1);
      tri.lineTo(0.92, -1);
      tri.quadraticCurveTo(1, -1, 0.935, -0.897);
      tri.lineTo(-0.505, 0.95);
      tri.quadraticCurveTo(-0.576, 1.04, -0.621, 0.904);
      tri.lineTo(-0.995, -0.82);
      tri.quadraticCurveTo(-1, -1, -0.92, -1);
      const flange = section(tri);
      mirrorMould(pad, black, "Door gasket", flange, [
        [-3, 86, 75, k * 956, 1009],
        [1, 86, 75, k * 956, 1009],
        [4, 84, 73, k * 956, 1009]
      ], true);
      mirrorMould(pad, rubber, "Mirror mounting plate", flange, [
        [3, 84, 73, k * 956, 1009],
        [7, 83, 72, k * 956, 1009],
        [10, 81, 69, k * 956, 1008],
        [11, 76, 64, k * 956, 1006],
        [11.3, 1, 1, k * 948, 992]
      ], true);
      const root = new T.Shape();
      root.moveTo(-0.86, -1);
      root.lineTo(0.66, -1);
      root.bezierCurveTo(0.97, -0.99, 1, -0.72, 0.995, -0.38);
      root.bezierCurveTo(0.99, 0.31, 0.52, 0.954, -0.09, 0.995);
      root.bezierCurveTo(-0.62, 1.04, -0.89, 0.78, -0.946, 0.22);
      root.lineTo(-1, -0.795);
      root.quadraticCurveTo(-1, -1, -0.86, -1);
      const wedge = section(root);
      mirrorMould(pad, trim, "Fixed mirror pedestal", wedge, [
        [6, 58, 43, k * 943, 990],
        [11, 56, 42.5, k * 942, 990.5],
        [15, 53, 41, k * 940, 991],
        [18, 51, 40, k * 939, 991.5],
        [19.1, 50, 39.2, k * 939, 992]
      ], true);
      mirrorMould(pad, black, "Pivot joint", wedge, [
        [18, 50.4, 39.5, k * 939, 992],
        [19.7, 49.8, 39, k * 939, 992],
        [21, 50, 39.5, k * 938, 992]
      ]);
      mirrorMould(pad, trim, "Folding shell shoulder", wedge, [
        [20.4, 50, 39.5, k * 938, 992],
        [21.5, 51.2, 40.5, k * 937, 992],
        [27, 47, 41, k * 938, 992.5],
        [35, 44, 43, k * 938, 994],
        [44, 40, 47, k * 937, 998],
        [51, 37, 51.5, k * 937, 1002.5],
        [62, 34, 54, k * 934, 1006],
        [77, 31, 49, k * 930, 1009],
        [87, 25, 42, k * 924, 1011]
      ], true);
      mirrorMould(pad, rubber, "Lower return under the rim", mirrorOutline(0), [
        [10, 47, 4.2, k * 936, 951],
        [22, 48, 4.6, k * 932, 951.5],
        [45, 47, 4.9, k * 927, 952],
        [69, 42, 4.7, k * 921, 953.3],
        [88, 30, 3.8, k * 916, 955.5]
      ], true);
    }
    function addMirrorWeather(T2, m, panel, k, finish, lightUniforms2) {
      let seed = k < 0 ? 1387045 : 80513;
      const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      const scope = (a, b) => a + (b - a) * rand();
      const tau = Math.PI * 2, sin2 = Math.sin, cos2 = Math.cos, clamp2 = (x) => Math.max(0, Math.min(1, x));
      const panelZ = panel.position.z;
      panel.geometry.computeBoundingBox();
      const bounds = panel.geometry.boundingBox, hw = 0.5 * (bounds.max.x - bounds.min.x), hh = 0.5 * (bounds.max.y - bounds.min.y);
      const old = panel.material;
      const add = (name, g, mat) => {
        const mesh = new T2.Mesh(g, mat);
        mesh.name = name;
        mesh.receiveShadow = mesh.castShadow = true;
        m.add(mesh);
        return mesh;
      };
      const W = 512, H = 256, heights = new Float32Array(W * H), rgba = new Uint8ClampedArray(W * H * 4);
      function drop(x, y, r, stretch, lean, amp) {
        const R = r * stretch, phase = rand() * tau;
        const left = Math.max(0, Math.floor((x - 1.6 * r + hw) * W / (2 * hw)));
        const right = Math.min(W - 1, Math.ceil((x + 1.6 * r + hw) * W / (2 * hw)));
        const bottom = Math.max(0, Math.floor((y - 1.18 * R + hh) * H / (2 * hh)));
        const top = Math.min(H - 1, Math.ceil((y + 1.18 * R + hh) * H / (2 * hh)));
        for (let j = bottom; j <= top; j++) {
          const v = ((j + 0.5) * hh * 2 / H - hh - y) / R;
          for (let i = left; i <= right; i++) {
            const u2 = ((i + 0.5) * hw * 2 / W - hw - x) / r - v * lean;
            const z = 1 - v * v - u2 * u2 * (1 + 0.29 * v + 0.13 * sin2(3 * v + phase) + 0.075 * cos2(7 * u2 + v));
            if (z <= 0) continue;
            const h2 = amp * r * z * (1.16 - 0.16 * z);
            const index = i + j * W;
            heights[index] = Math.max(heights[index], h2);
          }
        }
      }
      for (let i = 0; i < 237; i++) {
        const edge = rand();
        let x = scope(-hw, hw), y = scope(-hh, hh);
        if (edge < 0.25) x = k * (hw - 0.033 * rand() ** 1.5);
        else if (edge < 0.46) y = hh - 0.025 * rand() ** 1.35;
        const r = 33e-5 + 173e-5 * rand() ** 3;
        const lean = scope(-0.35, 0.16) * k;
        drop(x, y, r, scope(0.82, 1.42), lean, scope(0.21, 0.56));
        if (r > 12e-4 && rand() < 0.37) {
          drop(x + lean * r, y + r * 1.28, r * 0.55, scope(1.34, 2.1), lean * 0.58, 0.4);
          drop(x + scope(-1.7, 1.7) * r, y + scope(1.7, 3.8) * r, r * 0.28, 1.16, -lean, 0.34);
        }
      }
      const shellSeed = seed;
      seed = k < 0 ? 839273 : 682101;
      const salt = new Float32Array(W * H), mist = new Float32Array(W * H);
      const residue = new Uint8ClampedArray(W * H * 4);
      function stain(x, y, rx, ry, angle, power, irregularity) {
        const c = cos2(angle), s = sin2(angle), phase = rand() * tau;
        const dx = Math.abs(c * rx) + Math.abs(s * ry), dy = Math.abs(c * ry) + Math.abs(s * rx);
        const left = Math.max(0, Math.floor((x - 1.42 * dx + hw) * W / (2 * hw)));
        const right = Math.min(W - 1, Math.ceil((x + 1.42 * dx + hw) * W / (2 * hw)));
        const bottom = Math.max(0, Math.floor((y - 1.42 * dy + hh) * H / (2 * hh)));
        const top = Math.min(H - 1, Math.ceil((y + 1.42 * dy + hh) * H / (2 * hh)));
        for (let j = bottom; j <= top; j++) for (let i = left; i <= right; i++) {
          const X = (i + 0.5) * 2 * hw / W - hw - x, Y = (j + 0.5) * 2 * hh / H - hh - y;
          const u2 = (c * X + s * Y) / rx, v = (-s * X + c * Y) / ry;
          const a = sin2(4.6 * u2 + phase + cos2(6 * v)), b = sin2(9.7 * v - 2 * u2 + phase), e = cos2(17 * u2 + 13 * v - phase);
          const d = Math.hypot(u2, v) + irregularity * (0.116 * a + 0.064 * b + 0.034 * e);
          if (d > 1.3) continue;
          const line = Math.exp(-((d - 0.925) ** 2) / 0.022);
          const grain = 0.76 + 0.13 * e + 0.21 * rand(), body = clamp2((1.012 - d) * 3.1);
          const amount = power * grain * (0.19 * body + line * clamp2(0.46 + 0.49 * b + 0.37 * a));
          const n = j * W + i;
          salt[n] = Math.max(salt[n], amount);
          mist[n] = Math.max(mist[n], power * body * (0.55 + 0.25 * a + 0.2 * b) * grain);
        }
      }
      for (let i = 0; i < 33; i++) {
        const x = k * scope(-0.072, 0.09), y = scope(-0.048, 0.025);
        const r = scope(22e-4, 0.0108), tilt2 = k * scope(-0.2, 0.46);
        stain(x, y, r, r * scope(0.61, 1.9), tilt2, scope(0.23, 0.71), 1);
      }
      for (const [x, y, rx, ry, tilt2, opacity] of [
        [0.055, -0.032, 0.044, 0.019, -0.17, 0.73],
        [0.079, -4e-3, 0.016, 0.045, -0.26, 0.51],
        [0.017, -0.018, 0.032, 6e-3, 0.37, 0.45],
        [-0.045, -0.04, 0.041, 0.013, 0.26, 0.56],
        [0.026, -0.036, 0.031, 9e-3, -0.15, 0.42],
        [-0.021, -0.015, 7e-3, 0.021, 0.34, 0.52]
      ]) stain(k * x + scope(-3e-3, 3e-3), y, rx, ry, k * tilt2, opacity, 1.35);
      const beads = [
        [68, -25, 3.8, 1.24, 17, 1],
        [42, -12, 3.2, 1.18, 11, 0],
        [22, -33, 3.7, 1.23, 8, 1],
        [-12, -19, 2.7, 1.08, 14, 0],
        [-46, -28, 2.9, 1.17, 6, 0],
        [-61, 5, 2.4, 1.02, 0, 1],
        [62, 8, 3, 1.24, 12, 0],
        [31, 21, 2.55, 1.1, 0, 1],
        [5, 4, 2.3, 1.06, 5, 0],
        [81, -6, 2.8, 1.14, 8, 0],
        [-31, 18, 2.3, 1.11, 4, 0],
        [46, -34, 2.1, 1.09, 0, 0]
      ];
      for (const [X, Y, R, stretch, L, pair] of beads) {
        const x = k * X * 1e-3 + scope(-35e-4, 35e-4), y = Y * 1e-3 + scope(-22e-4, 22e-4);
        const r = R * 1e-3 * scope(0.92, 1.09), length = L * 1e-3;
        const lean = -k * scope(0.14, 0.46);
        drop(x, y, r, stretch, lean * 0.57, scope(0.52, 0.71));
        if (pair) drop(x + k * r * 0.95, y + r * 0.48, r * 0.78, 1.13, -lean * 0.4, 0.54);
        if (length > 0) {
          const wave = rand() * tau;
          for (let d = r * 0.52; d < length; d += 48e-5) {
            const f = d / length, z = wave + f * 7.7;
            const dx = d * lean + 4e-4 * sin2(z) + 13e-5 * sin2(z * 2.7);
            const breadth = (0.15 + 0.45 * (1 - f) ** 3 + 0.06 * cos2(z)) * r;
            drop(x + dx, y + d, breadth, 1.68, lean * 0.3, 0.24 + 0.19 * (1 - f));
          }
          stain(x + lean * length * 0.4, y + length * 0.43, r * 0.92, length * 0.72, -lean * 0.91, 0.72, 0.95);
          drop(x + lean * (length + 2e-3), y + length + 22e-4, r * 0.27, 1.13, lean, 0.42);
        }
        for (let i = 0; i < 4; i++) {
          const a = tau * rand(), dist = r * scope(1.38, 3.89);
          drop(x + dist * cos2(a), y + dist * sin2(a), r * scope(0.15, 0.43), scope(0.83, 1.41), lean, 0.45);
        }
      }
      for (let i = 0; i < 180; i++) {
        const q = i / 180;
        const r = 11e-4 + 74e-5 * sin2(q * 37) + 28e-5 * sin2(q * 71 + 2);
        if (r > 64e-5) drop(k * (q - 0.5) * 0.167, -hh + 39e-5, r * 1.6, 0.93, 0.12, 0.43);
        if (q < 0.62 && r > 1e-3) drop(k * (hw - 34e-5), -0.037 + q * 0.087, 0.58 * r, 1.92, -0.1, 0.38);
      }
      seed = shellSeed;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const index = j * W + i, h2 = heights[index];
        const nx = heights[j * W + Math.max(i - 1, 0)] - heights[j * W + Math.min(i + 1, W - 1)];
        const ny = heights[Math.max(j - 1, 0) * W + i] - heights[Math.min(j + 1, H - 1) * W + i];
        const cover2 = clamp2(0.19 * (Math.abs(nx) + Math.abs(ny)) / 19e-5 + h2 / 165e-6);
        rgba[index * 4] = 128 + 125 * nx * W / (4 * hw);
        rgba[index * 4 + 1] = 128 + 125 * ny * H / (4 * hh);
        rgba[index * 4 + 2] = 255 * h2 / 167e-5;
        rgba[index * 4 + 3] = 255 * cover2;
        const steep = Math.hypot(nx * W / (4 * hw), ny * H / (4 * hh));
        residue[index * 4] = 255 * salt[index];
        residue[index * 4 + 1] = 255 * mist[index];
        residue[index * 4 + 2] = 255 * cover2 * clamp2(steep * 1.52) * clamp2(1.15 - h2 / 94e-5);
        residue[index * 4 + 3] = 255 * clamp2(steep);
      }
      function data(bytes, name) {
        const map = new T2.DataTexture(new Uint8Array(bytes.buffer), W, H, T2.RGBAFormat);
        map.name = name + (k < 0 ? " \u2022 driver" : " \u2022 passenger");
        map.generateMipmaps = true;
        map.minFilter = T2.LinearMipmapLinearFilter;
        map.magFilter = T2.LinearFilter;
        map.anisotropy = 4;
        map.needsUpdate = true;
        return map;
      }
      const surface = new T2.MeshStandardMaterial({
        map: old.map,
        color: old.color.clone(),
        roughness: 0.27,
        metalness: 0,
        roughnessMap: data(rgba, "Mirror \u2022 liquid profile"),
        metalnessMap: data(residue, "Mirror \u2022 evaporation and contact")
      });
      surface.name = "Cold coated side glass";
      surface.customProgramCacheKey = () => "wetMirrorGlass-v7-" + k + "-" + hw + "-" + hh;
      surface.onBeforeCompile = (shader) => {
        shader.vertexShader = "varying vec2 mirrorMm;\n" + shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nmirrorMm=position.xy;"
        );
        shader.fragmentShader = `
      const vec2 mirrorSize=vec2(${hw},${hh});
      varying vec2 mirrorMm;
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", "float roughnessFactor=roughness;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=metalness;").replace("#include <map_fragment>", `
        vec2 wetUV=.5+.5*mirrorMm/mirrorSize;
        vec4 cap=texture2D(roughnessMap,wetUV,-.37);
        vec4 traceWater=texture2D(metalnessMap,wetUV,-.28);
        vec2 slope=(cap.rg-vec2(128./255.))*2.04;
        vec3 plainMirror=texture2D(map,vMapUv).rgb;
        vec3 glassTint=diffuseColor.rgb;
        diffuseColor.rgb=vec3(0.);
      `).replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        // Use the physical panel axes, since the reflected camera crop is
        // mirrored horizontally and has a different aspect from the panel.
        vec3 xAxis=normalize(dFdx(-vViewPosition)*dFdy(mirrorMm.y)-
                             dFdy(-vViewPosition)*dFdx(mirrorMm.y));
        vec3 yAxis=normalize(cross(normal,xAxis));
        vec3 capN=normalize(normal+slope.x*xAxis+slope.y*yAxis);
        vec3 incident=-normalize(vViewPosition);
        vec3 transmitted=refract(incident,capN,1./1.333);
        vec3 flatRay=refract(incident,normal,1./1.333);
        vec3 bend=transmitted-flatRay;
        vec2 delta=vec2(dot(bend,xAxis),dot(bend,yAxis));
        // The reflected scene is far behind the small water lens. Sample a
        // wide ray bundle so the treeline can be inverted inside the bead,
        // even at the bottom of the reflected road. All taps use the live map.
        vec2 offset=delta*vec2(-.66,2.11)/(1.+1.47*length(delta));
        vec2 samplePoint=clamp(vMapUv+offset,vec2(.002),vec2(.998));
        vec3 refracted=texture2D(map,samplePoint).rgb;
        vec3 peripheral=texture2D(map,clamp(samplePoint+.23*offset,vec2(.002),vec2(.998))).rgb;
        refracted=mix(refracted,peripheral,.22);
        float coverage=smoothstep(.014,.69,cap.a);
        float fresnelWet=.0204+.9796*pow(1.-clamp(dot(-incident,capN),0.,1.),5.);
        float edgeDistance=min(mirrorSize.x-abs(mirrorMm.x),mirrorSize.y-abs(mirrorMm.y));
        float seal=.83+.17*smoothstep(.0001,.0036,edgeDistance);
        // Deposits scatter the reflection and absorb a little more blue.
        vec3 softMirror=.25*(
          texture2D(map,vMapUv+vec2(.005,.021)).rgb+
          texture2D(map,vMapUv-vec2(.005,.021)).rgb+
          texture2D(map,vMapUv+vec2(.009,-.013)).rgb+
          texture2D(map,vMapUv-vec2(.009,-.013)).rgb);
        float deposits=clamp(.91*traceWater.r+.33*traceWater.g,0.,1.);
        vec3 stained=mix(plainMirror,softMirror,clamp(.51*traceWater.g+.24*deposits,0.,.61));
        stained*=vec3(1.)-vec3(.39,.46,.54)*deposits;
        float contact=clamp(.49*traceWater.b+.12*traceWater.a,0.,.64);
        vec3 returningRay=mix(stained,refracted*(1.-fresnelWet),coverage)
                          *glassTint*seal*(1.-contact);
        normal=capN;
        // The roughness floor broadens subpixel glints while lamp intensity,
        // angle of incidence and occlusion remain controlled by the scene.
        roughnessFactor=mix(.32,.204,cap.b);
      `).replace(
          "vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;",
          "vec3 outgoingLight=returningRay+reflectedLight.directSpecular*(.016+.47*coverage);"
        );
      };
      panel.material = surface;
      panel.userData.reflect = true;
      const verts = [], colors = [], faces = [];
      const source = new T2.IcosahedronGeometry(1, 1);
      const samples = source.attributes.position;
      function crust(x, y, z, rx, ry, rz, rot, tone) {
        const phase = tau * rand(), c = cos2(rot), s = sin2(rot);
        for (let i = 0; i < samples.count; i++) {
          const a = samples.getX(i), b = samples.getY(i), d = samples.getZ(i);
          const n = 1 + 0.113 * sin2(a * 7 + b * 4 + phase) * cos2(d * 3 - b * 5) + 0.095 * cos2(a * 3 + d * 6 + phase * 2);
          const X = rx * (a + 0.088 * b * d) * n, Y = ry * (b + 0.16 * a * d) * n;
          const vx = x + c * X - s * Y, vy = y + s * X + c * Y, vz = z + rz * d * n;
          const tint = tone * (0.84 + 0.16 * b) * (0.94 + 0.06 * n);
          faces.push(verts.length / 3);
          verts.push(vx, vy, vz);
          colors.push(tint * 0.952, tint * 0.973, tint);
        }
      }
      function deposit(x, y, z, angle, length, thickness, depth) {
        const c = cos2(angle), s = sin2(angle);
        const count = Math.ceil(length / (thickness * 1.5)) + 2;
        for (let i = 0; i < count; i++) {
          let f = i / (count - 1), along = (f - 0.5) * length;
          let radius = thickness * (0.54 + 0.46 * sin2(Math.PI * f)) * scope(0.78, 1.17);
          const spread = thickness * scope(-0.34, 0.34);
          const X = x + c * along - s * spread, Y = y + s * along + c * spread;
          crust(
            X,
            Y,
            z + scope(-0.23, 0.17) * depth,
            scope(1.07, 1.91) * radius,
            radius,
            depth * scope(0.73, 1.21),
            angle + scope(-0.29, 0.29),
            scope(0.48, 0.69)
          );
          if (rand() < 0.74) {
            const t = radius * scope(0.37, 0.84);
            crust(X + scope(-1, 1) * radius, Y + scope(-0.9, 0.45) * radius, z + 0.55 * depth, t * 1.26, t, t, angle, scope(0.47, 0.67));
          }
        }
      }
      const sideShift = scope(-5e-3, 5e-3);
      deposit(k * (0.054 + sideShift), 0.0583, 0.014, -0.072 * k, 0.052, 46e-4, 0.011);
      deposit(k * (0.015 + sideShift), 0.0601, 0.01, -0.041 * k, 0.018, 22e-4, 68e-4);
      deposit(-k * scope(0.033, 0.061), 0.0601, 0.019, 0, 0.022, 26e-4, 6e-3);
      deposit(k * 0.089, 0.054, 0.024, -k * 0.39, 0.016, 39e-4, 68e-4);
      deposit(k * 0.058, 0.0575, 0.033, -0.095 * k, 0.039, 38e-4, 55e-4);
      deposit(-k * 0.029, 0.06, 0.033, 3e-3 * k, 0.014, 21e-4, 42e-4);
      deposit(k * scope(0.045, 0.056), 0.0438, panelZ + 4e-4, -0.073 * k, 0.04, 211e-5, 174e-5);
      deposit(k * 0.077, 0.0402, panelZ, -0.22 * k, 0.01, 151e-5, 173e-5);
      deposit(-k * scope(0.015, 0.048), hh + 13e-4, panelZ, -0.02, 0.016, 156e-5, 141e-5);
      deposit(k * 0.1073, 0.021, 0.016, Math.PI * 0.5, 0.03, 348e-5, 67e-4);
      deposit(k * 0.108, 5e-3, 0.031, Math.PI * 0.5, 0.012, 228e-5, 57e-4);
      deposit(k * 0.0927, 0.022, panelZ - 43e-5, Math.PI * 0.5, 0.018, 205e-5, 192e-5);
      deposit(k * (hw + 17e-4), -9e-3, panelZ - 5e-4, Math.PI * 0.5, 9e-3, 148e-5, 143e-5);
      source.dispose();
      const snowGeo = new T2.BufferGeometry();
      snowGeo.setAttribute("position", new T2.Float32BufferAttribute(verts, 3));
      snowGeo.setAttribute("color", new T2.Float32BufferAttribute(colors, 3));
      snowGeo.setIndex(faces);
      snowGeo.computeVertexNormals();
      const powder = finish(
        new T2.MeshStandardMaterial({ color: 16777215, roughness: 0.798, vertexColors: true }),
        [0.043, 0.095, 0.045, 0.153],
        [0, 0, 0],
        false,
        0.33
      );
      add("Wind-packed snow on mirror shell", snowGeo, powder);
    }
