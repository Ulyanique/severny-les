// @module: пост-обработка FX и зимние частицы снега (первую строку build.mjs срезает; исходник — legacy v93)
    const FX_SHADER = `
uniform sampler2D tex,inside,depth;
uniform vec2 sensorCrop;
uniform float noiseOrigin;
uniform vec4 readRows;
vec2 readUV(vec2 p){return vec2(p.x,p.y*readRows.x+readRows.y);}
vec4 sceneRead(sampler2D t,vec2 p){return texture2D(t,readUV(p));}

uniform float tick,view,peek,actionLens,directFinish,rallyFlash,eyelids;
uniform vec2 spray,sideWet;
uniform sampler2D slushMap;
uniform vec3 slushTint;
uniform float slushOn;
uniform vec4 glows[6];
uniform mat4 previous,localBeam;
uniform vec3 eyePos;
varying vec2 v;
${paneLightGLSL}
${optics}
${bonnetSampling}
float random2(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float valueNoise(vec2 p){
 vec2 id=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(random2(id),random2(id+vec2(1.,0.)),f.x),mix(random2(id+vec2(0.,1.)),random2(id+vec2(1.)),f.x),f.y);
}
${wetGlass}
${bladeBlurGLSL}
${driverShutter}
vec3 glassGrain(vec2 p,float frequency,float density){
 vec2 q=frequency*p;
 vec2 id=floor(q);float h=random2(id);
 vec2 a=(fract(q)-.5)+vec2(random2(id+6.),random2(id+2.))*.61-.305;
 a.y*=.82+random2(id+4.)*.52;
 float r=length(a)/(.078+.172*h);
 float aa=max(.12,fwidth(r)*.38);
 float m=(1.-smoothstep(1.-aa,1.+aa,r))*smoothstep(1.-density,1.02,h);
 return vec3(a*4.,1.)*m;
}
void main(){
 vec2 uv=v,screen=v-.5;
 vec2 optical=screen*sensorCrop;
 float rd=dot(optical,optical);
 // Inverse equidistant projection of the two synchronized perspective
 // cameras. Use physical image radius, not square-normalized uv distance.
 vec2 sensor=optical*vec2(1.7777778,1.);
 float r2=dot(sensor,sensor)/1.04012346;
 const float maxAngle=1.06;
 float theta=max(.0001,maxAngle*sqrt(r2));
 float factor=.998*(maxAngle/tan(maxAngle))*tan(theta)/theta;
 uv=.5+screen*mix(1.+.04*(rd-.5),factor,actionLens);
 vec4 interior=driverPixel(uv)*(1.-peek);
 vec3 outside=vec3(0.);
 float vel=0.;
 if(interior.a<.999){
   vec3 dir=normalize((localBeam*vec4(uv*2.-1.,1.,1.)).xyz);

   // Intersect the actual sloping contact plane of the wipers. Projecting
   // through the cockpit camera also pins water to the glass while looking around.
   const float C=${cos(paneTilt)},S=${sin(paneTilt)};
   float reach=(${paneZ}+S*(eyePos.y-.943)-C*(eyePos.z+1.077))/min(-.05,C*dir.z-S*dir.y);
   vec3 wp=eyePos+dir*reach;
   vec2 glass=vec2(wp.x,C*(wp.y-.943)+S*(wp.z+1.077));
   bool windshield=wp.x>-.474&&wp.x<1.135;
   if(windshield)interior=exposeWipers(interior,uv,glass);
   if(!windshield){
    float side=(dir.x<0.?-.49:1.13);
    vec3 pane=eyePos+dir*(side-eyePos.x)/dir.x;
    glass=vec2(-pane.z,pane.y-.935);
   }
   vec4 state=vec4(0.),marks=vec4(0.);
   vec2 slope=vec2(0.);
   float grad=valueNoise(glass*30.);
   float grit=0.;
   vec3 drops=vec3(0.);
   if(windshield){
     vec2 local=(glass+vec2(.5,.041))/vec2(1.656,.621);
     vec2 eps=vec2(1./2304.,1./864.);
     state=texture2D(film,local);
     float hx=texture2D(film,local-vec2(eps.x,0.)).r-texture2D(film,local+vec2(eps.x,0.)).r;
     float hy=texture2D(film,local-vec2(0.,eps.y)).r-texture2D(film,local+vec2(0.,eps.y)).r;
     slope=vec2(hx,hy);
     marks=wipeMarks(glass);
     float frost=max(smoothstep(.382,.503,glass.y+.027*(grad-.5)),max(
       1.-smoothstep(-.46,-.337,glass.x),smoothstep(.866,1.099,glass.x)));
     frost*=1.-marks.w*.76;
     grit=frost*(.093+.706*valueNoise(glass*263.)*grad);
     drops=glassGrain(glass,155.,.022+.37*frost);
   }else{
     float wet=dir.x<0.?sideWet.x:sideWet.y;
     drops=glassGrain(glass,46.,.019+.106*wet)+glassGrain(glass,137.,.056+.212*wet);
   }
   vec4 slush=vec4(0.);
   vec2 flow=vec2(0.);
   if(slushOn>.5&&peek<.5){
     vec2 grid=windshield?(glass+vec2(.5,.041))*(2304./1.656):
               (glass+vec2(.12,.06))*960.;
     vec2 span=windshield?vec2(2304.,864.):vec2(1152.,512.);
     if(all(greaterThan(grid,vec2(1.5)))&&all(lessThan(grid,span-1.5))){
       vec2 delta=1./vec2(2304.,1376.);
       vec2 atlasUV=(grid+(windshield?vec2(.0):vec2(dir.x<0.?0.:1152.,864.)))*delta;
       slush=texture2D(slushMap,atlasUV);
       if(dot(slush,vec4(1.))>.001){
         flow=vec2(texture2D(slushMap,atlasUV-vec2(delta.x,0.)).r-texture2D(slushMap,atlasUV+vec2(delta.x,0.)).r,
                   texture2D(slushMap,atlasUV-vec2(0.,delta.y)).r-texture2D(slushMap,atlasUV+vec2(0.,delta.y)).r);
         if(!windshield&&dir.x>0.)flow.x=-flow.x;
       }
     }
   }
   vec2 ripple=vec2(grad-.4,grad-.65);
   vec2 bent=slope*vec2(.018,.029)*(1.-state.b*.72)
        +flow*vec2(.023,.037)*(1.-slush.b*.73);
   vec2 refracted=uv+(1.-peek)*(.0055*drops.xy+.0013*grit*ripple+
                     bent+(.0012*marks.x+.0036*marks.y+.0042*marks.z)*ripple);

   float z=texture2D(depth,readUV(uv)).r;
   vec4 src=previous*vec4(uv*2.-1.,z*2.-1.,1.);
   vec2 dv=(src.xy/src.w*.5+.5-uv);
   vel=length(dv);dv*=min(1.,.049/max(.0001,vel));
   float jitter=random2((gl_FragCoord.xy+vec2(0.,directFinish*noiseOrigin))+tick*213.)-.5;
   vec3 smear=vec3(0.);
   for(int i=0;i<13;i++){
     float u=(float(i)-6.+jitter)/12.;
     smear+=sceneRead(tex,clamp(refracted+u*dv,vec2(.0002),vec2(.9998))).rgb;
   }
   smear/=13.;
   outside=overBody(smear,refracted);

   float streak=clamp(drops.z*.71-drops.y*.68,.0,1.3);
   float rim=clamp(length(slope)*1.81,0.,1.);
   float wetSpark=max(0.,-.89*slope.y+.28*slope.x);
   float filmGlint=wetSpark*.42+state.b*.076+.032*state.a+.052*marks.y+.043*marks.x;
${phoneLayout ? `   vec3 through=outside+cameraScatter(uv,drops.xy+slope*.58,streak+filmGlint,grit);
   float luma=dot(through,vec3(.24,.65,.11));
   outside=through+(1.-peek)*((vec3(luma*.97)-through)*grit+vec3(luma)*(1.36*grit+streak*1.72)-through*.28*max(0.,drops.y));
` : `   vec3 through=outside+cameraScatter(uv,drops.xy+slope*.58,streak+filmGlint,grit,windshield);
   // Direct flares belong to the lens. Avoid imprinting their disappearance
   // onto all the droplets at the cabin header. Retain the road's hue.
   vec3 scattered=windshield?outside:through;
   float luma=dot(scattered,vec3(.24,.65,.11));
   vec3 glassColor=windshield?mix(vec3(luma),scattered,.7):vec3(luma);
   outside=through+(1.-peek)*((vec3(luma*.97)-scattered)*grit+glassColor*(1.36*grit+streak*1.72)-scattered*.28*max(0.,drops.y));
`}   if(windshield&&peek<.5){
     // The tiny image inside a bead samples the actual scene. No constant
     // white sprites or light source attached to the camera.
     vec3 nearRoad=sceneRead(tex,clamp(vec2(uv.x+.037*slope.x,.45+.074*slope.y),vec2(.002),vec2(.998))).rgb;
     vec3 behind=overBody(sceneRead(tex,uv).rgb,uv);
     vec2 softUV=clamp(uv+.007*ripple,vec2(.002),vec2(.998));
     vec3 softened=overBody(sceneRead(tex,softUV).rgb,softUV);
     float smearFilm=clamp(.142*marks.x+.156*marks.y+.126*marks.z,0.,.32);
     outside=mix(outside,softened,smearFilm);
     outside*=1.-.071*state.a-.31*rim-.155*max(.0,slope.y)-.07*state.g;
     outside+=min(nearRoad,vec3(1.6))*(.245*wetSpark+.037*state.a+.036*marks.y+.016*marks.x);
     outside+=behind*(.063*marks.x+.14*marks.y+.125*marks.z);
     vec3 frostColor=min(vec3(1.65),mix(softened,nearRoad,.44)*vec3(.95,.986,1.02));
     outside=mix(outside,frostColor,state.b*.52);
     ${phoneLayout ? "" : "outside+=wetLight(wp,dir,slope,drops,state,marks.y+marks.x,grit);"}
   }
   if(dot(slush,vec4(1.))>.001){
     float lensEdge=clamp(1.6*length(flow),0.,1.);
     float spark=max(0.,-.94*flow.y+.22*flow.x);
     vec3 bounce=sceneRead(tex,clamp(vec2(uv.x+.026*flow.x,.427+.042*flow.y),vec2(.002),vec2(.998))).rgb;
     bounce=min(vec3(.48),bounce);
     float water=slush.g+.33*slush.a;
     outside*=1.-.093*water-.31*lensEdge-.125*max(0.,flow.y);
     // The lower meniscus picks up a narrow reflection of the illuminated
     // snow beneath the car. A dark treeline should not swallow the trail.
     vec2 groundUV=vec2(.5+.18*(uv.x-.5)+.047*flow.x,.423+.028*flow.y);
     vec3 under=min(vec3(.48),sceneRead(tex,groundUV).rgb);
     vec3 glint=mix(bounce,under,windshield?.23:.77)+.71*slushTint;
     float trace=slush.a*(.46+.33*valueNoise(glass*231.)+.48*lensEdge);
     outside+=glint*(.48*spark+.118*trace+.029*water+.052*slush.g*lensEdge)
               *(1.-.86*slush.b);
     // From the cabin the wet core is backlit. Let the moving scene show
     // through its irregular depth, with weak reflected light on wet grains.
     float transmission=mix(1.,exp(-1.34*slush.b),.5);
     vec3 incident=.76*slushTint+.24*bounce;
     vec3 scatter=incident/(1.+8.*dot(incident,vec3(.24,.65,.11)));
     vec3 crystal=scatter*(.105+.078*(1.-slush.b)+.26*spark);
     outside=mix(crystal,outside,transmission);
   }
   if(windshield&&peek<.5){
     ${interlayer}
   }

 }
 vec3 rgb=outside*(1.-interior.a)+interior.rgb;
 // Photographic rolloff on direct lights, preserving detail below middle grey.
 rgb=max(vec3(.0),rgb);
 rgb=mix(rgb*.76,rgb,interior.a);
 rgb=(rgb*(1.73*rgb+.21))/(rgb*(1.87*rgb+.925)+.147);
 rgb*=(1.-.49*rd)*(1.-actionLens*.39*r2*r2);
 if(rallyFlash>0.){
   float glow=rallyFlash*(.11+.89*smoothstep(.018,.40,dot(screen,screen)));
   rgb*=vec3(1.,1.-.24*glow,1.-.27*glow);
   rgb+=vec3(.055,.0012,.0007)*glow;
 }
 // Soft asymmetric eyelids. The upper lid travels farther and both
 // sides taper towards the temples. No extra textures or full-screen pass.
 if(eyelids>0.){
   float edge=4.*screen.x*screen.x;
   float gap=1.-eyelids;
   float seam=.435-.058*edge+.016*screen.x;
   float upper=seam+gap*(.77-.315*edge*eyelids);
   float lower=seam-gap*(.63-.23*edge*eyelids);
   float softness=.115+.055*gap;
   float light=(1.-smoothstep(upper-softness,upper+softness,v.y))*
               smoothstep(lower-softness,lower+softness,v.y)*smoothstep(.0,.24,gap);
   rgb*=light*light*(1.-.33*eyelids);
 }
 gl_FragColor=vec4(rgb,1.);
 if(directFinish>.5){
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(random2((gl_FragCoord.xy+vec2(0.,directFinish*noiseOrigin))+floor(tick*24.)*71.)-.5)*.028;
 }
}
`;
    function winterParticles() {
      const noise = new Uint8Array(256 * 256);
      for (let i = 0; i < noise.length; i++) noise[i] = rnd() * 256;
      const tile = new T.DataTexture(noise, 256, 256, T.RedFormat);
      tile.wrapS = tile.wrapT = T.RepeatWrapping;
      tile.magFilter = tile.minFilter = T.LinearFilter;
      tile.needsUpdate = true;
      const uni = {
        ...lightUniforms,
        time: { value: 0 },
        velocity: { value: 0 },
        carVelocity: { value: V() },
        noiseTile: { value: tile },
        centreline: { value: snowProfileMap(T, roadX) }
      };
      const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
      const N = 5390, slots = 2150;
      g.instanceCount = N;
      const j = new Float32Array(N * 4), births = new Float32Array(N * 4), launches = new Float32Array(N * 4);
      for (let i = 0; i < 4810; i++) {
        j[i * 4] = rnd();
        j[i * 4 + 1] = rnd();
        j[i * 4 + 2] = rnd();
        j[i * 4 + 3] = i < slots ? i % 6 ? 1 : 0 : 2;
      }
      let sequence = 879153;
      const nextFlake = () => (sequence = Math.imul(sequence, 1664525) + 1013904223 >>> 0) / 4294967296;
      for (let i = 4810; i < N; i++) {
        j[i * 4] = nextFlake();
        j[i * 4 + 1] = nextFlake();
        j[i * 4 + 2] = nextFlake();
        j[i * 4 + 3] = 3;
      }
      g.setAttribute("seed", new T.InstancedBufferAttribute(j, 4));
      const origins = new T.InstancedBufferAttribute(births, 4).setUsage(T.DynamicDrawUsage);
      const vectors = new T.InstancedBufferAttribute(launches, 4).setUsage(T.DynamicDrawUsage);
      g.setAttribute("originTime", origins);
      g.setAttribute("launch", vectors);
      const p = piece(world, g, new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: T.FrontSide, vertexShader: `
 attribute vec4 seed,originTime,launch;
 ${snowTerrainGLSL}
 uniform float time,velocity;
 uniform vec3 aim,car,carVelocity,beamUp;
 ${LOW_BEAM}
 ${STREET_LAMP_GLSL}
 ${INSCRIPTION_LIGHT}
 uniform vec4 lamps[6];
 varying vec2 coord;
 varying vec3 illumination;
 varying float alpha,kind,shift;
 // Approximate streamlines around a moving nose. The undisturbed
 // world positions stay independent of the camera and its orientation.
 vec3 bowFlow(vec3 rel,vec2 flow,vec2 right,float pressure){
   float along=dot(rel.xz,flow);
   float across=dot(rel.xz,right);
   float zone=smoothstep(-2.8,-.25,along)*(1.-smoothstep(.42,4.7,along));
   float influence=zone*pressure*exp(-.50*across*across-.69*(rel.y-.12)*(rel.y-.12));
   float up=.56+.12*abs(across);
   vec2 spread=right*(across*.79)+flow*.105;
   return vec3(spread.x,up,spread.y)*influence;
 }
 void main(){
  kind=seed.w;coord=uv-.5;shift=seed.y;vec3 q;float radius=0.;
  float x=seed.x,y=seed.y,z=seed.z;
  vec3 travel=vec3(0.);
  if(kind<1.5){
    float age=time-originTime.w;
    float life=kind<.5?.39+.17*z:.45+.24*y;
    if(launch.w<=0.||age<0.||age>=life){gl_Position=vec4(3.,3.,1.,1.);return;}
    // Light powder sheds its forward momentum sooner than the icy chips.
    float drag=kind<.5?4.7+y:1.75+1.85*(1.-z);
    float retained=exp(-drag*age);
    float flight=(1.-retained)/drag;
    q=originTime.xyz+launch.xyz*flight;
    q.y-=9.81*(age-flight)/drag;
    float clearance=q.y-snowBase(q.xz);
    if(clearance<=.01){gl_Position=vec4(3.,3.,1.,1.);return;}
    travel=launch.xyz*retained-carVelocity;
    travel.y-=9.81*flight;
    float f=age/life;
    float fade=smoothstep(.005,.056,age)*(1.-smoothstep(.37,1.,f))*smoothstep(.01,.18,clearance);
    if(kind<.5){
      radius=.135+.19*x+min(.58,age*(1.55+1.08*z));
      alpha=fade*(.135+.105*y)*launch.w;
    }else{
      radius=.010+.013*x+.036*pow(z,4.);
      alpha=fade*(.72+.24*y)*launch.w;
    }
  }else{
    // Pick a periodic image of a fixed flake. The camera only chooses
    // which cell to draw. It never advances the flake inside that cell.
    float fall=.62+.72*fract(71.11*z);
    float phase=11.*y+time*(.79+.44*z);
    bool nearFlake=kind>2.5;
    vec3 cell=nearFlake?vec3(21.,7.,23.):vec3(48.,13.,65.);
    q=vec3(x*cell.x+time*.384+.40*sin(phase),y*cell.y-time*fall,cell.z*z);
    q.x+=cell.x*floor((car.x-q.x+.5*cell.x)/cell.x);
    q.z+=cell.z*floor((car.z-q.z+(nearFlake?7.:16.))/cell.z);
    // Choose the vertical repeat above this flake's own patch of road.
    // Gravity stays vertical even as the vehicle crests a steep climb.
    float ground=snowBase(q.xz);
    q.y=ground+mod(q.y-ground,cell.y);
    vec3 drift=vec3(.384+.40*(.79+.44*z)*cos(phase),-fall,0.)-carVelocity;
    vec2 flow=-drift.xz/max(.01,length(drift.xz));
    vec2 right=vec2(-flow.y,flow.x);
    float pressure=smoothstep(1.7,22.,velocity)*(.70+.30*z);
    vec3 rel=q-car;
    vec3 warp=bowFlow(rel,flow,right,pressure);
    vec3 later=bowFlow(rel+drift*.008,flow,right,pressure);
    travel=drift+(later-warp)*125.;
    q+=warp;
    float forward=dot(q.xz-car.xz,aim.xz);
    float side=abs(dot(q.xz-car.xz,vec2(-aim.z,aim.x)));
    float clear=max(smoothstep(.35,1.08,forward),smoothstep(.93,1.4,side));
    clear=max(clear,1.-smoothstep(-3.9,-2.8,forward));
    radius=.009+.018*fract(z*879.);
    alpha=.46*smoothstep(.0,.6,q.y-ground)*(1.-smoothstep(27.,48.,length(q-car)))*clear;
    alpha*=1.-smoothstep(10.,16.,q.z-car.z);
    if(nearFlake) {
      radius*=.81;
      alpha*=.76*(1.-smoothstep(6.7,10.,abs(q.x-car.x)))*
         (1.-smoothstep(9.,15.7,car.z-q.z))*(1.-smoothstep(4.,6.8,q.z-car.z))*
         (1.-smoothstep(5.5,6.99,q.y-ground));
    }
  }
  vec3 ray=q-car;float head=max(0.,dot(normalize(ray),aim));
  illumination=vec3(.95,.83,.68)*(.19*pow(head,6.)+.81*lampPair(ray))*min(1.2,218./max(.1,dot(ray,ray)));
  for(int i=0;i<6;i++){
    if(lamps[i].w<0.)continue;
    vec3 l=lamps[i].xyz-q;
    vec3 tint=lamps[i].w>1.5?${lastLantern ? "streetHue(lamps[i].w)" : "roseLamp"}*1.36:mix(vec3(.86,.917,1.),vec3(1.56,.72,.24),lamps[i].w);
    illumination+=tint*90./(dot(l,l)+1.);
  }
  ${lastLantern ? "if(wordCenter.w>0.)illumination+=lightFromWords(q,vec3(0.),1.);" : ""}
  illumination*=mix(.72,1.05,z);
  vec4 v=viewMatrix*vec4(q,1.);
  if(kind<1.5){
    alpha*=smoothstep(.64,1.29,-v.z);
    vec3 drift=mat3(viewMatrix)*travel;
    vec2 path=(drift.xy+v.xy*drift.z/max(.65,-v.z));
    float rate=length(path);
    vec2 dir=rate>.001?path/rate:vec2(1.,0.);
    float streak=kind<.5?.27*radius:min(.107,rate*.0065);
    v.xy+=dir*position.x*(radius+streak)+vec2(-dir.y,dir.x)*position.y*radius;
    if(kind>.5)alpha*=clamp(radius/(radius+streak)*2.1,.29,1.);
  }else if(v.z<-.5){
   // Project the relative velocity at this flake's own depth. Its
   // centre advances with the snowfall; the tail follows behind it.
   vec3 drift=mat3(viewMatrix)*travel;
   vec2 velocityXY=drift.xy+v.xy*drift.z/max(.55,-v.z);
   float rate=length(velocityXY);
   vec2 dir=rate>.001?velocityXY/rate:vec2(1.,0.);
   float len=min(min(.218,.063*(-v.z)),rate*.0117);
   v.xy+=dir*(position.x*(radius+len)-len*.17)+vec2(-dir.y,dir.x)*position.y*radius;
   alpha*=clamp(radius/(radius+len)*2.1,.16,1.)*smoothstep(.55,1.42,-v.z);
  }else v.xy+=position.xy*radius;
  gl_Position=projectionMatrix*v;
  if(alpha<.001)gl_Position=vec4(3.,3.,1.,1.);
 }`, fragmentShader: `
 uniform sampler2D noiseTile;
 uniform float time;
 varying vec2 coord;
 varying vec3 illumination;
 varying float alpha,kind,shift;
 void main(){
  float r=dot(coord,coord)*4.; if(r>1.) discard;
  float opacity=alpha;
  if(kind<.5){
   vec2 q=coord*.035+vec2(shift+time*.008,shift*.41+time*.01);
   float gr=texture2D(noiseTile,q).r*.52+texture2D(noiseTile,q*2.5).r*.29+texture2D(noiseTile,q*8.).r*.19;
   opacity*=smoothstep(.18,.83,gr)*pow(1.-r,1.65);
  }else if(kind<1.5){
   float edge=.13*sin(17.*coord.x+shift*31.)*cos(11.*coord.y+shift*18.);
   opacity*=1.-smoothstep(.21,1.,r+edge);
  }else opacity*=(1.-smoothstep(.11,1.,r))*(1.+.62*coord.x);
  gl_FragColor=vec4(illumination,opacity);
 }` }));
      p.frustumCulled = false;
      p.renderOrder = 12;
      let cursor = 0, dirty = false;
      const carry = [0, 0];
      function verticalSpeed(x, s, vx, vz) {
        const dt = 5e-3;
        return (roadAt(s - vz * dt, x + vx * dt) - roadAt(s + vz * dt, x - vx * dt)) / (2 * dt);
      }
      function step(st) {
        if (st.sprayL <= 3e-3 && st.sprayR <= 3e-3) return;
        const c = cos(st.body), s = sin(st.body);
        for (let k = 0; k < 2; k++) {
          const amount = k ? st.sprayR : st.sprayL, side = k ? 1 : -1;
          if (amount <= 3e-3) continue;
          carry[k] += 11.7 * sqrt(amount);
          while (carry[k] >= 1) {
            carry[k]--;
            const a = 4 * cursor;
            cursor = (cursor + 1) % slots;
            const x = j[a], y = j[a + 1], z = j[a + 2], dust = j[a + 3] === 0;
            const offset = side * (0.865 + 0.132 * y), forward = 1.48 + 0.65 * x;
            const across = st.v + forward * st.yawRate + side * (1.8 + 4.3 * y + 1.35 * amount);
            const along = st.u - offset * st.yawRate + 2.7 + 6.6 * x;
            births[a] = st.x + c * offset + s * forward;
            births[a + 2] = -st.s + s * offset - c * forward;
            births[a + 1] = roadAt(-births[a + 2], births[a]) + 0.16 + 0.22 * z;
            births[a + 3] = st.t;
            launches[a] = c * across + s * along;
            launches[a + 2] = s * across - c * along;
            launches[a + 1] = (dust ? 5.15 : 4.05) + 4.22 * z + 1.85 * amount + verticalSpeed(births[a], -births[a + 2], launches[a], launches[a + 2]);
            launches[a + 3] = sqrt(amount);
            dirty = true;
          }
        }
      }
      function update(st) {
        uni.time.value = st.t;
        uni.velocity.value = st.speed;
        const c = cos(st.body), s = sin(st.body);
        const vx = c * st.v + s * st.u, vz = s * st.v - c * st.u;
        uni.carVelocity.value.set(vx, verticalSpeed(st.x, st.s, vx, vz), vz);
        if (dirty) uploadSpray();
      }
      function uploadSpray() {
        for (const a of [origins, vectors]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, slots * 4);
          a.needsUpdate = true;
        }
        dirty = false;
      }
      update.checkpoint = () => {
        const saved = structuredClone({ cursor, carry, births, launches, time: uni.time.value, velocity: uni.velocity.value });
        const velocity = uni.carVelocity.value.clone();
        return () => {
          cursor = saved.cursor;
          Object.assign(carry, saved.carry);
          births.set(saved.births);
          launches.set(saved.launches);
          uni.time.value = saved.time;
          uni.velocity.value = saved.velocity;
          uni.carVelocity.value.copy(velocity);
          uploadSpray();
        };
      };
      update.step = step;
      update.reset = () => {
        carry[0] = carry[1] = cursor = 0;
        launches.fill(0);
        dirty = true;
      };
      return update;
    }
    const updSnow = winterParticles();
