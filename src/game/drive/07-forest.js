// @module: генерация леса вдоль трассы (первую строку build.mjs срезает; исходник — legacy v93)
    function buildForest(THREE, scene, roadX2, lightUniforms2, widening = outerWidening, surface = null) {
      let seed = 277390421;
      function rand() {
        seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
        return seed / 4294967296;
      }
      const between = (lo, hi) => lo + (hi - lo) * rand(), int = (n) => rand() * n | 0;
      const tau = Math.PI * 2, sin2 = Math.sin, cos2 = Math.cos;
      function sheet(w2, h2) {
        const canvas = document.createElement("canvas");
        canvas.width = w2;
        canvas.height = h2;
        return canvas.getContext("2d");
      }
      function atlas(ctx, wrap = false) {
        const tex = new THREE.CanvasTexture(ctx.canvas);
        tex.premultiplyAlpha = true;
        tex.flipY = false;
        tex.anisotropy = 2;
        if (wrap) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        return tex;
      }
      function ink(q, r, g, b) {
        q.fillStyle = "rgb(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + ")";
      }
      function oval(q, x, y, w2, h2, ang = 0) {
        q.beginPath();
        q.ellipse(x, y, w2, h2, ang, 0, tau);
        q.fill();
      }
      function stroke(q, x, y, u2, v, r, c) {
        q.strokeStyle = c;
        q.lineWidth = r;
        q.beginPath();
        q.moveTo(x, y);
        q.lineTo(u2, v);
        q.stroke();
      }
      const needles = sheet(1024, 1024);
      function paintBough(q, variant) {
        const ridge = (u2) => 102 + 6 * cos2(u2 * 8 + variant) - 15 * sin2(u2 * Math.PI) + 26 * u2 * u2;
        q.save();
        q.beginPath();
        q.rect(5, 5, 502, 246);
        q.clip();
        q.lineCap = "round";
        const leaf = (x, y, r, d, tint) => {
          const dx = r * cos2(d), dy = r * sin2(d);
          stroke(q, x, y, x + dx, y + dy, 1.8, "#302f23");
          let v = between(0.65, 1.32) * tint;
          for (let side of [-1, 1]) {
            q.beginPath();
            for (let j = 0; j < 20; j++) {
              const a = j / 20, b = d + side * between(0.3, 1.42), l = between(4, 17) * (1 - 0.28 * a);
              q.moveTo(x + a * dx, y + a * dy);
              q.lineTo(x + a * dx + cos2(b) * l, y + a * dy + sin2(b) * l);
            }
            ink(q, v * 49, v * 64, v * 51);
            q.strokeStyle = q.fillStyle;
            q.lineWidth = between(0.85, 2.1);
            q.stroke();
            v *= 1.14;
          }
        };
        for (let i = 0; i < 45; i++) {
          const u2 = i / 45, x = u2 * 446 + 5, y = ridge(u2);
          stroke(q, x - 2, y, x + 13, ridge(u2 + 0.022), 12 * (1 - u2) + 2, "#48382e");
        }
        const clumps = [];
        for (let i = 0; i < 36; i++) {
          const u2 = i / 38, x = u2 * 446 + 4, y = ridge(u2);
          const len = (0.72 + 0.35 * sin2(Math.PI * u2)) * between(45, 133) * (1 - 0.59 * u2 * u2);
          const a = between(0.54, 1.72), dx = cos2(a) * len, dy = sin2(a) * len;
          stroke(q, x, y, x + dx, y + dy, 2.5, "#3b3426");
          for (let k = 0; k < 11; k++) {
            const f = k / 11, ang = a + (k % 2 * 2 - 1) * between(0.4, 1.3);
            leaf(x + dx * f, y + dy * f, between(15, 42) * (1 - 0.44 * f), ang, between(0.7, 1.1));
          }
          leaf(x + dx, y + dy, between(13, 25), a - 0.23, 1.1);
          const amount = variant < 6 ? 1 : 0.6;
          if (rand() < 0.77 * amount) clumps.push([x + dx * 0.42, y + dy * 0.42, len * 0.21 * amount, a - 0.33]);
        }
        for (let i = 0; i < 92; i++) {
          const u2 = i / 92;
          leaf(8 + u2 * 454, ridge(u2), between(18, 55), between(-1.6, 0.25), 1.1);
        }
        function snow(x, y, r, angle) {
          const size = r * between(0.89, 1.34);
          const brightness = between(0.9, 1.07);
          for (let j = 0; j < 12; j++) {
            const f = 1 - j / 12, g = 1 - f;
            const c = brightness * (125 + g * 121 + between(-6, 7));
            ink(q, c * 0.97, c * 0.995, c * 1.04);
            oval(
              q,
              x + between(-3, 3),
              y + (f - 0.5) * size * 0.88,
              Math.max(2, size * (1.12 - 0.4 * g * g) + between(-2, 3)),
              size * between(0.42, 0.64) * (1 - 0.52 * g),
              angle
            );
          }
        }
        for (const c of clumps) snow(...c);
        const weight = [1, 0.98, 0.62, 0.75, 1.1, 0.86, 0.27, 0.39][variant];
        for (let i = 0; i < 37; i++) {
          const u2 = i / 37, x = u2 * 459 + 6;
          const r = between(24, 49) * weight * (1 - 0.53 * u2 * u2);
          if (weight > 0.5 || rand() < 0.57)
            snow(x, ridge(u2) - r * 0.67 + between(-8, 7), r, between(-0.31, 0.43) + u2 * 0.16);
        }
        for (let j = 0; j < 280; j++) {
          const x = between(20, 467), y = ridge(x / 465) + between(-12, 64);
          const b = between(130, 234);
          ink(q, b, b, b + 4);
          oval(q, x, y, between(0.6, 2.6), between(0.5, 1.9));
        }
        q.restore();
      }
      for (let i = 0; i < 8; i++) {
        needles.save();
        needles.translate(i % 2 * 512, (i >> 1) * 256);
        paintBough(needles, i);
        needles.restore();
      }
      const crowns = sheet(1024, 1024);
      for (let t = 0; t < 4; t++) {
        const q = crowns;
        q.save();
        q.translate(t * 256, 0);
        q.beginPath();
        q.rect(5, 5, 246, 1014);
        q.clip();
        q.fillStyle = "#504339";
        q.beginPath();
        q.moveTo(121, 1018);
        q.lineTo(129, 9);
        q.lineTo(135, 1018);
        q.fill();
        const extent = [930, 570, 820, 985][t];
        for (let i = 0; i < 120; i++) {
          let m = i / 120, h2 = extent * (1 - m);
          const side = i % 2 ? 1 : -1;
          const len = 112 * Math.pow(1 - m, 0.65) * between(0.43, 1.13);
          q.save();
          q.translate(127 + sin2(h2 * 0.021) * 3, h2 + 12);
          q.scale(side, 1);
          q.rotate(between(-0.15, 0.42));
          const b = int(8);
          q.drawImage(
            needles.canvas,
            b % 2 * 512,
            (b >> 1) * 256,
            512,
            256,
            0,
            -len * 0.24,
            len,
            len * 0.7
          );
          q.restore();
        }
        q.restore();
      }
      const bark = sheet(256, 512);
      bark.fillStyle = "#806653";
      bark.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 13500; i++) {
        const x = rand() * 256, y = rand() * 512;
        const r = between(0.38, 1.53);
        ink(bark, 117 * r + 7, 96 * r + 10, 76 * r + 11);
        const w2 = between(0.6, 4), h2 = between(1.3, 17), a = between(-0.28, 0.25);
        oval(bark, x, y, w2, h2, a);
        if (y < 18) oval(bark, x, y + 512, w2, h2, a);
        if (y > 494) oval(bark, x, y - 512, w2, h2, a);
      }
      const boughTex = atlas(needles), crownTex = atlas(crowns), woodTex = atlas(bark, true);
      function material(map, barkMode, transition = false) {
        return new THREE.ShaderMaterial({
          uniforms: { ...lightUniforms2, forestAlbedo: { value: map } },
          side: barkMode ? THREE.FrontSide : THREE.DoubleSide,
          vertexShader: `
        ${LANTERN_VERTEX}
        attribute float shade;
        varying vec3 vSurface, vTreeNormal;
        varying vec2 vTreeUv;
        varying float vShade;
        ${transition ? "flat varying float vCover;" : ""}
        void main(){
          mat4 tree = modelMatrix * instanceMatrix;
          vec4 p = tree * vec4(position,1.);
          vSurface=p.xyz;
          vTreeNormal=normalize(mat3(tree)*normal);
          vTreeUv=uv;
          vShade=shade*instanceColor.r;
          gl_Position=projectionMatrix*viewMatrix*p;
#ifdef LANTERN_CURVE
          ${lastLantern ? "if(lanternArc.w>0. && -p.z>lanternArc.x)gl_Position=projectionMatrix*viewMatrix*vec4(lanternProject(p.xyz),p.w);" : ""}
#endif
          ${transition ? `
          // A whole tree shares its root and coverage, even across draws.
          // Positive tags select branches, negative tags the matching card.
          float tag=instanceColor.g;
          vCover=1.;
          if(tag!=0.){
            float radius=abs(tag);
            float halfWidth=radius<16.?4.:6.;
            float d=distance(tree[3].xz,cameraPosition.xz);
            float f=1.-smoothstep(radius-halfWidth,radius+halfWidth,d);
            vCover=tag>0.?f:f-1.;
            if(vCover==0.)gl_Position=vec4(2.,2.,2.,1.);
          }` : ""}
        }
      `,
          fragmentShader: `
        ${WORLD_LIGHT}
        uniform sampler2D forestAlbedo;
        varying vec3 vSurface, vTreeNormal;
        varying vec2 vTreeUv;
        varying float vShade;
        ${transition ? "flat varying float vCover;" : ""}
        void main(){
          vec4 sampleTree=texture2D(forestAlbedo,vTreeUv);
          ${transition ? `
          // Complementary screen-door masks keep depth writes opaque.
          // Both passes pick the same pixel, with no animated noise.
          if(abs(vCover)<1.){
            float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
            if(vCover>0.?n>=vCover:n<1.+vCover)discard;
          }` : ""}
          vec3 n=normalize(vTreeNormal);
          ${barkMode ? `
          vec3 base=sampleTree.rgb;
          float snowCover = smoothstep(.54,.91,n.y + .44*(base.g-.37));
          base=mix(base,vec3(.85,.87,.9),snowCover);
          ` : `
          if(sampleTree.a<0.37) discard;
          vec3 base=sampleTree.rgb/max(.001,sampleTree.a);
          n=normalize(n+vec3(0.,max(.0,base.g-.27)*.62,0.));
          `}
          vec3 albedo=base*base;
          vec3 col=albedo * vShade * winterLight(vSurface,n);
          // Pass the last rows of treetops into the same mist as the sky.
          vec3 ray=vSurface-cameraPosition;
          float d=length(ray);
          float dissolve=clearing*smoothstep(19.,76.,d)*smoothstep(.0,.21,ray.y/max(d,.01));
          gl_FragColor=vec4(winterFog(col*(1.-dissolve),vSurface),1.);
          #include <colorspace_fragment>
        }
      `
        });
      }
      const barkMaterial = material(woodTex, true), leafMaterial = material(boughTex, false), farMaterial = material(crownTex, false);
      function batch() {
        const points = [], normals = [], uvs = [], shades = [], indices = [];
        return {
          point(x, y, z, nx, ny, nz, u2, v, shade) {
            points.push(x, y, z);
            normals.push(nx, ny, nz);
            uvs.push(u2, v);
            shades.push(shade);
            return shades.length - 1;
          },
          quad(a, b, c, d) {
            indices.push(a, b, d, b, c, d);
          },
          get length() {
            return shades.length;
          },
          geometry() {
            const g = new THREE.BufferGeometry();
            function attr(name, ar, n) {
              g.setAttribute(name, new THREE.Float32BufferAttribute(ar, n));
            }
            attr("position", points, 3);
            attr("normal", normals, 3);
            attr("uv", uvs, 2);
            attr("shade", shades, 1);
            g.setIndex(indices);
            return g;
          }
        };
      }
      function stick(g, p, q, r0, r1, steps, shade) {
        const axis = q.clone().sub(p).normalize();
        const ref = Math.abs(axis.y) > 0.96 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        const a = ref.cross(axis).normalize(), b = axis.clone().cross(a);
        const dist = q.distanceTo(p), start = g.length;
        for (let i = 0; i <= steps; i++) {
          const theta = tau * i / steps;
          const f = a.clone().multiplyScalar(cos2(theta)).addScaledVector(b, sin2(theta));
          const u2 = i / steps * Math.max(0.2, 6 * r0);
          g.point(p.x + r0 * f.x, p.y + r0 * f.y, p.z + r0 * f.z, f.x, f.y, f.z, u2, p.y * 0.53, shade);
          g.point(q.x + r1 * f.x, q.y + r1 * f.y, q.z + r1 * f.z, f.x, f.y, f.z, u2, p.y * 0.53 + 0.53 * dist, shade);
          if (i) {
            let s = start + 2 * (i - 1);
            g.quad(s, s + 2, s + 3, s + 1);
          }
        }
      }
      function fir(g, base, theta, l, tip, b, shade) {
        const dx = cos2(theta), dz = sin2(theta), tilt2 = between(0.64, 1.11);
        const bend = between(-0.14, 0.14), sliceY = (b >> 1) * 0.25, sliceX = b % 2 * 0.5;
        for (const side of [-1, 1]) {
          const start = g.length;
          for (const u2 of [0, 0.5, 1]) {
            const mid = l * (u2 * 0.88 + u2 * u2 * 0.12);
            const x = base.x + mid * dx - bend * mid * u2 * dz, z = base.z + mid * dz + bend * mid * u2 * dx;
            const y = base.y + l * (tip * u2 - 0.18 * u2 * u2 + 0.035 * sin2(Math.PI * u2));
            const reach = l * (0.34 + 0.2 * sin2(Math.PI * u2));
            const nx = 0.43 * dx - 0.6 * side * dz, nz = 0.43 * dz + 0.6 * side * dx;
            for (let v = 0; v <= 1; v++) {
              const cross = (v - 0.3) * reach, sideDist = side * cross * sin2(tilt2);
              g.point(
                x - dz * sideDist,
                y - cross * cos2(tilt2),
                z + dx * sideDist,
                nx,
                0.72 - 0.48 * v,
                nz,
                sliceX + 0.5 * u2,
                sliceY + 0.25 * v,
                shade * (u2 < 0.1 ? 0.35 : 1) * (1 - v * 0.44)
              );
            }
          }
          g.quad(start, start + 2, start + 3, start + 1);
          g.quad(start + 2, start + 4, start + 5, start + 3);
        }
      }
      const V2 = (x, y, z) => new THREE.Vector3(x, y, z);
      const treeProfiles = [];
      function boughDepth(src) {
        const g = new THREE.BufferGeometry(), idx = [];
        const p = src.getAttribute("position"), t = src.getAttribute("uv");
        if (p.count % 6 !== 0) throw Error("branch layout");
        g.setAttribute("position", p);
        g.setAttribute("uv", t);
        for (let i = 0; i < p.count; i += 6) idx.push(i, i + 4, i + 1, i + 4, i + 5, i + 1);
        g.setIndex(idx);
        return g;
      }
      const mirrorTrunks = [];
      function tree(i) {
        const g = batch(), leaf = batch(), pine = i >= 5;
        const height = between(11.5, 16.3), radius = pine ? between(0.13, 0.25) : between(0.115, 0.19);
        const offsetX = between(-0.55, 0.55), offsetZ = between(-0.51, 0.51);
        function center(y) {
          return V2(offsetX * y / height + 0.03 * sin2(y * 0.94), y, offsetZ * y / height + 0.04 * cos2(y * 0.74));
        }
        treeProfiles[i] = { center, radius, height };
        const trunk = [-0.5, 0.2, 0.65, 1.85, 3.8, 6, 9, 11, height];
        for (let j = 1; j < trunk.length; j++) {
          const r = (y) => radius * (1 - y / height) * (y < 0 ? 1.7 : y < 0.6 ? 1.22 : 1) + 0.018;
          const a = trunk[j - 1], b = trunk[j];
          stick(g, center(a - 0.016), center(b + 0.016), r(a), r(b), 9, pine ? 0.89 : 0.58);
        }
        mirrorTrunks[i] = g.geometry();
        const start = pine ? between(5.1, 10.2) : between(0.85, 2.15);
        const span = between(1.77, 2.75);
        let angle = rand() * tau;
        for (let y = start; y < height; y += between(0.39, 0.84)) {
          const f = (height - y) / (height - start), count = 5 + int(4);
          const length = span * Math.pow(f, 0.69) * between(0.77, 1.23);
          angle += between(0.32, 1.05);
          for (let k = 0; k < count; k++) {
            const a = tau * k / count + angle + between(-0.25, 0.25);
            const b = rand() < 0.13 ? 6 + int(2) : int(6);
            const len = length * between(0.67, 1.13);
            const p = center(y + between(-0.19, 0.19));
            fir(leaf, p, a, len, between(-0.13, 0.22) + 0.2 * (1 - f), b, between(0.48, 0.97));
            if (y < 5 && k % 2 === 0) {
              const base = p.clone().add(V2(0.38 * len * cos2(a), -0.02, 0.38 * len * sin2(a)));
              fir(leaf, base, a + between(-0.93, 0.93), len * 0.61, between(-0.25, 0.03), 6 + int(2), 0.62);
            }
          }
        }
        for (let y = between(0.6, 2.4); y < start + 1.5; y += between(0.33, 0.84)) {
          const count = 2 + int(4);
          for (let k = 0; k < count; k++) {
            const a = rand() * tau, L = y > 2 ? between(0.18, 1.88) : between(0.13, 0.46);
            const p = center(y + between(-0.2, 0.2));
            const delta = V2(L * cos2(a), L * between(-0.23, 0.56), L * sin2(a));
            const mid = p.clone().addScaledVector(delta, 0.51), q = p.clone().add(delta);
            mid.y += between(-0.13, 0.12);
            q.y += between(-0.12, 0.18);
            stick(g, p, mid, 0.037, 0.023, 4, 0.9);
            stick(g, mid, q, 0.024, 4e-3, 4, 0.93);
            for (let t = 0; t < 3 && L > 0.5; t++) {
              const root = p.clone().lerp(mid, between(0.8, 1.05));
              const dir = a + between(-1.38, 1.38), r = between(0.13, 0.64);
              stick(g, root, root.clone().add(V2(cos2(dir) * r, between(-0.23, 0.41), sin2(dir) * r)), 0.014, 2e-3, 3, 0.91);
            }
          }
        }
        return [[g.geometry(), barkMaterial], [leaf.geometry(), leafMaterial]];
      }
      function underbrush() {
        const g = batch();
        for (let i = 0; i < 8; i++) {
          const a = rand() * tau, h2 = between(0.39, 1.2), reach = between(0.23, 0.94);
          const base = V2(between(-0.19, 0.19), -0.17, between(-0.18, 0.18));
          const head = V2(cos2(a) * reach, h2, sin2(a) * reach);
          stick(g, base, head, 0.017, 3e-3, 3, 0.59);
          for (let j = 0; j < 4; j++) {
            const p = base.clone().lerp(head, between(0.35, 0.9));
            const b = a + between(-1.7, 1.7);
            stick(g, p, p.clone().add(V2(0.21 * cos2(b), between(0.1, 0.43), 0.21 * sin2(b))), 9e-3, 1e-3, 3, 0.7);
          }
        }
        return [[g.geometry(), barkMaterial]];
      }
      function far(idx) {
        const g = batch();
        for (let i = 0; i < 2; i++) {
          const a = Math.PI * 0.5 * i, dx = cos2(a), dz = sin2(a);
          const start = g.length;
          for (let j = 0; j <= 2; j++) {
            const v = j - 1;
            const x = v * 2.83 * dx, z = v * 2.83 * dz;
            const u2 = (idx + j * 0.5) / 4;
            g.point(x, -0.3, z, v * dx, 0.61, v * dz, u2, 1, 0.62);
            g.point(x, 16, z, v * dx, 0.91, v * dz, u2, 0, 0.62);
          }
          g.quad(start, start + 2, start + 3, start + 1);
          g.quad(start + 2, start + 4, start + 5, start + 3);
        }
        return [[g.geometry(), farMaterial]];
      }
      const variants = Array.from({ length: 9 }, (_, i) => tree(i));
      variants.push(underbrush(), far(0), far(1), far(2), far(3));
      const treeCounts = [0, 0];
      function treeSample(n) {
        n = Math.imul(n ^ n >>> 16, 2146121005);
        n = Math.imul(n ^ n >>> 15, 2221713035);
        return ((n ^ n >>> 16) >>> 0) / 4294967296;
      }
      function setback(side) {
        const lane = side > 0 ? 1 : 0, n = treeCounts[lane]++;
        const keep = Math.floor(5 * treeSample(1831 + Math.floor(n / 5) + lane * 45271));
        return n % 5 === keep ? 0 : 0.82 + 0.36 * treeSample(91787 + n + lane * 33739);
      }
      if (lightPhone) for (let k = 0; k < 9; k++) {
        const [trunk, leaf] = variants[k];
        trunk[0].userData.beamDepth = mirrorTrunks[k];
        leaf[0].userData.beamDepth = boughDepth(leaf[0]);
      }
      const streaming = typeof endless !== "undefined" && endless;
      const chunks = [], blockLength = 36;
      const tempMatrix = new THREE.Matrix4(), tempColor = new THREE.Color(), tempScale = V2(1, 1, 1);
      function makeBlock() {
        const group2 = new THREE.Group();
        scene.add(group2);
        chunks.push(group2);
        if (!streaming) return { group: group2 };
        const meshes = variants.map((parts, i) => {
          const capacity = i < 9 ? 64 : i === 9 ? 44 : 128;
          let first;
          return parts.map(([geo, mat]) => {
            const mesh = new THREE.InstancedMesh(geo, mat, first ? 0 : capacity);
            if (first) {
              mesh.instanceMatrix = first.instanceMatrix;
              mesh.instanceColor = first.instanceColor;
            } else {
              first = mesh;
              mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
              mesh.setColorAt(0, tempColor);
              mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
            }
            group2.add(mesh);
            return mesh;
          });
        });
        return { group: group2, meshes, trees: [] };
      }
      function fillBlock(slot, s0) {
        const { group: group2, meshes, trees } = slot;
        group2.name = "Woodland " + s0;
        group2.userData.forestStart = s0;
        const instances = streaming ? null : variants.map(() => []);
        const story = streaming && lastLantern && trackDistance(s0 + blockLength) > 20300 && trackDistance(s0) < 62e3;
        let treeIndex = 0, brushIndex = 0;
        const waveBlock = story && trackDistance(s0 + blockLength) > lanternWaveStart;
        function waveStand(m, side, depth) {
          const d = m - waveForestStart;
          if (d < 0) return false;
          if (m >= waveForestFull) return true;
          const progress = smoothEdge(0, 300, d);
          const phase = rallySeed % 107 * 0.041;
          const sweep = d * (side < 0 ? 0.153 : 0.126) + 0.55 * sin2(0.073 * d + phase + side) + (side < 0 ? -0.75 : -2.61);
          const stand = cos2(sweep) + 0.22 * cos2(0.211 * d + phase - side);
          if (stand < 0.31 - 1.54 * smoothEdge(0, 198, d)) return false;
          return depth < 12.5 + 37.5 * progress + 1.3 * stand;
        }
        function keepPlant(kind, s) {
          const brush2 = kind === 9, index = brush2 ? brushIndex++ : treeIndex++;
          const density = lanternDensity(trackDistance(s), brush2);
          if (density <= 0 || density >= 1) return density >= 1;
          const key = Math.imul(s0 / blockLength, 2654435761) ^ Math.imul(Math.floor(index / 5), 1779033703) ^ rallySeed ^ (brush2 ? 97196423 : 1013904242);
          const phase = Math.floor(5 * treeSample(key));
          const rank = (index + phase) % 5;
          return rank + treeSample(key ^ Math.imul(rank + 1, 1759714724)) < 5 * density;
        }
        if (streaming) {
          const block = s0 / blockLength;
          seed = treeSample(Math.imul(block, 2654435761) ^ rallySeed ^ 1220483493) * 4294967296;
          treeCounts[0] = block * 95 + (block > 0 ? 2 : 0);
          treeCounts[1] = block * 95 + (block > 0 ? 1 : 0);
          trees.length = 0;
          for (const parts of meshes) parts[0].count = 0;
        }
        function place(kind, s, side, x, r, h2, shade, y = 0.34) {
          const angle = rand() * tau;
          let distance = x + (kind === 9 ? 0 : setback(side));
          if (waveBlock) {
            const m = trackDistance(s);
            if (!waveStand(m, side, distance)) return;
            if (m < 62e3 && distance < 19 && kind < 9) {
              const inset = waveWoodland(m) * (1 - smoothEdge(11, 19, distance));
              const edge = 6.57 + 0.56 * (distance - 7.08);
              distance += (edge - distance) * inset;
              if (distance < 8.05) {
                const i = lampSlot(s), lamp = lampFixture(i);
                const wire = side > 0 ? wireSite(Math.round((s + 14) / 36)) : null;
                if (lamp.active !== false && (i % 2 === 0 ? -1 : 1) === side && Math.abs(lamp.s - s) < 1.35 || wire !== null && Math.abs(wire - s) < 1.35) distance = 8.05;
              }
            }
          }
          const shift = distance < 12.5 ? widening(s, side) * Math.min(1, (12.5 - distance) / 4) : 0;
          const clearance = kind === 9 ? 0 : bendTreeSetback(s);
          let off = side * (distance + shift + clearance), ground;
          const gap = gladeWidth(s, side, true);
          if (gap > 0) {
            const seed2 = s * 15431 + x * 971 + side * 3313 | 0;
            const pick = treeSample(seed2), spread = treeSample(seed2 + 78927);
            const open = Math.min(1, gap / 18);
            if (kind === 9) {
              if (pick < open * 0.89) return;
              off += side * gap * (0.57 + 0.48 * spread);
            } else {
              if (kind >= 10) off += side * open * (3 + spread * 8);
              if (kind < 9 && h2 > 0.73 && pick < 0.069 * open) {
                off += side * gap * (0.93 + 0.26 * spread);
              }
              if (surface) ground = surface(s, off);
              const edge = ground ? ground.edge : 4.86 + widening(s, side);
              if (Math.abs(off) - edge < gap + open * pick * 3.2) return;
            }
          }
          if (story && !waveBlock && !keepPlant(kind, s)) return;
          const level = roadLevel(s, off);
          const root = surface ? Math.min(level + y, (ground || surface(s, off)).worldHeight - 0.025) : level + y;
          const worldX = roadX2(s) + off;
          const mat = (streaming ? tempMatrix : new THREE.Matrix4()).makeRotationY(angle);
          mat.scale(tempScale.set(r, h2, r));
          if (streaming) mat.setPosition(Math.fround(worldX), root, Math.fround(-s));
          else mat.setPosition(worldX, root, -s);
          if (kind !== 9) {
            const profile = treeProfiles[kind], level2 = 0.55 / h2;
            const base = (profile ? profile.center(level2) : tempScale.set(0, 0, 0)).applyMatrix4(mat);
            const flare = 1 + 0.22 * Math.max(0, Math.min(1, (0.65 - level2) / 0.45));
            const trunkRadius = profile ? profile.radius * (1 - level2 / profile.height) * flare + 0.018 : 0.14;
            registerTree(base.x, -base.z, r * trunkRadius, trees);
          }
          if (streaming) {
            const mesh = meshes[kind][0];
            mesh.setMatrixAt(mesh.count, mat);
            mesh.instanceColor.setXYZ(mesh.count, shade, shade, shade);
            mesh.count++;
          } else instances[kind].push([mat, shade]);
        }
        const empty = story && trackDistance(s0) >= 30300 && trackDistance(s0 + blockLength) <= waveForestStart;
        if (!empty) for (const side of [-1, 1]) {
          for (let j = 0; j < 10; j++) {
            const s = s0 + (j + rand()) * 3.6;
            const pine = rand() < 0.53;
            place(pine ? 5 + int(4) : int(5), s, side, between(7.43, 10.63), between(0.72, 1.2), between(0.75, 1.39), between(0.86, 1.16));
          }
          for (let j = 0; j < 7; j++) {
            const s = s0 + between(0, 36);
            place(int(5), s, side, between(7.08, 12.21), between(0.3, 0.67), between(0.18, 0.58), between(0.81, 1.14));
          }
          for (let j = 0; j < 14; j++) {
            const s = s0 + (j + rand()) * (36 / 14);
            place(rand() < 0.45 ? 5 + int(4) : int(5), s, side, between(10.3, 16), between(0.87, 1.35), between(0.8, 1.57), between(0.49, 0.82));
          }
          for (let j = 0; j < 64; j++) {
            const s = s0 + between(0, 36), x = between(15.2, 46);
            place(10 + int(4), s, side, x, between(0.64, 1.54), between(0.6, 1.45), between(0.35, 0.67), 0.15);
          }
          for (let j = 0; j < 22; j++) {
            const s = s0 + between(0, 36);
            place(9, s, side, between(6.42, 12.11), between(0.32, 1), between(0.32, 1.03), between(0.51, 0.91), 0.42);
          }
        }
        if (s0 === 0) {
          place(2, 5.6, -1, 7.15, 0.58, 0.3, 1);
          place(7, 8.35, -1, 7.36, 1.15, 0.96, 1);
          place(2, 9.8, 1, 7.22, 0.67, 0.47, 0.94);
        }
        if (streaming) {
          for (const parts of meshes) {
            const first = parts[0], count = first.count;
            for (const attr of [first.instanceMatrix, first.instanceColor]) {
              attr.clearUpdateRanges();
              if (count) {
                attr.addUpdateRange(0, count * attr.itemSize);
                attr.needsUpdate = true;
              }
            }
            for (const mesh of parts) {
              mesh.count = count;
              mesh.visible = count > 0;
              mesh.computeBoundingSphere();
            }
          }
          return;
        }
        for (let i = 0; i < instances.length; i++) {
          const list = instances[i];
          if (!list.length) continue;
          for (const [geo, mat] of variants[i]) {
            const mesh = new THREE.InstancedMesh(geo, mat, list.length);
            for (let n = 0; n < list.length; n++) {
              const [matrix, tint] = list[n];
              mesh.setMatrixAt(n, matrix);
              mesh.setColorAt(n, new THREE.Color(tint, tint, tint));
            }
            group2.add(mesh);
          }
        }
      }
      function update(t, s) {
        for (const g of chunks) {
          const pos = g.userData.forestStart;
          g.visible = pos < s + 121 && pos + blockLength > s - 120;
        }
      }
      if (streaming) {
        const half = 6, size = 2 * half + 1, blocks = Array.from({ length: size }, makeBlock);
        const batches = Array(size);
        let active;
        update.ensure = (s) => {
          if (!Number.isFinite(s)) return;
          const center = Math.floor(s / blockLength);
          if (center === active) return;
          for (let j = 0; j < size; j++) {
            const index = center - half + j, block = blocks[(index % size + size) % size];
            const start = index * blockLength;
            if (block.group.userData.forestStart !== start) {
              fillBlock(block, start);
              replaceTreeBatches([block.trees]);
              block.bins = Array.from(trunkBins);
              block.trees.length = 0;
            }
            batches[j] = block.bins;
          }
          trunkBins.clear();
          for (const bins of batches) for (const [key, trees] of bins) {
            const tail = trunkBins.get(key);
            trunkBins.set(key, tail ? tail.concat(trees) : trees);
          }
          active = center;
          update(0, s);
        };
        update.ensure(0);
      } else {
        for (let s0 = -144; s0 < worldEnd; s0 += blockLength) fillBlock(makeBlock(), s0);
      }
      const rearModels = /* @__PURE__ */ new Map();
      for (let i = 0; i < mirrorTrunks.length; i++) {
        rearModels.set(variants[i][0][0], { geometry: mirrorTrunks[i], material: barkMaterial });
        rearModels.set(variants[i][1][0], { geometry: variants[10 + i % 4][0][0], material: farMaterial, distant: true });
      }
      const brush = variants[9][0][0], changed = [];
      const rearBlocks = chunks.map((group2) => {
        const entries = [];
        for (const mesh of group2.children) {
          const { geometry, material: material2 } = mesh, model = rearModels.get(geometry);
          if (model || geometry === brush) entries.push({ mesh, geometry, material: material2, model });
        }
        return { group: group2, entries };
      });
      let grove = null;
      function makeGrove() {
        const root = new THREE.Group(), visible = [];
        const transitionMaterials = /* @__PURE__ */ new Map([
          [barkMaterial, material(woodTex, true, true)],
          [leafMaterial, material(boughTex, false, true)],
          [farMaterial, material(crownTex, false, true)]
        ]);
        const dest = variants.map((parts, k) => {
          const cap = k >= 10 ? 1920 : k === 9 ? 220 : 320;
          let first;
          return parts.map(([g, m]) => {
            const mesh = new THREE.InstancedMesh(g, transitionMaterials.get(m), first ? 0 : cap);
            if (first) {
              mesh.instanceMatrix = first.instanceMatrix;
              mesh.instanceColor = first.instanceColor;
            } else {
              mesh.setColorAt(0, tempColor);
              first = mesh;
              mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
              mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
            }
            mesh.count = 0;
            mesh.visible = false;
            root.add(mesh);
            return mesh;
          });
        });
        const silhouettes = [0, 2, 3, 0, 2, 1, 1, 1, 1];
        const kindByGeometry = new Map(variants.map((parts, k) => [parts[0][0], k]));
        const blocks = chunks.map((group2) => ({ group: group2, sources: group2.children.map((mesh) => [mesh, kindByGeometry.get(mesh.geometry)]).filter((p) => p[1] !== void 0) }));
        let lastX = Infinity, lastZ = Infinity;
        function put(out, kind, mat, b, tint, tag) {
          const target = dest[out][0], at = target.count++, a = target.instanceMatrix.array, c = target.instanceColor.array;
          if (at >= a.length / 16) throw Error("Tree instance buffer limit");
          const addr = 16 * at;
          for (let k = 0; k < 16; k++) a[addr + k] = mat[b + k];
          if (kind < 9 && out >= 10) a[addr + 5] *= treeProfiles[kind].height / 16;
          c[at * 3] = tint;
          c[at * 3 + 1] = tag;
          c[at * 3 + 2] = tint;
        }
        function build(camera) {
          const px2 = camera.position.x, pz2 = camera.position.z;
          const x = Math.round(px2 / 2) * 2, z = Math.round(pz2 / 2) * 2;
          if (x === lastX && z === lastZ) return;
          lastX = x;
          lastZ = z;
          for (const parts of dest) parts[0].count = 0;
          const maxRange = 115;
          for (const { group: group2, sources } of blocks) {
            const dz = group2.userData.forestStart + z + 18;
            if (Math.abs(dz) > maxRange + 19) continue;
            for (const [mesh, kind] of sources) {
              const mat = mesh.instanceMatrix.array, tint = mesh.instanceColor.array;
              for (let j = 0, b = 0; j < mesh.count; j++, b += 16) {
                const wx = mat[b + 12], wz = mat[b + 14], rx = wx - x, rz = wz - z, d2 = rx * rx + rz * rz;
                if (d2 > maxRange * maxRange) continue;
                if (kind < 9) {
                  const nearRoad = Math.abs(wx - roadX2(-wz)) < 12.5;
                  const radius = nearRoad ? 22 : 13;
                  const pad = (nearRoad ? 6 : 4) + 1.6;
                  const hasDetail = d2 < (radius + pad) ** 2, hasCard = d2 > (radius - pad) ** 2;
                  if (hasDetail) put(kind, kind, mat, b, tint[j * 3], hasCard ? radius : 0);
                  if (hasCard) put(10 + silhouettes[kind], kind, mat, b, tint[j * 3], hasDetail ? -radius : 0);
                } else if (kind === 9) {
                  if (d2 < 31.6 ** 2) put(kind, kind, mat, b, tint[j * 3], d2 > 16.4 ** 2 ? 24 : 0);
                } else put(kind, kind, mat, b, tint[j * 3], 0);
              }
            }
          }
          for (const parts of dest) {
            const first = parts[0], n = first.count;
            for (const a of [first.instanceMatrix, first.instanceColor]) {
              a.clearUpdateRanges();
              if (n) {
                a.addUpdateRange(0, n * a.itemSize);
                a.needsUpdate = true;
              }
            }
            for (const mesh of parts) {
              mesh.visible = !!n;
              mesh.count = n;
              if (n) mesh.computeBoundingSphere();
            }
          }
        }
        return function drawGrove(renderer2, camera) {
          build(camera);
          for (let k = 0; k < dest.length; k++) for (const mesh of dest[k]) mesh.renderOrder = detail.mobileDrive ? k >= 10 ? 3 : k === 9 ? 2 : 1 : 0;
          try {
            for (const group2 of chunks) if (group2.visible) {
              visible.push(group2);
              group2.visible = false;
            }
            scene.add(root);
            renderer2.render(scene, camera);
          } finally {
            scene.remove(root);
            for (const group2 of visible) group2.visible = true;
            visible.length = 0;
          }
        };
      }
      update.renderFront = (renderer2, camera) => {
        if (!grove) grove = makeGrove();
        return grove(renderer2, camera);
      };
      update.renderRear = (renderer2, camera, compact = false) => {
        try {
          for (const { group: group2, entries } of rearBlocks) {
            if (!group2.visible) continue;
            const mid = Math.abs(group2.userData.forestStart + blockLength / 2 + camera.position.z);
            const distant = compact || mid > 33;
            for (const entry of entries) {
              const { mesh, model } = entry;
              if (!mesh.visible || model?.distant && !distant) continue;
              changed.push(entry);
              if (!model) {
                mesh.visible = false;
                continue;
              }
              if (!mesh.boundingSphere) mesh.computeBoundingSphere();
              mesh.geometry = model.geometry;
              mesh.material = model.material;
            }
          }
          renderer2.render(scene, camera);
        } finally {
          for (const { mesh, geometry, material: material2 } of changed) {
            mesh.geometry = geometry;
            mesh.material = material2;
            mesh.visible = true;
          }
          changed.length = 0;
        }
      };
      return update;
    }
