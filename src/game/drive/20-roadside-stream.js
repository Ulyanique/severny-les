// @module: стриминг дороги/леса вокруг машины, шевроны поворотов (первую строку build.mjs срезает; исходник — legacy v93)
    const updRoad = buildRoad(T, world, roadX, lightUniforms);
    const roadSurface = updRoad.surface;
    const updForest = buildForest(T, world, roadX, lightUniforms, outerWidening, roadSurface);
    const roadside = installDelineators(endless ? [] : layOutMarkers());
    roadside.ensure(0);
    function finishFlags() {
      const batch = [], ind = [], colors = [];
      function slab(x, y, z, w2, h2, d, r, g, b) {
        const geo2 = new T.BoxGeometry(w2, h2, d), start = batch.length / 3, ps = geo2.attributes.position;
        for (let j = 0; j < ps.count; j++) {
          batch.push(ps.getX(j) + x, ps.getY(j) + y, ps.getZ(j) + z);
          colors.push(r, g, b);
        }
        for (let j of geo2.index.array) ind.push(start + j);
        geo2.dispose();
      }
      for (let side of [-1, 1]) {
        const z = -finishStation, off = side * (roadSurface(-z, side).edge + 0.32);
        const x = roadX(-z) + off, y = roadLevel(-z, off);
        slab(x, y + 0.985, z, 0.048, 1.97, 0.048, 0.29, 0.26, 0.23);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) {
          const c = (i + j) % 2 ? 0.91 : 0.028;
          slab(x + side * (i + 0.48) * 0.128, y + 0.75 + j * 0.128, z + 0.032 * sin(i * 1.7), 0.129, 0.129, 0.048, c, c, c);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(batch, 3));
      geo.setAttribute("albedo", new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(ind);
      geo.computeVertexNormals();
      const mat = new T.ShaderMaterial({
        uniforms: lightUniforms,
        vertexShader: `attribute vec3 albedo;
 varying vec3 P,C,N;void main(){P=position;N=normal;C=albedo;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader: WORLD_LIGHT + `varying vec3 P,C,N;void main(){gl_FragColor=vec4(winterFog(C*winterLight(P,normalize(N)),P),1.);}`
      });
      piece(world, geo, mat);
    }
    if (!endless) finishFlags();
    const poleImpacts = (() => {
      const fallen = /* @__PURE__ */ new Map(), moving = /* @__PURE__ */ new Map(), dirty = /* @__PURE__ */ new Set();
      const snow = (x, s) => roadSurface(s, x - roadX(s)).worldHeight;
      const axis = V();
      let revision = -1;
      function light(p, on) {
        if (p.value) {
          p.value.disabled = !on;
          p.bulb.visible = on;
        }
      }
      function upright(p) {
        p.root.position.set(p.x, p.y, -p.s);
        p.root.quaternion.identity();
        light(p, true);
        dirty.add(p.s);
      }
      function pose(p, f) {
        const t = min(1, f.age / f.duration);
        const swing = t * (0.66 + 0.34 * t);
        const tau = max(0, f.age - f.duration);
        const bounce = 0.052 * sin(PI * min(1, tau / 0.186));
        const shift = 1 - (1 - min(1, f.age / f.skidTime)) ** 2;
        p.root.position.set(p.x + f.sx * shift, mix(p.y, f.base, shift) + 0.24 * shift * (1 - shift), -p.s - f.ss * shift);
        p.root.quaternion.setFromAxisAngle(axis.set(-f.ds, 0, -f.dx), f.angle * swing - bounce);
        dirty.add(p.s);
      }
      function bind(clear) {
        revision = poleRevision;
        moving.clear();
        let wire = false;
        for (const p of poleFixtures) {
          if (!p.active) continue;
          const f = fallen.get(p.id);
          if (!f && !clear) continue;
          if (!f) upright(p);
          else {
            light(p, false);
            pose(p, f);
            if (f.age < f.duration + 0.19) moving.set(p, f);
          }
          if (p.kind === "wire") wire = true;
        }
        if (wire) syncPoleWires();
      }
      function ensure(s) {
        if (revision === poleRevision) return;
        if (endless) {
          for (const [id, f] of fallen) if (abs(f.s - s) > 1100) fallen.delete(id);
        }
        bind(false);
      }
      function knock(p, c, speed, side, normal, u2, v) {
        const direct = sat(normal / max(0.1, speed));
        const strength = (0.12 + 0.88 * smoothEdge(0, 22, speed)) * (0.4 + 0.6 * direct);
        const loss = (0.045 + 0.185 * direct) * (0.48 + 0.52 * smoothEdge(0, 18, speed));
        const vx = (u2 * sin(c.body) + v * cos(c.body)) / speed, vs = (u2 * cos(c.body) - v * sin(c.body)) / speed;
        const offset = (p.x - c.x) * vs - (p.s - c.s) * vx;
        const outward = Math.sign(p.x - roadX(p.s));
        const sign2 = abs(offset) > 0.08 ? Math.sign(offset) : (Math.sign(vs) || 1) * outward;
        const skew = 0.36 * sign2, norm = 1 / Math.hypot(1, skew);
        const dx = (vx + skew * vs) * norm, ds = (vs - skew * vx) * norm;
        const slide = 0.2 + min(2.6, 0.078 * speed) * (0.56 + 0.44 * direct);
        const eject = sign2 * driveClamp(1.71 - abs(offset), 0.24, 1.71);
        const sx = slide * vx + eject * vs, ss = slide * vs - eject * vx;
        const skidTime = driveClamp(5.3 / speed, 0.125, 0.54);
        const x = p.x + sx, s = p.s + ss;
        const base = snow(x, s) + 0.11;
        let grade = -1;
        for (const ratio of [0.25, 0.5, 0.75, 1]) {
          const r = p.height * ratio;
          grade = max(grade, (snow(x + dx * r, s + ds * r) + 0.085 - base) / r);
        }
        if (p.bulb) {
          const reach = p.bulb.position.x;
          const tx = x + dx * p.height + reach * (1 - dx * dx), ts = s + ds * p.height - reach * dx * ds;
          grade = max(grade, (snow(tx, ts) + 0.16 - base + reach * dx) / p.height);
        }
        const f = { s: p.s, dx, ds, sx, ss, skidTime, angle: PI / 2 - Math.atan(grade), base, age: 0, duration: 1.04 - 0.47 * strength };
        fallen.set(p.id, f);
        moving.set(p, f);
        light(p, false);
        dirty.add(p.s);
        if (c.crashing || c.polePower > 0 && c.poleAge < 0.29) return;
        registerImpact(c, "pole", side, speed * (0.26 + 0.74 * direct));
        c.u *= 1 - loss;
        c.v *= 1 - loss;
        c.polePower = strength;
        c.poleSide = side;
        c.poleAge = 0;
        c.impact = max(c.impact, 0.9 * strength);
      }
      function step(c, h2, oldX, oldS, oldBody, u2 = c.u, v = c.v) {
        if (c.polePower > 0) {
          c.poleAge += h2;
          if (c.poleAge >= 0.72) c.polePower = 0;
        }
        if (moving.size) {
          let wire = false;
          for (const [p, f] of moving) {
            f.age += h2;
            pose(p, f);
            if (p.kind === "wire") wire = true;
            if (f.age >= f.duration + 0.19) moving.delete(p);
          }
          if (wire) syncPoleWires();
        }
        if (c.crashed || c.crashing && c.crashAge > 0 || abs(c.x - roadX(c.s)) < 3) return;
        const speed = Math.hypot(u2, v);
        if (speed < 0.08) return;
        const samples = max(1, Math.ceil((h2 * speed + 2.55 * abs(c.body - oldBody)) / 0.095));
        for (const p of poleFixtures) {
          if (!p.active || abs(p.s - c.s) > 3.2 || abs(p.x - c.x) > 3.2 || fallen.has(p.id)) continue;
          const r = 0.17 + (p.kind === "lamp" ? 0.15 : 0.14);
          for (let i = 0; i <= samples; i++) {
            const t = i / samples, b = mix(oldBody, c.body, t), co = cos(b), si = sin(b);
            const dx = p.x - mix(oldX, c.x, t), ds = p.s - mix(oldS, c.s, t);
            const x = dx * co - ds * si, z = dx * si + ds * co;
            const bx = driveClamp(x, -0.705, 0.705), bz = driveClamp(z, -2.16, 2.13);
            const rx = x - bx, rz = z - bz, dd = rx * rx + rz * rz;
            if (dd > r * r) continue;
            const closing = dd > 1e-10 ? (v * rx + u2 * rz + (bz * rx - bx * rz) * c.yawRate) / sqrt(dd) : speed;
            knock(p, c, speed, driveClamp(x / 0.88, -1, 1), closing, u2, v);
            break;
          }
        }
      }
      function reset() {
        const restore = fallen.size > 0;
        fallen.clear();
        bind(restore);
      }
      function checkpoint() {
        const saved = structuredClone(fallen);
        return () => {
          fallen.clear();
          for (const [id, f] of saved) fallen.set(id, { ...f });
          bind(true);
        };
      }
      function shadowDirty(s) {
        for (const pos of dirty) if (abs(s - pos) < 34) return true;
        return false;
      }
      return { step, ensure, reset, checkpoint, shadowDirty, get fallen() {
        return fallen.size;
      }, presented() {
        dirty.clear();
      } };
    })();
    function installChevrons() {
      if (!endless) {
        const noop = () => {
        };
        return Object.assign(() => {
        }, { step: noop, reset: noop, checkpoint: () => noop });
      }
      const capacity = 4, sites = [], xyz = [], normals = [], face = [];
      function part(g, x, y, z, panel = false) {
        const p = g.attributes.position, n = g.attributes.normal;
        for (let j = 0; j < (g.index ? g.index.count : p.count); j++) {
          const i = g.index ? g.index.getX(j) : j;
          xyz.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
          normals.push(n.getX(i), n.getY(i), n.getZ(i));
          face.push(panel && n.getZ(i) > 0.99 ? 1 : 0);
        }
        g.dispose();
      }
      const shape = new T.Shape();
      shape.moveTo(-0.5, -0.47).lineTo(0.5, -0.47).quadraticCurveTo(0.54, -0.47, 0.54, -0.43).lineTo(0.54, 0.43).quadraticCurveTo(0.54, 0.47, 0.5, 0.47).lineTo(-0.5, 0.47).quadraticCurveTo(-0.54, 0.47, -0.54, 0.43).lineTo(-0.54, -0.43).quadraticCurveTo(-0.54, -0.47, -0.5, -0.47);
      part(new T.ExtrudeGeometry(shape, {
        depth: 0.016,
        curveSegments: 4,
        bevelThickness: 3e-3,
        bevelSize: 5e-3,
        bevelSegments: 2
      }).scale(0.56, 0.56, 1), 0, 0.91, 0.034, true);
      part(new T.CylinderGeometry(0.027, 0.031, 1.24, 12), 0, 0.48, 0);
      for (const y of [0.76, 1.06]) part(new T.BoxGeometry(0.44, 0.029, 0.022), 0, y, 0.021);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      geo.setAttribute("panel", new T.Float32BufferAttribute(face, 1));
      const turn = new T.InstancedBufferAttribute(new Float32Array(capacity), 1);
      geo.setAttribute("turn", turn);
      const mat = new T.ShaderMaterial({ uniforms: lightUniforms, vertexShader: LANTERN_VERTEX + `
 attribute float panel,turn;
 varying vec3 P,N,L;
 varying float frontPanel;
 void main(){
   P=(instanceMatrix*vec4(position,1.)).xyz;
   N=mat3(instanceMatrix)*normal;
   L=vec3(position.x*turn,position.y-.91,position.z)/.56;
   frontPanel=panel;
   gl_Position=projectionMatrix*viewMatrix*vec4(${lanternPoint("P")},1.);
 }`, fragmentShader: WORLD_LIGHT + `
 varying vec3 P,N,L;
 varying float frontPanel;
 void main(){
   vec3 n=normalize(N);
   float beam;
   vec3 irradiance=winterLightingParts(P,n,1.,0.,beam)+vec3(.007,.009,.014);
   vec2 xy=L.xy;
   float f=max(.0001,.55*max(fwidth(xy.x),fwidth(xy.y)));
   float d=abs(xy.x+1.01*abs(xy.y)-.19)-.18;
   float aa=max(.0001,.55*fwidth(d));
   float arrow=1.-smoothstep(-aa,aa,d);
   vec3 steel=vec3(.255,.274,.29);
   vec3 shade=steel*irradiance;
   if(frontPanel>.5){
     // The printed film points right in local space. The instance sign
     // reverses the print on a left bend without reversing the normals.
     vec3 ink=mix(vec3(.63,.006,.003),vec3(.83,.86,.89),arrow);
     vec3 toCar=normalize(car-P),offset=toCar-normalize(cameraPosition-P);
     float alignment=smoothstep(.22,.85,dot(n,toCar))/(1.+110.*dot(offset,offset));
     float cells=1.+.10*cos(870.*xy.x)*cos(870.*xy.y)*(1.-smoothstep(.001,.005,f));
     float reflex=alignment*cells*beam/(.005+beam);
     vec3 retro=mix(vec3(1.13,.007,.003),vec3(2.44,2.21,1.95),arrow);
     shade=ink*irradiance+retro*reflex;
     float bolt=length(vec2(abs(xy.x)-.48,xy.y));
     float screw=1.-smoothstep(.012-f,.012+f,bolt);
     shade=mix(shade,steel*irradiance,screw*(1.-smoothstep(.008,.025,f)));
   }
   float crust=.46+.005*sin(45.*xy.x)+.003*cos(92.*xy.x);
   float snow=smoothstep(crust-.004,crust+.006,xy.y);
   gl_FragColor=vec4(winterFog(mix(shade,vec3(.78,.82,.86)*irradiance,snow),P),1.);
 }` });
      const mesh = new T.InstancedMesh(geo, mat, capacity);
      mesh.name = "Breakaway bend chevrons";
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      world.add(mesh);
      const matrix = new T.Matrix4(), point = V(), scale = V(1, 1, 1);
      function write(i, x, y, z, q) {
        if (q.x * q.x + q.z * q.z > 0.06) {
          for (const a of [-0.305, 0, 0.305]) for (const b of [0.644, 0.91, 1.176]) for (const c of [0.01, 0.053]) {
            point.set(a, b, c).applyQuaternion(q);
            const s = -z - point.z, off = x + point.x - roadX(s);
            y = max(y, roadSurface(s, off).worldHeight - point.y - 4e-3);
          }
        }
        mesh.setMatrixAt(i, matrix.compose(point.set(x, y, z), q, scale));
      }
      const motion = makeMarkerMotion(sites, write, capacity);
      function publish() {
        mesh.count = sites.length;
        mesh.visible = mesh.count > 0;
        sites.forEach((p, i) => turn.setX(i, p.direction));
        turn.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
        if (mesh.count) {
          mesh.computeBoundingSphere();
          mesh.boundingSphere.radius += 8;
        }
      }
      function place(b) {
        const side = b.outside, first = min(12, b.length * 0.16), last = min(74, b.length * 0.82);
        const eye = b.a - 30, eyeX = roadX(eye);
        for (let j = 0; j < capacity; j++) {
          let best, score = Infinity;
          const target = b.start + mix(first, last, j / (capacity - 1));
          for (let k = -10; k <= 10; k++) {
            const m = target + k * 0.5, s = roadStation(m);
            const off = side * (roadSurface(s, side).edge + (j === 0 ? 0.89 : 0.7)), x = roadX(s) + off;
            let cost = k * k * 2e-3;
            const near = lampSlot(s), line = Math.round((s + 14) / 36);
            for (let i = near - 1; i <= near + 1; i++) if ((i % 2 === 0 ? -1 : 1) === side)
              cost += 30 * max(0, 2.3 - abs(lampSite(i) - s)) ** 2;
            if (side === 1) for (let i = line - 1; i <= line + 1; i++) {
              const pole = wireSite(i);
              if (pole !== null) cost += 30 * max(0, 2.3 - abs(pole - s)) ** 2;
            }
            for (const tree of trunkBins.get(Math.floor(s / 8)) || []) {
              const gap = Math.hypot(tree.x - x, tree.s - s) - tree.radius;
              cost += 20 * max(0, 1.9 - gap) ** 2;
            }
            const prev = sites[j - 1];
            if (prev) {
              const projected = side * ((prev.x - eyeX) * (s - eye) / (prev.s - eye) - (x - eyeX));
              const width = 0.305 * (1 + (s - eye) / (prev.s - eye));
              cost += max(0, width + 0.18 - projected) ** 2 + 4 * max(0, 9 - (m - prev.m)) ** 2;
            }
            if (cost >= score) continue;
            score = cost;
            const look = roadStation(m - 42);
            best = {
              x,
              y: roadSurface(s, off).worldHeight,
              z: -s,
              s,
              m,
              direction: b.direction,
              yaw: Math.atan2(roadX(look) - x, s - look)
            };
          }
          sites.push(best);
        }
      }
      let cell, active = null;
      function ensureChevrons(s) {
        const key = Math.floor(s / 16);
        if (key === cell) return;
        cell = key;
        const centre = 16 * key + 8;
        const b = rally.bendsBetween(centre - 230, centre + 210).find((p) => p.afterStraight && p.a > centre - 192 && p.a + 74 < centre + 192);
        const id = b ? b.a : null;
        if (active === id) return;
        active = id;
        sites.length = 0;
        if (b) place(b);
        motion.reset();
        publish();
      }
      ensureChevrons.mesh = mesh;
      ensureChevrons.motion = motion;
      ensureChevrons.step = (car, h2) => {
        if (sites.length && motion.step(car, h2)) mesh.instanceMatrix.needsUpdate = true;
      };
      ensureChevrons.reset = () => {
        motion.reset();
        mesh.instanceMatrix.needsUpdate = true;
      };
      ensureChevrons.checkpoint = () => {
        const saved = { cell, active, sites: sites.slice(), matrices: mesh.instanceMatrix.array.slice() };
        const restore = motion.checkpoint();
        return () => {
          ({ cell, active } = saved);
          sites.splice(0, sites.length, ...saved.sites);
          restore();
          mesh.instanceMatrix.array.set(saved.matrices);
          publish();
        };
      };
      return ensureChevrons;
    }
