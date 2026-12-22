// @module: расстановка фонарей, проводов и указателей (первую строку build.mjs срезает; исходник — legacy v93)
    function fixtureNoise(index, salt) {
      let x = (rallySeed ^ Math.imul(index, 2654435769) ^ salt) >>> 0;
      x = Math.imul(x ^ x >>> 16, 2146121005);
      x = Math.imul(x ^ x >>> 15, 2221713035);
      return ((x ^ x >>> 16) >>> 0) / 4294967296;
    }
    const lampsPerBlock = 106;
    function lampSection(block) {
      const base = block * lampsPerBlock - 3 - rallySeed % 6;
      const sparse = base + 11 * (5 + Math.floor(2 * fixtureNoise(block, 43474))) - 3;
      const pinkStart = block % 6 === 1 + Math.floor(5 * fixtureNoise(0, 15895)) ? base + 11 * (1 + Math.floor(3 * fixtureNoise(block, 60777))) + Math.floor(2 * fixtureNoise(block, 51975)) : null;
      return { sparse, pinkStart };
    }
    function lampSlot(s) {
      const grid = Math.round((s + 6) / 42);
      const original = grid - Math.floor((grid + 3 + rallySeed % 6) / 12);
      if (original < 0) return original;
      const block = Math.floor(original / 110), i = original - 4 * block;
      const { sparse } = lampSection(block);
      if (i < sparse) return i;
      if (i >= sparse + 6) return i - 4;
      return i < sparse + 3 ? sparse : sparse + 1;
    }
    function ordinaryLamp(i) {
      const block = i < 0 ? 0 : Math.floor(i / lampsPerBlock);
      const { sparse, pinkStart } = lampSection(block);
      const j = i + 4 * block + (i < sparse ? 0 : i < sparse + 2 ? 2 : 4);
      const grid = j + Math.floor((j + 3 + rallySeed % 6) / 11);
      const shift = i === sparse ? -18 : i === sparse + 1 ? 18 : 0;
      const s = 42 * grid - 6 + 8 * (fixtureNoise(j, 11) - 0.5) + shift;
      const rose = pinkStart !== null && i >= pinkStart && i < pinkStart + 10;
      return { s, w: rose ? 2 : +(fixtureNoise(j, 23) < 0.53), index: j };
    }
    let lanternApproach;
    function approachSites() {
      if (lanternApproach) return lanternApproach;
      const sites = /* @__PURE__ */ new Map();
      let prev = -Infinity;
      for (let j = 0; j <= 14; j++) {
        const m = 30300 + 4e3 * (Math.pow(20, j / 14) - 1) / 19, s = roadStation(m);
        let k = lampSlot(s);
        for (const n of [k - 1, k + 1]) if (abs(ordinaryLamp(n).s - s) < abs(ordinaryLamp(k).s - s)) k = n;
        prev = max(prev + 1, k);
        sites.set(prev, { s, w: j % 2 });
      }
      lanternApproach = sites;
      return sites;
    }
    const warmLeadLamp = 35300, redLampSpacing = 1e3;
    const redLampMetres = Array.from({ length: 10 }, (_, i) => warmLeadLamp + (i + 1) * redLampSpacing);
    function lampFixture(i) {
      const p = ordinaryLamp(i);
      if (!lastLantern || p.s < 20500 || p.s > 62e3) return p;
      const m = trackDistance(p.s);
      if (m < 21300 || m >= 62e3) return p;
      if (m < 3e4) {
        p.active = i * 2 % 5 <= 0.5 + 4 * (1 - smoothEdge(21300, 26300, m));
      } else if (m < 34800) {
        const target = approachSites().get(i);
        if (target) {
          p.s = target.s;
          p.w = target.w;
        } else p.active = m < 30270 && i * 2 % 5 <= 0.5 + 4 * smoothEdge(3e4, 30270, m);
      } else if (abs(m - 48300) < 300) {
        const s = roadStation(48300);
        p.active = lampSlot(s) === i;
        if (p.active) {
          p.s = s;
          p.w = 1;
        }
      } else if (m < 48300) {
        const j = Math.round((m - warmLeadLamp) / redLampSpacing), target = warmLeadLamp + redLampSpacing * j;
        p.active = j >= 0 && j <= redLampMetres.length && abs(m - target) < 300 && lampSlot(roadStation(target)) === i;
        if (p.active) {
          p.s = roadStation(target);
          p.w = j === 0 ? 1 : 2 + j;
        }
      } else {
        const density = smoothEdge(48300, 62e3, m);
        p.active = i * 0.618033988749895 % 1 < density;
      }
      return p;
    }
    function lampSite(i) {
      return lampFixture(i).s;
    }
    function ordinaryWire(i) {
      const s = -14 + 36 * i, near = lampSlot(s);
      let prev = ordinaryLamp(near - 1).s;
      for (let j = near; j <= near + 1; j++) {
        const next = ordinaryLamp(j).s;
        if (next - prev > 70 && next - prev < 95 && s > prev + 4 && s < next - 4) return null;
        if (Math.abs(s - prev) < 2.4) return prev + 2.4;
        prev = next;
      }
      return Math.abs(s - prev) < 2.4 ? prev + 2.4 : s;
    }
    function wireSite(i) {
      const s = ordinaryWire(i);
      if (!lastLantern || s === null || s < 20500 || s > 62e3) return s;
      const m = trackDistance(s);
      if (m < 21300 || m >= 62e3) return s;
      if (m >= 30300 && m < 48300) return null;
      const density = m < 30300 ? 1 - smoothEdge(21300, 30300, m) : smoothEdge(48300, 62e3, m);
      return Math.floor(i / 4) * 0.618033988749895 % 1 < density ? s : null;
    }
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
    function makeMarkerMotion(markers, write, capacity = markers.length) {
      const { sin: sin2, cos: cos2, hypot, min: min2, max: max2, abs: abs2, exp: exp2 } = Math;
      const down = new Uint8Array(capacity), moving = [];
      const up = new T.Vector3(0, 1, 0);
      const snow = (x, s) => roadSurface(s, x - roadX(s)).worldHeight;
      let count = 0, lastX, lastS, lastYaw;
      function stand(p, i) {
        write(i, p.x, p.y, p.z, new T.Quaternion().setFromAxisAngle(up, p.yaw));
      }
      function reset() {
        down.fill(0);
        moving.length = count = 0;
        lastX = void 0;
        markers.forEach(stand);
      }
      function remap(previous) {
        const flags = down.slice(), indices = new Int32Array(capacity).fill(-1);
        down.fill(0);
        count = 0;
        for (let i = 0; i < markers.length; i++) {
          const old = previous[i];
          if (old < 0) {
            stand(markers[i], i);
            continue;
          }
          indices[old] = i;
          down[i] = flags[old];
          count += down[i];
        }
        for (let i = moving.length - 1; i >= 0; i--) {
          const index = indices[moving[i].i];
          if (index < 0) moving.splice(i, 1);
          else moving[i].i = index;
        }
      }
      function strike(i, body, cb, sb, dx, ds) {
        const x = dx * cb - ds * sb, z = dx * sb + ds * cb;
        const bx = max2(-0.705, min2(0.705, x)), bz = max2(-2.16, min2(2.13, z));
        const rx = x - bx, rz = z - bz, d2 = rx * rx + rz * rz;
        if (d2 > 0.238 * 0.238) return;
        const p = markers[i], d = Math.sqrt(d2);
        const vx = body.v + body.yawRate * bz, vz = body.u - body.yawRate * bx;
        const speed = hypot(vx, vz);
        if (speed < 1e-6) return;
        const nx = d > 1e-6 ? rx / d : vx / speed, nz = d > 1e-6 ? rz / d : vz / speed;
        const wx = cb * nx + sb * nz, ws = cb * nz - sb * nx;
        const a = cos2(p.yaw), b = sin2(p.yaw);
        if (d > 0.17 + 0.0625 * abs2(a * wx + b * ws) + 0.026 * abs2(b * wx - a * ws)) return;
        const closing = vx * nx + vz * nz;
        if (closing <= 0) return;
        const push = 0.65 * closing + 0.28 * speed;
        const ax = 0.47 * (cb * vx + sb * vz) + push * wx, as = 0.47 * (cb * vz - sb * vx) + push * ws;
        const scale = 1 / hypot(ax, as), tx = ax * scale, ts = as * scale;
        const hit = min2(42, 0.82 * closing + 0.18 * speed);
        down[i] = 1;
        count++;
        if (!body.crashing) registerImpact(body, "marker", max2(-1, min2(1, x / 0.88)), hit);
        moving.push({
          i,
          x: p.x,
          s: p.s,
          tx,
          ts,
          axis: new T.Vector3(-ts, 0, -tx),
          yaw: new T.Quaternion().setFromAxisAngle(up, p.yaw),
          theta: 0,
          omega: 1.75 + 1.12 * hit,
          slide: 0.58 * hit,
          lift: 0,
          vy: min2(0.94, max2(0, hit - 4) * 0.045),
          landed: false
        });
      }
      function update(m, h2) {
        const drag = exp2(-(m.landed ? 14 : 7.6) * h2);
        const run = m.slide * h2 * (1 + drag) * 0.5;
        m.slide *= drag;
        m.x += m.tx * run;
        m.s += m.ts * run;
        m.vy -= 9.81 * h2;
        m.lift += m.vy * h2;
        if (m.lift < 0) {
          m.lift = 0;
          m.vy = 0;
        }
        m.omega += h2 * (13.6 * sin2(m.theta) - 0.9 * m.omega);
        m.theta += m.omega * h2;
        let stop = Math.PI * 0.5;
        if (m.theta > 0.6 || m.landed) {
          for (let j = 0; j < 2; j++) {
            const span = sin2(stop), dx = m.tx * span, ds = m.ts * span;
            const rise = snow(m.x + dx * 1.01, m.s + ds * 1.01) - snow(m.x - dx * 0.14, m.s - ds * 0.14);
            stop = Math.atan2(1.15 * span, rise);
          }
          if (m.theta >= stop || m.landed) {
            m.theta = stop;
            m.omega = 0;
            m.landed = true;
          }
        }
        const q = new T.Quaternion().setFromAxisAngle(m.axis, m.theta).multiply(m.yaw);
        const done = m.landed && m.slide < 0.012 && m.lift === 0;
        let y = snow(m.x, m.s);
        if (m.theta > 0.6 || m.landed) {
          const dx = sin2(m.theta) * m.tx, ds = sin2(m.theta) * m.ts, dy = cos2(m.theta);
          const release = m.landed ? 1 : min2(1, (m.theta - 0.6) / max2(0.1, min2(0.55, stop - 0.6)));
          let support = -Infinity;
          const corner = new T.Vector3(), samples = done ? 24 : m.landed ? 12 : 4;
          for (let i = 0; i < 4; i++) {
            corner.set(i & 1 ? 0.0625 : -0.0625, 0, i & 2 ? 0.026 : -0.026).applyQuaternion(q);
            const x = m.x + corner.x, s = m.s - corner.z;
            for (let j = 0; j <= samples; j++) {
              const r = -0.14 + 1.15 * j / samples;
              support = max2(support, snow(x + dx * r, s + ds * r) - corner.y - dy * r);
            }
          }
          y += (support - 8e-3 - y) * release;
        }
        write(m.i, m.x, y + m.lift, -m.s, q);
        return done;
      }
      function step(car, h2) {
        const x = car.x, s = car.s, yaw = car.body;
        const prev = lastX !== void 0 && abs2(lastX - x) < 1 && abs2(lastS - s) < 1 && abs2(lastYaw - yaw) < 0.2;
        const x0 = prev ? lastX : x, s0 = prev ? lastS : s, a0 = prev ? lastYaw : yaw;
        lastX = x;
        lastS = s;
        lastYaw = yaw;
        let lo = 0, hi = markers.length;
        const start = min2(s, s0) - 2.55, end = max2(s, s0) + 2.55;
        while (lo < hi) {
          const mid = lo + hi >> 1;
          if (markers[mid].s < start) lo = mid + 1;
          else hi = mid;
        }
        for (let i = lo; i < markers.length && markers[i].s <= end; i++) {
          const p = markers[i];
          if (down[i] || p.x < min2(x0, x) - 2.55 || p.x > max2(x0, x) + 2.55) continue;
          const n = max2(1, Math.ceil((hypot(x - x0, s - s0) + 2.55 * abs2(yaw - a0)) / 0.075));
          for (let j = 1; j <= n && !down[i]; j++) {
            const f = j / n, a = a0 + (yaw - a0) * f;
            strike(i, car, cos2(a), sin2(a), p.x - x0 - (x - x0) * f, p.s - s0 - (s - s0) * f);
          }
        }
        if (!moving.length) return false;
        for (let i = moving.length - 1; i >= 0; i--) if (update(moving[i], h2)) moving.splice(i, 1);
        return true;
      }
      function checkpoint() {
        const saved = structuredClone({ down, count, lastX, lastS, lastYaw });
        const copy = ({ axis, yaw, ...motion }) => ({ ...motion, axis: axis.clone(), yaw: yaw.clone() });
        const active = moving.map(copy);
        return () => {
          down.set(saved.down);
          ({ count, lastX, lastS, lastYaw } = saved);
          moving.length = 0;
          for (const m of active) moving.push(copy(m));
        };
      }
      reset();
      return { step, reset, remap, checkpoint, get active() {
        return moving.length;
      }, get fallen() {
        return count;
      } };
    }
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
      const mat = new T.ShaderMaterial({ uniforms: lightUniforms, vertexShader: LANTERN_VERTEX + `
 attribute vec2 detail;
 varying vec3 P,N,L;
 varying vec2 data;
 void main(){
   vec3 local=position;
   local.y+=detail.x*.59*position.x*smoothstep(.83,.959,position.y);
   vec3 n=normal;
   n.x-=detail.x*.59*n.y*step(.85,position.y);
   P=(instanceMatrix*vec4(local,1.)).xyz;
   N=mat3(instanceMatrix)*n;
   L=local;data=detail;
   gl_Position=projectionMatrix*viewMatrix*vec4(${lanternPoint("P")},1.);
 }`, fragmentShader: WORLD_LIGHT + `
 varying vec3 P,N,L;
 varying vec2 data;
 float grain(vec2 p){
   vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   k+=dot(k,k.yzx+33.33);
   return fract((k.x+k.y)*k.z);
 }
 void main(){
   vec3 n=normalize(N);
   vec2 xy=vec2(L.x*data.x,L.y);
   vec2 pixel=max(fwidth(xy),vec2(.0001));
   float slant=xy.y-.59*xy.x;
   float aa=max(.0004,.52*fwidth(slant));
   float band=1.-smoothstep(.15-aa,.15+aa,abs(slant-.643));
   float seed=data.y;
   float chip=grain(floor((L.xy+seed)*390.));
   float stain=sin(95.*L.x+seed*57.)*sin(74.*L.y+seed*31.);
   float soil=1.-smoothstep(.02,.35+seed*.12,L.y+stain*.052);
   vec3 plastic=mix(vec3(.57,.565,.528),vec3(.009,.010,.013),band);
   plastic*=.91+.08*seed+.11*(chip-.5)+.018*stain;
   plastic=mix(plastic,vec3(.24,.205,.168),soil*(.51+.16*chip));
   float cap=slant+.0028*stain+.003*chip;
   float snow=smoothstep(.968-.015*seed-aa,.969-.015*seed+aa,cap);
   snow=max(snow,1.-smoothstep(.011,.082,L.y+.022*stain+.036*chip));
   plastic=mix(plastic,vec3(.80,.82,.865),snow);
   float beam;
   vec3 irradiance=winterLightingParts(P,n,1.,0.,beam);
   vec3 shade=plastic*irradiance;
   // Antialias the finite width of the prismatic strip. The return is
   // illuminated only by the incident, shadow-tested headlight beam.
   if(L.z>.023&&L.y>.44&&L.y<.85){
     vec2 uv=xy-vec2(0.,.642);
     vec2 r=abs(uv)-vec2(.021,.088);
     float sd=length(max(r,vec2(0.)))+min(max(r.x,r.y),0.)-.006;
     float f=max(.0001,.55*max(pixel.x,pixel.y));
     float frame=1.-smoothstep(.005-f,.005+f,sd);
     float lens=1.-smoothstep(-f,f,sd);
     float ridge=exp(-abs(sd+.001)*790.);
     float cells=.5+.5*cos(uv.x*829.)*cos(uv.y*829.);
     float prism=mix(.89,.67+.42*cells,1.-smoothstep(.001,.006,f));
     vec3 toCar=normalize(car-P),toEye=normalize(cameraPosition-P);
     vec3 offset=toEye-toCar;
     float incidence=smoothstep(.30,.91,dot(n,toCar));
     float alignment=1./(1.+85.*dot(offset,offset));
     float returned=beam*alignment*incidence*prism*(.91+.09*seed);
     shade=mix(shade,vec3(.022,.019,.018)*irradiance,frame);
     vec3 substrate=vec3(.29,.006,.003)*irradiance;
     vec3 reflex=returned*vec3(7.7,.043,.009);
     shade=mix(shade,substrate+reflex+ridge*irradiance*.062,lens);
   }
   gl_FragColor=vec4(winterFog(shade,P),1.);
 }` });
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
