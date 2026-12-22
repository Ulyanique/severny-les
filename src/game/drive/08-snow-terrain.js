// @module: снежный рельеф: профиль, порошок, ветер (первую строку build.mjs срезает; исходник — legacy v93)
    let snowProfile;
    function snowProfileMap(T2, roadX2) {
      if (snowProfile) return snowProfile;
      const rows = snow_terrain_module.snowProfileRows(endless, worldEnd);
      const samples = new Float32Array(4 * 1024 * rows);
      snow_terrain_module.fillSnowSamples(samples, { roadX: roadX2, roadLevel, roadTilt, roadSlope });
      snowProfile = new T2.DataTexture(samples, 1024, rows, T2.RGBAFormat, T2.FloatType);
      snowProfile.needsUpdate = true;
      return snowProfile;
    }
    let snowStreamer = null;
    function streamSnowProfile(s) {
      if (!snowProfile) return;
      snowStreamer ??= snow_terrain_module.createSnowStreamer({ roadX, roadLevel, roadTilt, roadSlope });
      if (snowStreamer.stream(snowProfile.image.data, s)) snowProfile.needsUpdate = true;
    }
    const snowTerrainGLSL = `__GLSL_SNOW_TERRAIN_GLSL__`;
    function powderFlow(T2, roadX2, halfWidth) {
      const { spans, initial, transport, shape, mixing } = snow_terrain_module.generatePowderSpans({ endless, worldEnd, halfWidth, cos: Math.cos, PI: Math.PI });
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
