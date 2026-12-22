// @module: построение полотна дороги и обочин (первую строку build.mjs срезает; исходник — legacy v93)
    function buildRoad(THREE, scene, roadX2, lightUniforms2, widening = outerWidening) {
      const halfWidth = 4.86;
      const streaming = typeof endless !== "undefined" && endless;
      const start = -136, steps = 7, rows = streaming ? 0 : (worldEnd - start) * steps + 1;
      let state = 2135587861;
      if (streaming) state = state ^ rallySeed || 1487657745;
      function random() {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        return (state >>> 0) / 4294967296;
      }
      const lattice = new Float32Array(65536);
      for (let i = 0; i < 65536; i++) lattice[i] = random() * 2 - 1;
      function noise(x, z, mask = 255) {
        const ix = Math.floor(x), iz = Math.floor(z);
        let u2 = x - ix, v = z - iz;
        u2 = u2 * u2 * (3 - 2 * u2);
        v = v * v * (3 - 2 * v);
        const a = ix & mask, b = ix + 1 & mask, c = (iz & mask) << 8, d = (iz + 1 & mask) << 8;
        return (lattice[a + c] * (1 - u2) + lattice[b + c] * u2) * (1 - v) + (lattice[a + d] * (1 - u2) + lattice[b + d] * u2) * v;
      }
      const clamp2 = (x) => Math.max(0, Math.min(1, x));
      function ramp(a, b, x) {
        const t = clamp2((x - a) / (b - a));
        return t * t * (3 - 2 * t);
      }
      function bell2(x) {
        return Math.exp(-x * x);
      }
      function snowTexture() {
        const n = 512, max2 = n - 1, h2 = new Float32Array(n * n), bytes = new Uint8Array(n * n * 4);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const k = j * n + i;
          const lo = noise(i / 32 + 7, j / 32 + 4, 15), m = noise(i / 8 + 20, j / 8 + 12, 63);
          const hi = noise(i / 4, j / 4, 127), dust = noise(i / 2 + 77, j / 2 + 55, 255);
          h2[k] = lo * 0.34 + m * 0.26 + hi * 0.14 + dust * 0.1 + (random() - 0.5) * 0.12;
          bytes[k * 4 + 2] = Math.round(255 * clamp2(0.5 + h2[k] * 0.83));
          bytes[k * 4 + 3] = Math.floor(random() * 256);
        }
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const k = (j * n + i) * 4;
          bytes[k] = Math.round(255 * clamp2(0.5 + (h2[j * n + (i - 1 & max2)] - h2[j * n + (i + 1 & max2)]) * 1.15));
          bytes[k + 1] = Math.round(255 * clamp2(0.5 + (h2[(j - 1 & max2) * n + i] - h2[(j + 1 & max2) * n + i]) * 1.15));
        }
        const tex = new THREE.DataTexture(bytes, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
        tex.name = "Snow | granular slope and crystal density";
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        return tex;
      }
      const xs = [0];
      for (let i = 1; i <= 35; i++) xs.push(i * 0.125);
      for (let i = 1; i <= 26; i++) xs.push(4.375 + i * 0.08);
      xs.push(6.53, 6.61, 6.72, 6.83, 6.91, 6.99, 7.07, 7.15, 7.25, 7.35, 7.45, 7.55, 7.65, 7.78, 7.92, 8.06, 8.2, 8.35, 8.5, 8.65, 8.8, 9.5, 10.3, 11.3, 12.5, 14, 16, 19, 23, 28, 34, 41, 49, 57, 65);
      xs.unshift(...xs.slice(1).reverse().map((x) => -x));
      const cols = xs.length, count = cols * rows;
      const xyz = new Float32Array(count * 3), normal = new Int16Array(count * 3);
      const relief = new Float32Array(count), reach = xs.map((x) => bankReach(x));
      const profileRows = Math.ceil(rows / 256);
      const profile = new Float32Array(profileRows * 512 * 4);
      const span = 48 * steps, stride = 6 * (cols - 1);
      const clipPoint = new THREE.Vector3(), extent = { lo: 0, hi: 0 };
      function rangeForView(s, camera) {
        extent.lo = s - 121;
        extent.hi = s + 121;
        if (!camera) return extent;
        camera.updateMatrixWorld(true);
        let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < 8; i++) {
          const z = -clipPoint.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).unproject(camera).z;
          lo = Math.min(lo, z);
          hi = Math.max(hi, z);
        }
        extent.lo = Math.max(extent.lo, lo - 0.6);
        extent.hi = Math.min(extent.hi, hi + 0.6);
        return extent;
      }
      const jump = 3, tail = streaming ? 0 : (rows - 1) % span;
      const tailBase = span + span / jump;
      const rearWindOff = { value: false }, rearJump = 6, mid = (cols - 1) / 2;
      const rearCols = [];
      for (let i = 0; i < cols; i++) {
        const d = Math.abs(i - mid);
        if (d === mid || d % (d >= 28 && d <= 80 ? 2 : 4) === 0) rearCols.push(i);
      }
      const rearStride = 6 * (rearCols.length - 1);
      const rearBase = (tailBase + Math.ceil(tail / jump)) * stride;
      const rearTail = rearBase + span / rearJump * rearStride;
      const index = new Uint16Array(rearTail + Math.ceil(tail / rearJump) * rearStride);
      const across = new Float32Array((span + 1) * cols);
      for (let j = 0; j <= span; j++) across.set(xs, j * cols);
      function strips(base, end, step) {
        for (let j = 0; j < end; j += step) {
          const next = Math.min(j + step, end) * cols;
          let q = (base + j / step) * stride;
          for (let i = 0; i < cols - 1; i++) {
            const p = j * cols + i, r = next + i;
            index[q++] = p;
            index[q++] = p + 1;
            index[q++] = r + 1;
            index[q++] = p;
            index[q++] = r + 1;
            index[q++] = r;
          }
        }
      }
      strips(0, span, 1);
      strips(span, span, jump);
      if (tail) strips(tailBase, tail, jump);
      function rearStrips(base, end) {
        let q = base;
        for (let row = 0; row < end; row += rearJump) {
          const a = row * cols, b = Math.min(end, row + rearJump) * cols;
          for (let j = 1; j < rearCols.length; j++) {
            const l = rearCols[j - 1], r = rearCols[j];
            index[q++] = a + l;
            index[q++] = a + r;
            index[q++] = b + r;
            index[q++] = a + l;
            index[q++] = b + r;
            index[q++] = b + l;
          }
        }
      }
      rearStrips(rearBase, span);
      if (tail) rearStrips(rearTail, tail);
      function selectRoadView(camera) {
        rearWindOff.value = !!(detail.rearGrid && detail.mirror && camera && lightUniforms2.fogLimit.value < 50);
      }
      function drawRows(geometry, a, b, length) {
        if (rearWindOff.value) {
          const first2 = Math.floor(a / rearJump), last2 = Math.ceil(b / rearJump);
          geometry.setDrawRange((length === span ? rearBase : rearTail) + first2 * rearStride, (last2 - first2) * rearStride);
          return;
        }
        if (!detail.road) {
          geometry.setDrawRange(a * stride, (b - a) * stride);
          return;
        }
        const first = Math.floor(a / jump), last = Math.ceil(b / jump);
        geometry.setDrawRange(((length === span ? span : tailBase) + first) * stride, (last - first) * stride);
      }
      function writeRow(j, s, xyz2, relief2, profile2) {
        const x0 = roadX2(s), h0 = 0.011 * noise(s * 0.52, 6) + 0.012 * noise(s * 0.18, 12);
        const level = roadElevation(s), tilt2 = roadTilt(s);
        const a = 0.21 * Math.sin(0.126 * s + 0.7) + 0.34 * noise(s * 0.042, 13) + 0.061 * noise(s * 0.17, 55);
        const b = -1.7 + 0.48 * noise(s * 0.047, 2) + 0.23 * Math.cos(0.184 * s);
        const c = 1.59 + 0.47 * noise(s * 0.038, 18) - 0.22 * Math.sin(0.107 * s);
        const line = 0.68 + 0.23 * noise(45, s * 0.32) + 0.09 * noise(46, s * 1.7);
        const spread = 0.085 * noise(s * 0.34, 23);
        const baseRow = j * 8;
        profile2[baseRow] = a;
        profile2[baseRow + 1] = b;
        profile2[baseRow + 2] = c;
        profile2[baseRow + 3] = line;
        for (let side = -1; side <= 1; side += 2) {
          const offset = side < 0 ? 33 : 77;
          const z = s + offset;
          const edge = halfWidth + 0.17 * noise(s * 0.126, offset) + 0.1 * noise(s * 0.61, offset) + 0.053 * noise(s * 2.7, offset) + widening(s, side);
          profile2[baseRow + (side > 0 ? 5 : 4)] = edge;
          profile2[baseRow + (side > 0 ? 7 : 6)] = gladeWidth(s, side);
          const high = 0.44 + 0.1 * noise(s * 0.22, offset - 6) + 0.062 * noise(s * 1.6, offset + 4);
          const crest = 0.975 + 0.125 * noise(s * 0.51, offset + 11);
          const low = side === -1 ? 0 : cols - 1 >> 1, end = side === -1 ? cols - 1 >> 1 : cols;
          for (let i = low; i < end; i++) {
            const id = j * cols + i, x = xs[i], r = Math.abs(x), wx = x0 + x;
            const d = r - edge;
            const t0 = Math.abs(x - a) - 0.783, t1 = Math.abs(x - b) - 0.803, t2 = Math.abs(x - c) - 0.764;
            let y;
            const foot = ramp(-0.43, 0.22, d);
            if (d <= 0.25) {
              const field = noise(x * 1.5, s * 0.66), powder = noise(x * 5, s * 2.93);
              const base = h0 + 0.012 * field + 6e-3 * powder + 0.011 * noise(x * 5.4, s * 0.39);
              const ruts = bell2(t0 / (0.181 + spread * 0.42)) * line + 0.57 * bell2(t1 / 0.215) + 0.5 * bell2(t2 / 0.221);
              const edgeFill = 0.05 * foot * (0.72 + 0.35 * field + 0.35 * powder);
              y = base - 0.054 * ruts + 9e-3 * bell2((Math.abs(t0) - 0.245) / 0.065) + edgeFill;
              y += (h0 + 0.033 - y) * ramp(-0.04, 0.25, d);
            } else y = h0 + 0.033;
            const contact = ramp(0.015, 0.72, d) * (1 - ramp(0.94, 1.55, d));
            if (d > -0.18) {
              const underwood = 0.56 + (0.08 + 0.27 * ramp(6.6, 26, r)) * noise(wx * 0.16, s * 0.154) + 0.106 * noise(wx * 0.47, s * 0.54) + 0.047 * noise(wx * 1.25, s * 1.35);
              const n1 = noise(r * 3.1, z * 1.72), n2 = noise(r * 7.7, z * 4.68);
              const rib = noise(s * 3.43 + side * r * 1.13, offset + 9);
              const wall = ramp(-0.04, crest, d + contact * (0.056 * n1 + 0.026 * n2 + 0.04 * rib));
              const lip = high * wall + contact * (0.061 * n1 + 0.032 * n2 + 0.047 * rib) + 0.037 * noise(r * 3.1, s * 2.4) * ramp(0.42, 1.2, d);
              y = y * (1 - wall) + lip;
              y += (underwood - y) * ramp(crest, 2.13, d);
              if (r > 10) y += ramp(10, 65, r) * (0.56 + 1.3 * noise(wx * 0.042, s * 0.039));
            }
            relief2[id] = y;
            xyz2[id * 3] = wx;
            xyz2[id * 3 + 1] = level + tilt2 * reach[i] + y;
            xyz2[id * 3 + 2] = -s;
          }
        }
        return x0;
      }
      for (let j = 0; j < rows; j++) writeRow(j, start + j / steps, xyz, relief, profile);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = 3 * (j * cols + i), l = i ? k - 3 : k, r = i + 1 < cols ? k + 3 : k;
        const u2 = j ? k - cols * 3 : k, v = j + 1 < rows ? k + cols * 3 : k;
        const dx = (xyz[r + 1] - xyz[l + 1]) / (xyz[r] - xyz[l]);
        const ds = (xyz[v + 1] - xyz[u2 + 1] - dx * (xyz[v] - xyz[u2])) / (xyz[u2 + 2] - xyz[v + 2]);
        const inv = 32767 / Math.sqrt(1 + dx * dx + ds * ds);
        normal[k] = Math.round(-dx * inv);
        normal[k + 1] = Math.round(inv);
        normal[k + 2] = Math.round(ds * inv);
      }
      const profileTex = streaming ? null : new THREE.DataTexture(profile, 512, profileRows, THREE.RGBAFormat, THREE.FloatType);
      if (profileTex) profileTex.needsUpdate = true;
      if (!streaming) state = 3061046;
      const wind = powderFlow(THREE, roadX2, halfWidth);
      const uniforms = Object.assign({}, lightUniforms2, wind.maps, { rearWindOff, snowGrain: { value: snowTexture() }, roadProfile: { value: profileTex } });
      const outerSteps = 10, outerCols = 2 * (outerSteps + 1);
      const vertexShader = LANTERN_VERTEX + `
    varying vec3 vSnowPosition, vSnowNormal;
    varying vec4 vRoadData;
    varying vec2 vWear;
    varying float vGlade;
    ${driftingShadow}
    attribute float roadData;
#ifdef WAVE_HORIZON
    varying vec3 rimPoint;
#endif
    uniform bool rearWindOff;
    uniform highp sampler2D roadProfile;
    void main() {
      vec4 p=vec4(position,1.);
      vSnowNormal=normal;
      int row=${streaming ? "gl_VertexID/" + cols + "+1" : "int((-p.z+" + (-start).toFixed(1) + ")*" + steps.toFixed(1) + "+.5)"};
#ifdef WAVE_HORIZON
      // Extend the terminal snow sample, retaining the original seam.
      row=gl_VertexID/${outerCols}+1;
      float amount=smoothstep(0.,.042,lanternArc.w);
      float outward=amount*float(gl_VertexID%${outerSteps + 1})*7.6;
      p.x+=sign(roadData)*outward;
#endif
      ivec2 texel=ivec2(2*(row%256),row/256);
      vec4 tracks=texelFetch(roadProfile,texel,0);
      vec4 verges=texelFetch(roadProfile,texel+ivec2(1,0),0);
      vGlade=roadData<0.?verges.z:verges.w;
      float edge=roadData<0.?verges.x:verges.y;
      vRoadData=vec4(roadData,abs(roadData)-edge,tracks.xy);
#ifdef WAVE_HORIZON
      vRoadData.xy+=vec2(sign(roadData),1.)*outward;
      vGlade+=outward;
#endif
      vWear=tracks.zw;
      vSnowPosition=p.xyz;
      if(rearWindOff){
        driftSection=vec3(1.,0.,0.);
        beamTransmission=1.;
      }else beamTransmission=underWind(p.xyz,vRoadData.x);
      gl_Position=projectionMatrix * viewMatrix * p;
#ifdef LANTERN_CURVE
          ${lastLantern ? "if(lanternArc.w>0. && -p.z>lanternArc.x)gl_Position=projectionMatrix * viewMatrix * vec4(lanternProject(p.xyz),p.w);" : ""}
#endif
#ifdef WAVE_HORIZON
      // The bowl begins beyond the last ordinary column. Its slope is
      // zero at the join and the far side dissolves into the sky dome.
      rimPoint=lanternProject(p.xyz);
      rimPoint.y+=amount*.030*outward*outward/(1.+.017*outward);
      gl_Position=projectionMatrix*viewMatrix*vec4(rimPoint,1.);
#endif
    }`;
      const fragmentShader = `
    ${lastLantern ? "uniform vec4 lanternArc;" : ""}
#ifdef WAVE_HORIZON
    varying vec3 rimPoint;
#endif
    uniform sampler2D snowGrain;
    varying vec3 vSnowPosition, vSnowNormal;
    varying vec4 vRoadData;
    varying vec2 vWear;
    varying float vGlade;
    varying float beamTransmission;
    ${WORLD_LIGHT}
    ${groundWind}
    float snowBand(float d,float w,float feather) {
      return 1.-smoothstep(w-feather,w+feather,abs(d));
    }
    void main(){
      vec3 P=vSnowPosition;
      vec3 N=normalize(vSnowNormal);
      // Tiny shared rear capture. Keep the actual banks, tyre tracks,
      // lit snow and silhouettes. Skip frost sparkle and the blowing powder.
      if(fogLimit<50.){
        float rut=1.-smoothstep(.10,.34,abs(abs(vRoadData.x-vRoadData.z)-.783));
        vec3 base=vec3(.82,.84,.86)*(1.-.18*rut)*(1.-.6*smoothstep(1.,6.,vRoadData.y-vGlade));
        vec3 lit=winterLight(P,N)*base;
        gl_FragColor=vec4(winterFog(lit,P),1.);
        #include <colorspace_fragment>
        return;
      }
      vec2 uv=vec2(vRoadData.x,-P.z);
      float shoulder=vRoadData.y;
      float bank=smoothstep(-.28,.36,shoulder);
      float foot=1.-smoothstep(.0,.91,abs(shoulder-.29));
      float forest=smoothstep(1.22,5.1,shoulder-vGlade);
      vec2 worldUV=P.xz+vec2(.36,-.5)*P.y;
      vec4 crust=texture2D(snowGrain,worldUV*.1421)-.5;
      vec4 fine=texture2D(snowGrain,worldUV*.654)-.5;
      vec4 lumps=texture2D(snowGrain,worldUV*.0347)-.5;
      vec4 scuff=texture2D(snowGrain,uv*vec2(.42,.027))-.5;
      vec4 scrape=texture2D(snowGrain,vec2(uv.x+.14*lumps.b,uv.y)*vec2(.137,.0083))-.5;
      float distortion=crust.b*.073+fine.b*.031+lumps.b*.075;
      float x=uv.x+distortion;
      float car1=abs(x-vRoadData.z)-.783;
      float car2=abs(x-vRoadData.w)-.803;
      float car3=abs(x-vWear.x)-.764;
      float fade=1.-bank;
      float granular=crust.b*.5+scuff.b*.46+fine.a*.14;
      float ws=max(.001,fwidth(car1));
      float rw=.135+granular*.123;
      float rut=snowBand(car1,rw,.054+ws);
      float tire2=snowBand(car2,.139,.068+ws);
      float tire3=snowBand(car3,.156,.085+ws);
      float trench=snowBand(car1,.30,.191+ws);
      float oldRuts=tire2*(.72+crust.b)+tire3*(.64+lumps.b*.75);
      float pressure=clamp((rut*vWear.y+.29*trench+.74*oldRuts)*fade,0.,1.);
      float fray=snowBand(abs(car1)-.183,.022,.018+ws)*fade;
      float slush=smoothstep(.03,.31,granular+.047)*(.56+crust.a*.7);
      float treadPhase=uv.y*8.15+abs(car1)*5.75+scuff.b*.63;
      float tread=(1.-smoothstep(.14,.34,abs(fract(treadPhase)-.5)))
                  *(1.-smoothstep(.22,.62,fwidth(treadPhase)));
      float grating=pressure*scuff.b*.26+fade*(scuff.b*.201+scrape.b*.185);
      float dirty=pressure*(.26+granular*.35+lumps.b*.39+slush*.20+.07*tread)
                 +.092*fray+grating+.094*fade;
      dirty+=fade*(.12*crust.b+.067*fine.a+.086*lumps.b);
      vec3 base=vec3(.82,.84,.86)*mix(vec3(1.),vec3(.47,.409,.362),clamp(dirty*1.57,0.,1.));
      float woodsAO=forest*(.19+.23*lumps.b+.075*crust.b);
      float groundAO=foot*(.13+.21*crust.b-.12*scuff.b);
      float powderTone=1.+(.072+.094*bank)*crust.b+.15*lumps.b+.085*fine.b;
      float slopeAO=1.-.33*clamp(1.-N.y,0.,1.);
      base*=powderTone*slopeAO*(1.-woodsAO-groundAO);
      vec2 roughness=(.088+.23*foot+.043*forest)*crust.rg+
                     (.082+.093*foot)*fine.rg+.085*lumps.rg;
      roughness.x+=fade*scuff.r*(.085+.15*pressure);
      // The grid widens past the bank. Reduce the influence of long,
      // thin triangles on grazing headlights without changing tyre contact.
      float crest=smoothstep(.59,1.31,shoulder);
      float verge=smoothstep(-.36,.1,shoulder);
      vec3 broad=normalize(vec3(-sign(vRoadData.x)*.50*(1.-crest),1.,0.));
      vec3 slope=mix(N,broad,verge*mix(.79,.90,crest));
      roughness*=1.-.56*verge;
      vec3 normalSnow=normalize(slope+vec3(roughness.x,0.,roughness.y));
      float scatter=.24*verge*(1.-smoothstep(1.3,3.8,shoulder));
      vec3 lit=winterIncident(P,normalSnow,beamTransmission,scatter)*base;
      float openSnow=smoothstep(2.,21.,vGlade)*smoothstep(.4,5.,shoulder)*(1.-.88*forest);
      lit+=base*vec3(.014,.020,.030)*openSnow*max(normalSnow.y,0.);
      // Smooth ice in ruts only catches a lamp at grazing incidence.
      vec3 eye=normalize(cameraPosition-P);
      float shine=0.;
      for(int i=0;i<6;i++) {
        vec3 l=lamps[i].xyz-P;
        float len2=max(dot(l,l),.01);
        if(len2>=1250.)continue;
        vec3 h=normalize(eye+l*inversesqrt(len2));
        float angle=max(dot(normalSnow,h),0.);
        shine+=pow(angle,62.)*min(1.,132./len2)*(1.-smoothstep(230.,1250.,len2));
      }
      float micro=smoothstep(.32,.498,fine.a)*smoothstep(.10,.36,crust.b);
      lit*=1.+(.042+.28*pressure)*shine+micro*.33;
      ${lastLantern ? `      if(lanternArc.w>0.){
        float arc=clamp(-P.z-lanternArc.x,0.,lanternArc.z)*lanternArc.w;
        float sky=sin(arc);
        float lane=1.-smoothstep(-.4,.65,shoulder);
        float bendLight=sky*(.18+.82*sky);
        lit+=base*vec3(.132,.162,.204)*bendLight*(.34+.66*lane);
      }` : ""}
      lit=driftOverRoad(lit,P);
#ifdef WAVE_HORIZON
      float outer=smoothstep(65.,94.,abs(vRoadData.x));
      vec3 fogPoint=mix(P,rimPoint,outer);
      vec3 dome=cameraPosition+normalize(rimPoint-cameraPosition)*112.;
      vec3 haze=winterFog(vec3(0.),dome);
      lit+=base*vec3(.034,.042,.057)*outer;
      gl_FragColor=vec4(mix(winterFog(lit,fogPoint),haze,smoothstep(91.,126.,abs(vRoadData.x))),1.);
#else
      gl_FragColor=vec4(winterFog(lit,P),1.);
#endif
      #include <colorspace_fragment>
    }`;
      const materialName = "Powder, ice and wheel ruts";
      const indexAttr = new THREE.BufferAttribute(index, 1), acrossAttr = new THREE.BufferAttribute(across, 1);
      if (streaming) return streamRoad();
      const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
      mat.name = materialName;
      const sections = [];
      for (let first = 0; first < rows - 1; first += span) {
        const last = Math.min(rows - 1, first + span);
        const lo = first * cols * 3, hi = (last + 1) * cols * 3;
        const geom = new THREE.BufferGeometry();
        geom.setIndex(indexAttr);
        geom.setAttribute("position", new THREE.BufferAttribute(xyz.subarray(lo, hi), 3));
        geom.setAttribute("normal", new THREE.BufferAttribute(normal.subarray(lo, hi), 3, true));
        geom.setAttribute("roadData", acrossAttr);
        const surface = new THREE.Mesh(geom, mat);
        surface.name = "Winter road \u2022 snow banks and forest floor";
        surface.frustumCulled = false;
        scene.add(surface);
        sections.push({ first, last, surface });
      }
      function updateRoad(t, s, camera) {
        if (!Number.isFinite(s)) return;
        selectRoadView(camera);
        const { lo, hi } = rangeForView(s, camera);
        const from = Math.max(0, Math.floor((lo - start) * steps));
        const to = Math.min(rows - 1, Math.ceil((hi - start) * steps));
        for (const { first, last, surface } of sections) {
          const a = Math.max(first, from), b = Math.min(last, to);
          surface.visible = a < b;
          if (a < b) drawRows(surface.geometry, a - first, b - first, last - first);
        }
      }
      updateRoad(0, 0);
      updateRoad.wind = wind.update;
      updateRoad.surface = (s, x) => {
        const f = Math.max(0, Math.min(rows - 1, (s - start) * steps)), j = Math.min(rows - 2, Math.floor(f));
        return sample(j, f - j, x, xyz, relief, profile);
      };
      function sample(j, v, x, xyz2, relief2, profile2) {
        let lo = 0, hi = cols - 1;
        while (hi - lo > 1) {
          const mid2 = lo + hi >> 1;
          if (xs[mid2] <= x) lo = mid2;
          else hi = mid2;
        }
        const p = clamp2((x - xs[lo]) / (xs[hi] - xs[lo]));
        const i = j * cols + lo, k = i + cols;
        const h0 = relief2[i] + p * (relief2[i + 1] - relief2[i]), h1 = relief2[k] + p * (relief2[k + 1] - relief2[k]);
        const a0 = i * 3 + 1, a1 = k * 3 + 1;
        const y0 = xyz2[a0] + p * (xyz2[a0 + 3] - xyz2[a0]), y1 = xyz2[a1] + p * (xyz2[a1 + 3] - xyz2[a1]);
        const n = 8 * j, e = n + (x >= 0 ? 5 : 4), edge = profile2[e] + v * (profile2[e + 8] - profile2[e]);
        const a = profile2[n] + v * (profile2[n + 8] - profile2[n]);
        const b = profile2[n + 1] + v * (profile2[n + 9] - profile2[n + 1]);
        const d = profile2[n + 2] + v * (profile2[n + 10] - profile2[n + 2]);
        const rut = bell2((Math.abs(x - a) - 0.783) / 0.18) + 0.57 * bell2((Math.abs(x - b) - 0.803) / 0.215) + 0.5 * bell2((Math.abs(x - d) - 0.764) / 0.221);
        return { height: h0 + v * (h1 - h0), worldHeight: y0 + v * (y1 - y0), rut: Math.min(1, rut), edge };
      }
      return updateRoad;
      function streamRoad() {
        const radius = 6, outer = radius + 1, capacity = 2 * outer + 1, metres = span / steps;
        const lines = span + 3, verts = cols * lines, texRows = Math.ceil(lines / 256);
        const slots = Array.from({ length: capacity }, () => {
          const xyz2 = new Float32Array(verts * 3), normal2 = new Int16Array(verts * 3);
          const relief2 = new Float32Array(verts), axis = new Float64Array(lines);
          const profile2 = new Float32Array(texRows * 512 * 4);
          const tex = new THREE.DataTexture(profile2, 512, texRows, THREE.RGBAFormat, THREE.FloatType);
          const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: { ...uniforms, roadProfile: { value: tex } }
          });
          material.name = materialName;
          const g = new THREE.BufferGeometry();
          const pos = new THREE.BufferAttribute(xyz2.subarray(3 * cols, -3 * cols), 3).setUsage(THREE.DynamicDrawUsage);
          const norm = new THREE.BufferAttribute(normal2.subarray(3 * cols, -3 * cols), 3, true).setUsage(THREE.DynamicDrawUsage);
          g.setIndex(indexAttr);
          g.setAttribute("position", pos);
          g.setAttribute("normal", norm);
          g.setAttribute("roadData", acrossAttr);
          const surface = new THREE.Mesh(g, material);
          surface.name = "Winter road \u2022 snow banks and forest floor";
          surface.frustumCulled = false;
          surface.visible = false;
          scene.add(surface);
          return { id: null, row: 0, xyz: xyz2, normal: normal2, relief: relief2, profile: profile2, axis, tex, pos, norm, surface };
        });
        const slot = (id) => slots[(id % capacity + capacity) % capacity];
        function normals(tile, j) {
          const { xyz: xyz2, normal: normal2, axis } = tile;
          const dxCentre = axis[j + 1] - axis[j - 1], delta = cols * 3;
          for (let i = 0, k = j * delta; i < cols; i++, k += 3) {
            const l = i ? i - 1 : i, r = i + 1 < cols ? i + 1 : i;
            const dx = (xyz2[k + 3 * (r - i) + 1] - xyz2[k + 3 * (l - i) + 1]) / (xs[r] - xs[l]);
            const ds = (xyz2[k + delta + 1] - xyz2[k - delta + 1] - dx * dxCentre) * (0.5 * steps);
            const scale = 32767 / Math.sqrt(1 + dx * dx + ds * ds);
            normal2[k] = Math.round(-dx * scale);
            normal2[k + 1] = Math.round(scale);
            normal2[k + 2] = Math.round(ds * scale);
          }
        }
        function prepare(id, budget) {
          const t = slot(id);
          if (t.id !== id) {
            t.id = id;
            t.row = 0;
            t.surface.visible = false;
          }
          if (t.row === lines) return;
          const stop = Math.min(lines, t.row + budget);
          for (; t.row < stop; t.row++) {
            const j = t.row, key = id * span + j - 1;
            t.axis[j] = writeRow(j, key / steps, t.xyz, t.relief, t.profile);
            if (j >= 2) normals(t, j - 1);
          }
          if (t.row !== lines) return;
          t.pos.needsUpdate = t.norm.needsUpdate = t.tex.needsUpdate = true;
        }
        let centre = null;
        function ensure(s) {
          if (!Number.isFinite(s)) return;
          const id = Math.floor(s / metres), jump2 = centre === null || Math.abs(id - centre) > 1;
          if (id !== centre) {
            for (let i = id - radius; i <= id + radius; i++) prepare(i, lines);
            centre = id;
          }
          const budget = jump2 ? lines : 6;
          prepare(id - outer, budget);
          prepare(id + outer, budget);
        }
        const rimStride = 12 * outerSteps;
        let rimIndex = null;
        function updateRim(slot2, a, b) {
          if (!rimIndex) {
            const index2 = new Uint16Array((span + span / jump) * rimStride);
            let k = 0;
            for (const step of [1, jump]) for (let j = 0; j < span; j += step) for (let side = 0; side < 2; side++) for (let i = 0; i < outerSteps; i++) {
              const p = j * outerCols + side * (outerSteps + 1) + i, delta = step * outerCols;
              const l = side ? p : p + 1, r = side ? p + 1 : p;
              index2[k++] = l;
              index2[k++] = r;
              index2[k++] = r + delta;
              index2[k++] = l;
              index2[k++] = r + delta;
              index2[k++] = l + delta;
            }
            rimIndex = new THREE.BufferAttribute(index2, 1);
          }
          if (!slot2.rim) {
            const g = new THREE.BufferGeometry(), count2 = (span + 1) * outerCols;
            g.setIndex(rimIndex);
            g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count2 * 3), 3));
            g.setAttribute("normal", new THREE.BufferAttribute(new Int16Array(count2 * 3), 3, true));
            g.setAttribute("roadData", new THREE.BufferAttribute(new Float32Array(count2), 1));
            const material = new THREE.ShaderMaterial({
              vertexShader,
              fragmentShader,
              uniforms: slot2.surface.material.uniforms,
              defines: { WAVE_HORIZON: 1, LANTERN_CURVE: 1 }
            });
            const rim2 = slot2.rim = new THREE.Mesh(g, material);
            rim2.name = "Distant snow horizon";
            rim2.frustumCulled = false;
            scene.add(rim2);
          }
          const rim = slot2.rim;
          rim.visible = true;
          const first = detail.road ? Math.floor(a / jump) : a, last = detail.road ? Math.ceil(b / jump) : b;
          rim.geometry.setDrawRange(((detail.road ? span : 0) + first) * rimStride, (last - first) * rimStride);
          if (rim.userData.row === slot2.id) return;
          const { position, normal: normal2, roadData } = rim.geometry.attributes;
          for (let j = 0; j <= span; j++) for (let side = 0; side < 2; side++) {
            const k = 3 * ((j + 1) * cols + (side ? cols - 1 : 0));
            for (let i = 0; i <= outerSteps; i++) {
              const at = j * outerCols + side * (outerSteps + 1) + i;
              for (let d = 0; d < 3; d++) {
                position.array[at * 3 + d] = slot2.xyz[k + d];
                normal2.array[at * 3 + d] = slot2.normal[k + d];
              }
              roadData.array[at] = xs[side ? cols - 1 : 0];
            }
          }
          position.needsUpdate = normal2.needsUpdate = roadData.needsUpdate = true;
          rim.userData.row = slot2.id;
        }
        function update(t, s, camera) {
          if (!Number.isFinite(s)) return;
          selectRoadView(camera);
          const { lo, hi } = rangeForView(s, camera);
          const from = Math.floor(lo * steps), to = Math.ceil(hi * steps);
          for (const slot2 of slots) {
            const first = slot2.id * span;
            const a = Math.max(0, from - first), b = Math.min(span, to - first);
            const visible = slot2.row === lines && a < b;
            slot2.surface.visible = visible;
            if (visible) drawRows(slot2.surface.geometry, a, b, span);
            if (visible && lastLantern && lanternArc.value.w > 0 && lightUniforms2.fogLimit.value > 65) updateRim(slot2, a, b);
            else if (slot2.rim) slot2.rim.visible = false;
          }
        }
        const probe = {
          key: null,
          xyz: new Float32Array(6 * cols),
          relief: new Float32Array(2 * cols),
          profile: new Float32Array(16)
        };
        update.surface = (s, x) => {
          const f = s * steps, key = Math.floor(f), id = Math.floor(key / span), t = slot(id);
          if (t.id === id && t.row === lines) return sample(key - id * span + 1, f - key, x, t.xyz, t.relief, t.profile);
          if (key !== probe.key) {
            for (let j = 0; j < 2; j++) writeRow(j, (key + j) / steps, probe.xyz, probe.relief, probe.profile);
            probe.key = key;
          }
          return sample(0, f - key, x, probe.xyz, probe.relief, probe.profile);
        };
        update.ensure = ensure;
        update.wind = wind.update;
        ensure(0);
        update(0, 0);
        return update;
      }
    }
