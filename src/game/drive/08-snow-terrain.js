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
    const snowTerrainGLSL = `
 uniform highp sampler2D centreline;
 vec4 snowPath(float s){
   int i=int(floor(s))+128;
   int n=textureSize(centreline,0).y*1024;
   int ia=(i+n)%n,ib=(ia+1)%n;
   vec4 a=texelFetch(centreline,ivec2(ia%1024,ia/1024),0);
   vec4 b=texelFetch(centreline,ivec2(ib%1024,ib/1024),0);
   return mix(a,b,fract(s));
 }
 float snowBase(vec2 xz){
   vec4 row=snowPath(-xz.y);
   float off=xz.x-row.x;
   if(abs(off)>8.)off=sign(off)*(8.+4.*tanh((abs(off)-8.)*.25));
   return row.y+row.z*off;
 }
`;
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
   ${snowTerrainGLSL}
   attribute vec4 initial,transport,shape,mixing;
   varying vec2 offset;
   varying vec4 layers;
   void main(){
     float tau=mod(windTime+initial.w,initial.z);
     float phase=tau/initial.z;
     float eddy=transport.w;
     float life=smoothstep(.00,.155,phase)*(1.-smoothstep(.59,1.,phase));
     // Parcels pick up speed off the bank, spiral, then spread and settle.
     float age=tau-.18*(1.-exp(-tau*5.56));
     float wave=2.66*tau+eddy+.28*sin(1.5*windTime+initial.y*.17);
     float wind=age*(1.+.065*sin(.85*windTime+.22*initial.y));
     float x=initial.x+transport.x*wind+transport.z*age*age*.58
           +.33*(sin(wave)-sin(eddy))+.087*sin(mixing.x+6.*tau)*life;
     float src=initial.y;
     ${endless ? "src+=1024.*floor((windOrigin-src+512.)/1024.);" : ""}
     float s=src+transport.y*wind+.42*(cos(wave*.74)-cos(eddy*.74));
     float extra=0.;
     if(widening!=0.){
       float delta=s-wideCentre;
       float w=clamp((halfSpan-abs(delta)-(delta<0.?26.:8.))/48.,0.,1.);
       extra=widening*w*w*w*(10.+w*(6.*w-15.));
       x*=1.+extra/4.86;
     }
     if(s<windOrigin-1.8||s>windOrigin+81.8||abs(x)>${(halfWidth + 0.42).toFixed(2)}+extra||life<.0005){
       gl_Position=vec4(3.,3.,1.,1.);layers=vec4(0.);offset=vec2(0.);return;
     }
     float lift=shape.z*sin(3.14159265*phase)*(.77+.27*cos(wave*1.41));
     float h=.025+lift+.043*life*sin(5.7*tau+mixing.x);
     // A shallow vertical gust catches the faster particles. Older snow
     // loses speed to neighbouring air and its edges diffuse.
     vec4 row=snowPath(s);
     vec2 tangent=normalize(vec2(transport.x+1.1*cos(wave)+transport.z*age+
               transport.y*row.w+mixing.z,transport.y));
     vec2 normal=vec2(-tangent.y,tangent.x);
     float stretch=.72+.68*phase;
     vec2 pos=vec2(row.x+x,s)+tangent*position.x*shape.y*stretch+
                                      normal*position.y*shape.x*(.78+1.20*phase);
     offset=position.xy;
     float spread=(.062+.057*phase)*mixing.y;
     vec4 delta=(vec4(.04,.14,.27,.43)-h)/spread;
     float feed=life*shape.w*(1.-smoothstep(${(halfWidth - 0.41).toFixed(2)},${(halfWidth + 0.27).toFixed(2)},abs(x)-extra));
     layers=1.94*feed*exp(-delta*delta)/(1.+.82*phase);
     gl_Position=vec4((pos.x-windCentre)/27.2,(pos.y-windOrigin)*.025-1.,0.,1.);
   }`,
        fragmentShader: `
    varying vec4 layers;
    varying vec2 offset;
    void main(){
     float r=dot(offset,offset);
     float q=max(0.,1.-r);
     gl_FragColor=layers*(q*q*q);
    }`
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
    const layerDensity = `
 uniform sampler2D powderGrid;
 uniform float windOrigin,windCentre;
 varying vec3 driftSection;
 float driftHeight(float t){
   return driftSection.x+t*(driftSection.y+t*driftSection.z);
 }
 float suspension(vec2 xz,float height){
   vec4 layer=texture2D(powderGrid,vec2(.5+(xz.x-windCentre)/54.4,(-xz.y-windOrigin)/80.));
   vec4 h=(height-vec4(.04,.14,.27,.43))/vec4(.077,.086,.102,.115);
   return dot(layer,exp2(-1.29*h*h));
 }
`;
    const driftingShadow = `
 ${layerDensity}
 ${snowTerrainGLSL}
 varying float beamTransmission;
 uniform vec3 car,aim;
 float underWind(vec3 p,float across){
   vec3 path=car-p;float d=length(path);
   driftSection=vec3(1.,0.,0.);
   if(d>66.||abs(across)>22.)return 1.;
   // Fit the height above the banked road over the first 22 m towards
   // the eye. The fragment loop reuses this curve for all twelve samples.
   vec3 delta=cameraPosition-p;
   float fraction=min(1.,22./max(.001,length(delta)));
   vec3 v=delta*fraction;
   float a=p.y-snowBase(p.xz);
   float b=p.y+.5*v.y-snowBase(p.xz+.5*v.xz);
   float c=p.y+v.y-snowBase(p.xz+v.xz);
   float bend=2.*(a-2.*b+c);
   driftSection=vec3(a,c-a-bend,bend);
   if(abs(across)>6.75||d>52.||dot(-path,aim)<2.||a>.59)return 1.;
   // Headlamps sit below the driver's eye. Sample their ray at the
   // corresponding distances along the same local terrain profile.
   float dy=car.y-cameraPosition.y;
   float shade=suspension(mix(p.xz,car.xz,.095),driftHeight(.095/fraction)+.095*dy)
        +.87*suspension(mix(p.xz,car.xz,.26),driftHeight(.26/fraction)+.26*dy)
        +.53*suspension(mix(p.xz,car.xz,.41),driftHeight(.41/fraction)+.41*dy);
   return exp(-.47*shade*smoothstep(3.5,7.,d));
 }
`;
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
