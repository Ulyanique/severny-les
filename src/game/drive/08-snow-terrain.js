// @module: снежный рельеф: профиль, порошок, ветер (первую строку build.mjs срезает; исходник — legacy v93)
    let snowProfile;
    function snowProfileMap(T2, roadX2) {
      if (snowProfile) return snowProfile;
      const rows = endless ? 1 : Math.ceil((worldEnd + 256) / 1024);
      const samples = new Float32Array(4 * 1024 * rows);
      for (let i = 0; i < samples.length; i += 4) {
        const s = i / 4 - 128;
        samples[i] = roadX2(s);
        samples[i + 1] = roadLevel(s);
        samples[i + 2] = roadTilt(s);
        samples[i + 3] = roadSlope(s);
      }
      snowProfile = new T2.DataTexture(samples, 1024, rows, T2.RGBAFormat, T2.FloatType);
      snowProfile.needsUpdate = true;
      return snowProfile;
    }
    let snowCentre = null;
    function streamSnowProfile(s) {
      if (!snowProfile) return;
      const centre = Math.floor(s / 128) * 128;
      if (snowCentre === centre) return;
      const a = snowProfile.image.data;
      for (let p = centre - 512; p < centre + 512; p++) {
        if (snowCentre !== null && p >= snowCentre - 512 && p < snowCentre + 512) continue;
        const j = (p + 128 & 1023) * 4;
        a[j] = roadX(p);
        a[j + 1] = roadLevel(p);
        a[j + 2] = roadTilt(p);
        a[j + 3] = roadSlope(p);
      }
      snowCentre = centre;
      snowProfile.needsUpdate = true;
    }
    const snowTerrainGLSL = `__GLSL_SNOW_TERRAIN_GLSL__`;
    function powderFlow(T2, roadX2, halfWidth) {
      let state = 34815721;
      const rand = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
      const range = (a, b) => a + (b - a) * rand();
      const initial = [], transport = [], shape = [], mixing = [];
      const spans = [];
      for (let s = endless ? 0 : -104; s < (endless ? 1024 : worldEnd); s += range(3.95, 6.8)) {
        if (!spans.length || s - spans.at(-1).lo >= 48) spans.push({ lo: s, start: initial.length / 4 });
        spans.at(-1).hi = s;
        const supply = range(0.68, 1.43), side = rand() < 0.8 ? 1 : -1;
        const sourceX = side * (rand() < 0.61 ? range(-halfWidth - 0.1, -halfWidth + 0.7) : range(-halfWidth + 0.8, 0.25));
        const along = range(5.5, 9.8), cross = side * range(1.65, 4.32);
        const length = range(1.78, 2.52), phase = range(0, length), turn = range(-0.65, 0.65);
        const tracks = Math.floor(range(3, 6));
        for (let j = 0; j < tracks; j++) {
          const dx = 0.32 * (j - (tracks - 1) * 0.5), ds = range(-0.79, 0.79);
          const speed = along * range(0.8, 1.13), vx = cross * range(0.81, 1.21);
          const delay = range(-0.52, 0.52), spin = range(0, 6.28), peak = range(0.157, 0.456);
          for (let i = 0; i < 55; i++) {
            const birth = (i + rand()) / 55;
            const jet = 0.019 + 0.981 * (0.5 + 0.5 * cos(birth * PI * 4 + spin)) ** 3.8;
            initial.push(sourceX + dx + range(-0.05, 0.05), s + ds + range(-0.14, 0.14), length, phase + delay + birth * length);
            transport.push(vx * range(0.966, 1.035), speed * range(0.972, 1.028), turn + range(-0.08, 0.08), spin + range(-0.38, 0.38));
            const size = range(0.65, 1.26);
            shape.push(size * range(0.102, 0.202), size * range(0.56, 1.14), peak * range(0.54, 1.3), range(0.66, 1.6) * jet * supply);
            mixing.push(range(0, 6.28), range(0.7, 1.42), range(-0.12, 0.12), rand());
          }
        }
      }
      const centreline = { value: snowProfileMap(T2, roadX2) };
      const widening = { value: 0 }, wideCentre = { value: 0 }, halfSpan = { value: 0 };
      function setWidth(s) {
        const segment = rally.sector(s);
        const run = segment.straight || rally.sector(s + 84).straight;
        widening.value = run?.shift || 0;
        if (run) {
          wideCentre.value = run.centre;
          halfSpan.value = run.span;
        }
      }
      const windCentre = { value: 0 };
      const target = new T2.WebGLRenderTarget(480, 1280, {
        depthBuffer: false,
        stencilBuffer: false,
        type: T2.HalfFloatType,
        minFilter: T2.LinearFilter,
        magFilter: T2.LinearFilter
      });
      target.texture.name = "Suspended powder, densities at 4, 14, 27 and 43 cm";
      const stage = new T2.Scene(), eye = new T2.OrthographicCamera(-1, 1, 1, -1, 0, 2);
      const origin = { value: 0 }, time = { value: 0 };
      const mat = new T2.ShaderMaterial({
        uniforms: { windOrigin: origin, windTime: time, windCentre, centreline, widening, wideCentre, halfSpan },
        transparent: true,
        blending: T2.CustomBlending,
        blendEquation: T2.AddEquation,
        blendSrc: T2.OneFactor,
        blendDst: T2.OneFactor,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
   uniform float windTime,windOrigin,windCentre,widening,wideCentre,halfSpan;
   ${snowTerrainGLSL}__GLSL_08_SNOW_TERRAIN_VERT_1__${endless ? "src+=1024.*floor((windOrigin-src+512.)/1024.);" : ""}__GLSL_08_SNOW_TERRAIN_VERT_2__${(halfWidth + 0.42).toFixed(2)}__GLSL_08_SNOW_TERRAIN_VERT_3__${(halfWidth - 0.41).toFixed(2)},${(halfWidth + 0.27).toFixed(2)}__GLSL_08_SNOW_TERRAIN_VERT_4__`,
        fragmentShader: `__GLSL_08_SNOW_TERRAIN_FRAG__`
      });
      const plane = new T2.PlaneGeometry(2, 2);
      for (let i = 0; i < spans.length; i++) {
        const span = spans[i], finish = spans[i + 1]?.start ?? initial.length / 4;
        const g = new T2.InstancedBufferGeometry().copy(plane);
        for (const [name, values] of Object.entries({ initial, transport, shape, mixing }))
          g.setAttribute(name, new T2.InstancedBufferAttribute(new Float32Array(values.slice(span.start * 4, finish * 4)), 4));
        g.instanceCount = finish - span.start;
        const mesh = new T2.Mesh(g, mat);
        mesh.frustumCulled = false;
        stage.add(mesh);
        span.mesh = mesh;
      }
      plane.dispose();
      return {
        maps: { powderGrid: { value: target.texture }, windOrigin: origin, windCentre, centreline },
        update(renderer2, s, t) {
          if (endless) setWidth(s);
          origin.value = Math.floor(s * 16) * 0.0625 - 20;
          time.value = t;
          const pixel = 54.4 / 480;
          windCentre.value = Math.round(roadX2(origin.value + 40) / pixel) * pixel;
          for (const span of spans) {
            const offset = endless ? 1024 * Math.round((origin.value - span.lo) / 1024) : 0;
            span.mesh.visible = span.hi + offset > origin.value - 40 && span.lo + offset < origin.value + 86;
          }
          renderer2.setRenderTarget(target);
          renderer2.render(stage, eye);
        }
      };
    }
    const layerDensity = `__GLSL_LAYER_DENSITY__`;
    const driftingShadow = `
 ${layerDensity}
 ${snowTerrainGLSL}__GLSL_DRIFTING_SHADOW_1__`;
    const groundWind = `
 ${layerDensity}
 vec3 driftOverRoad(vec3 surface,vec3 end){
   vec3 ray=end-cameraPosition;
   float dist=length(ray);ray/=max(.001,dist);
   // Outside the fade the twelve density samples have no effect.
   if(driftSection.x>.62||dist>=56.||dist<=3.6||end.z+windOrigin>=-1.)return surface;
   float reach=min(22.,dist);
   float rise=driftSection.y+min(0.,driftSection.z);
   float span=min(dist-.7,reach*min(1.,(.65-driftSection.x)/max(.001,rise)));
   float mass=0.,moment=0.;
   const int samples=12;
   float stepSize=span/float(samples);
   for(int j=0;j<samples;j++){
     float u=(float(j)+.5)*stepSize;
     vec3 at=end-u*ray;
     float dm=suspension(at.xz,driftHeight(u/reach))*stepSize;
     moment+=dm*u;mass+=dm;
   }
   if(mass<.002)return surface;
   vec3 p=end-ray*(moment/mass);
   float fade=(1.-smoothstep(38.,56.,dist))*smoothstep(3.6,6.,dist)*(1.-smoothstep(-9.,-1.,end.z+windOrigin));
   // In-scatter comes exclusively from the same headlight and the same
   // shadowed lamp spectra as the road. Bound the total opacity of a gust.
   float opacity=.56*(1.-exp(-mass*1.35))*fade;
   vec3 direct=winterIncident(p,vec3(0.,1.,0.),1.,1.);
   return mix(surface,direct,opacity);
 }
`;
