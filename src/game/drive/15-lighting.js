// @module: освещение: beam map, LOW_BEAM, WORLD_LIGHT, uniforms (первую строку build.mjs срезает; исходник — legacy v93)
    const T = three_module_exports;
    const forwardLampExtra = phoneLayout ? 0 : 25;
    const forwardLampRange = 109 + forwardLampExtra;
    const lampOpticalDistance = (d) => d - forwardLampExtra * T.MathUtils.smoothstep(d, 48, 108);
    const lampPathGLSL = forwardLampExtra ? "float lampDistance(float d){return fogLimit>100.?d-25.*smoothstep(48.,108.,d):d;}" : "float lampDistance(float d){return d;}";
    const { sin, cos, abs, sqrt, exp, PI, min, max, pow } = Math;
    const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sat = (x) => max(0, min(1, x)), mix = (a, b, f) => a + (b - a) * f;
    const bell = (x, c, w2) => exp(-((x - c) ** 2) / (w2 * w2));
    function curve(data, t) {
      if (t <= data[0][0]) return data[0][1];
      for (let i = 1; i < data.length; i++) if (t <= data[i][0]) {
        const [a, x] = data[i - 1], [b, y] = data[i], [c, z] = data[i - 2] || [a, x], [d, w2] = data[i + 1] || [b, y];
        const h2 = (t - a) / (b - a);
        return mix(x, y, h2 * h2 * (3 - 2 * h2)) + (b - a) * h2 * (1 - h2) * ((1 - h2) * (y - z) / (b - c) - h2 * (w2 - x) / (d - a));
      }
      return data.at(-1)[1];
    }
    function reflectorMap() {
      const w2 = 512, h2 = 192, data = new Uint16Array(w2 * h2), sqr = (x) => x * x;
      const gauss = (x, w3) => Math.exp(-sqr(x / w3));
      const fade = (a, b, x) => {
        const u2 = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return u2 * u2 * (3 - 2 * u2);
      };
      for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) {
        const x = ((i + 0.5) / w2 - 0.5) * 2.6, y = (j + 0.5) / h2 - 0.64;
        const right = fade(-0.02, 0.16, x);
        const upper = -0.012 + 0.033 * right - 0.031 * x * x + 22e-4 * sin(46 * x + 0.3);
        const cut = 1 - fade(upper - 0.019, upper + 0.014, y);
        const hot = gauss(x - 0.016, 0.137) * gauss(y + 0.038 - 0.015 * right, 0.072);
        const fan = gauss(x, 0.332) * gauss(y + 0.073, 0.168);
        const spill = gauss(x, 0.581) * gauss(y + 0.135, 0.3);
        const arc = Math.hypot((x + 0.036 * y) / 0.386, (y + 0.023) / 0.235) + 0.038 * sin(x * 24 + y * 12);
        const rim = (0.137 * gauss(arc - 0.89, 0.084) + 0.054 * gauss(arc - 1.11, 0.047)) * (0.79 + 0.21 * sin(x * 48 - y * 55));
        const u2 = x + 0.19 * y + 0.14 * x * y;
        const ribs = (0.094 * gauss(u2 - 0.258, 0.024) + 0.065 * gauss(u2 + 0.308, 0.027) - 0.061 * gauss(u2 + 0.24, 0.019) + 0.062 * gauss(u2 - 0.442, 0.027)) * gauss(y + 0.058, 0.154);
        const shoulder = 0.103 * gauss(y + 0.11 + 0.19 * x * x, 0.041) * gauss(x, 0.58);
        const pattern = 0.44 * hot + 0.61 * fan + 0.21 * spill + rim + ribs + shoulder;
        const faint = 0.039 * gauss(x, 0.62) * gauss(y, 0.174);
        const value = (pattern * cut + faint) * (1 - fade(1, 1.28, abs(x))) * fade(-0.64, -0.42, y) * (1 - fade(0.21, 0.35, y));
        data[j * w2 + i] = T.DataUtils.toHalfFloat(Math.max(0, value));
      }
      const map = new T.DataTexture(data, w2, h2, T.RedFormat, T.HalfFloatType);
      map.generateMipmaps = false;
      map.magFilter = map.minFilter = T.LinearFilter;
      map.name = "Low beam \u2022 angular distribution";
      map.needsUpdate = true;
      return map;
    }
    const LOW_BEAM = `
 uniform highp sampler2D beamMap;
 float lampPair(vec3 d){
   float f=dot(aim,d);
   if(f<=.35)return 0.;
   float inv=1./max(1.7,f-.96);
   float x=dot(cross(aim,beamUp),d);
   float y=(dot(beamUp,d)+.19)*inv+.64;
   vec2 left=vec2(.5+((x+.67)*inv+.035)/2.6,y);
   vec2 right=vec2(.5+((x-.67)*inv-.057)/2.6,y-.002);
   float power=.49*textureLod(beamMap,left,0.).r+.51*textureLod(beamMap,right,0.).r;
   return power*smoothstep(.35,2.4,f);
 }
`;
    const roseLampColor = new T.Color(1, 0.56, 0.63);
    const lanternFirst = new T.Color(2.2, 0.445, 0.255), lanternLast = new T.Color(8.5, 8e-3, 4e-3);
    const lanternColors = Array.from({ length: 10 }, (_, i) => lanternFirst.clone().lerp(lanternLast, i / 9));
    const STREET_LAMP_GLSL = `
 const vec3 roseLamp=vec3(1.,${roseLampColor.g},${roseLampColor.b});
${lastLantern ? ` vec3 streetHue(float kind){
   if(kind<2.5)return roseLamp;
   return mix(vec3(${lanternFirst.toArray().join(",")}),vec3(${lanternLast.toArray().join(",")}),(kind-3.)/9.);
 }
` : ""} vec3 lampSurfaceColor(float kind){
   return kind>1.5?${lastLantern ? "streetHue(kind)" : "roseLamp"}*1.29:mix(vec3(.84,.888,.966),vec3(1.47,.69,.198),kind);
 }
`;
    const INSCRIPTION_LIGHT = lastLantern ? `
uniform vec4 wordCenter,wordAxis;
const vec3 wordHue=vec3(1.,.012,.024);
vec3 lightFromWords(vec3 p,vec3 n,float air){
  vec3 v=wordCenter.xyz-p;
  float x=dot(v,wordAxis.xyz);
  v-=wordAxis.xyz*clamp(x,-wordAxis.w,wordAxis.w);
  float d2=dot(v,v)+.16*x*x;
  float face=max(0.,dot(n,v)*inversesqrt(dot(v,v)+.09));
  float k=(1.-smoothstep(54.,236.,d2))*mix(.09+.91*face,.88,air);
  return wordHue*(wordCenter.w*k*16./(d2+6.5));
}
` : "";
    const WORLD_LIGHT = `
${INSCRIPTION_LIGHT}
${WORLD_SHADOWS}
${STREET_LAMP_GLSL}
uniform vec3 car,aim,beamUp;
${LOW_BEAM}
uniform vec4 lamps[6];
uniform float skyGlow,clearing;
vec3 winterLightingParts(vec3 p,vec3 n,float beamThrough,float air,out float directBeam) {
 vec3 d=p-car;

 float d2=max(dot(d,d),0.01);
 vec3 front=-d*inversesqrt(d2);
 float nd=clamp(dot(n,front),0.,1.);
 float head=lampPair(d);
 head*=beamThrough*min(1.3,350./d2)*mix(min(1.33,nd*11.),.876,air);
 if(head>.001) head*=headShadow(p,n);
 directBeam=head;
 vec3 light=head*vec3(1.,.84,.706);
 for(int i=0;i<6;i++) {
   vec4 L=lamps[i];
   if(L.w<0.)continue;
   vec3 v=L.xyz-p;
   float rad=dot(v,v)+.1;
   if(rad>=1250.)continue;
   float inv=inversesqrt(rad);
   float vis=mix(clamp(dot(v*inv,n),.0,1.),.92,air);
   float cone=smoothstep(-.05,.8,v.y*inv);
   float k=(.35+.65*cone)*vis*60./(rad+5.)*(1.-smoothstep(230.,1250.,rad));
   if(k>.001) k*=lampShadow(i,p,n);
   light+=k*lampSurfaceColor(L.w);
 }
 ${lastLantern ? "if(wordCenter.w>0.)light+=lightFromWords(p,n,air);" : ""}
 return light;
}
vec3 winterIncident(vec3 p,vec3 n,float beamThrough,float air) {
 float beam;
 return winterLightingParts(p,n,beamThrough,air,beam);
}
vec3 winterLight(vec3 p,vec3 n){return winterIncident(p,n,1.,0.);}
// Optical depth shared by the road, bulb and the scattered light.
// The short final fade lies inside the geometry streaming range.
uniform float fogLimit,airTime;
uniform int fogSamples;
uniform bool unshadowedMist;
uniform vec4 cachedRay[6];
${lampPathGLSL}
float transmittance(float meters){
  return exp(-meters*(.014+.005*skyGlow+.000053*meters))*
     (1.-smoothstep(.765*fogLimit,fogLimit,meters));
}
vec3 fogAtLamp(int i,vec3 r,float endT){
 vec4 lamp=lamps[i];
 if(lamp.w<0. || (unshadowedMist && cachedRay[i].w<=0.))return vec3(0.);
 vec3 rel=unshadowedMist?cachedRay[i].xyz:lamp.xyz-cameraPosition;
 float along=dot(rel,r);
 const float radius=13.;
 if(along+radius<0. || along-radius>endT)return vec3(0.);
 vec3 h=rel-r*along;
 float h2=dot(h,h),dist=length(rel);
 if(h2>=radius*radius || dist>=fogLimit+(fogLimit>100.?${forwardLampExtra}.:0.))return vec3(0.);
 float span=sqrt(radius*radius-h2);
 float start=max(-along,-span),finish=min(span,endT-along);
 if(start>=finish)return vec3(0.);
 // Equiangular quadrature. Clipping the integration to the nearest
 // opaque surface leaves only the air between that surface and the eye.
 float b=sqrt(h2+.105);
 float lo=atan(start/b),hi=atan(finish/b);
 float integral=0.;
 int taps=fogSamples;
 for(int k=0;k<6;k++){
   if(k>=taps)break;
   float z=b*tan(mix(lo,hi,(float(k)+.5)/float(taps)));
   vec3 toLamp=h-z*r;
   float len2=dot(toLamp,toLamp);
   float inv=inversesqrt(len2+.01);
   float cone=smoothstep(-.12,.73,toLamp.y*inv);
   float phase=1./(1.13+.62*z*inv);
   float falloff=1.-smoothstep(20.,radius*radius,len2);
   // Mobile integrates the glow in air without projecting a pole shadow.
   // The road, car and boughs still sample the original surface shadows.
   float lit=1.;
   if(!unshadowedMist){
    vec3 pos=lamp.xyz-toLamp;
    vec4 q=lampClips[i]*vec4(pos,1.);
    if(q.w>.30 && max(abs(q.x),abs(q.y))<q.w){
     vec3 ndc=q.xyz/q.w;
     vec4 rect=lampTiles[i];
     vec2 uv=rect.xy+clamp(.5+.5*ndc.xy,vec2(.004),vec2(.996))*rect.zw;
     float visibility=texture(winterDepth,vec3(uv,ndc.z*.5+.4998));
     lit=mix(visibility,1.,smoothstep(.84,1.,max(abs(ndc.x),abs(ndc.y))));
    }
   }
   integral+=lit*falloff*phase*(.40+.87*cone);
 }
 vec3 p=lamp.xyz-h;
 float density=1.+.115*sin(dot(p,vec3(.71,.91,.31))-.55*airTime)
                   +.07*sin(dot(p,vec3(-1.3,1.08,.63))-.33*airTime);
 vec3 tint=lamp.w>1.5?${lastLantern ? "streetHue(lamp.w)" : "roseLamp"}*1.34:mix(vec3(.86,.917,1.),vec3(1.54,.67,.193),lamp.w);
 return tint*(.155*density*integral*(hi-lo)/(b*float(taps))*(unshadowedMist?cachedRay[i].w:transmittance(lampDistance(dist))));
}
${lastLantern ? `
// Integrate two overlapping ellipsoids of scattered light along the camera
// ray. Clip each at the nearest opaque surface, including trunks and banks.
vec3 mistAtWords(vec3 ray,float endT){
 vec3 rel=wordCenter.xyz-cameraPosition;
 float along=dot(rel,ray);
 if(along < -12. || along>endT+14.)return vec3(0.);
 vec3 h=rel-ray*along;
 float h2=dot(h,h);
 if(h2>440.)return vec3(0.);
 float l=wordAxis.w;
 float x=dot(h,wordAxis.xyz);
 float off=max(0.,h2-x*x);
 float peak=exp(-.5*(off/1.26+x*x/(.72+.43*l*l)));
 float halo=exp(-.5*(off/12.+x*x/(13.+.8*l*l)));
 float nearAir=smoothstep(-1.,1.,along*.46);
 float farAir=smoothstep(-1.,1.,(endT-along)*.46);
 float mist=smoothstep(-1.,1.,along*.14)*smoothstep(-1.,1.,(endT-along)*.14);
 vec3 a=h+ray*along*.027;
 float pattern=1.+.117*sin(dot(a,vec3(.69,.77,-.32))-.34*airTime)
                  +.059*sin(dot(a,vec3(.27,-1.34,.9))+.46*airTime);
 float depth=transmittance(max(0.,length(rel)-3.));
 float core=peak*nearAir*farAir*(.28+.28*smoothstep(24.,66.,along));
 return wordHue*wordCenter.w*depth*pattern*(core+.123*halo*mist);
}
` : ""}
vec3 winterFog(vec3 c,vec3 p) {
 vec3 ray=p-cameraPosition;
 float len=length(ray); vec3 r=ray/max(.001,len);
 float scatter=max(0.,dot(aim,r));
 vec3 haze=vec3(.028,.026,.023)*pow(scatter,34.)*(1.-exp(-len*.044));
 for(int i=0;i<6;i++)haze+=fogAtLamp(i,r,len);
 ${lastLantern ? "if(wordCenter.w>0.)haze+=mistAtWords(r,len);" : ""}
 // Converge to a single, almost black air colour on the trees, snow
 // and sky dome. The low mist dies away above the horizon. Keep the
 // lamp integral intact, including partial occlusion on nearby boughs.
 float through=transmittance(len);
 float low=1.-smoothstep(-.035,.225,r.y);
 vec3 air=vec3(.00020,.00029,.00044)+clearing*low*vec3(.00155,.00185,.00215);
 return c*through+haze+air*(1.-through);
}`;
    const lightUniforms = { beamMap: { value: reflectorMap() }, clearing: { value: 0 }, airTime: { value: 0 }, fogLimit: { value: 109 }, car: { value: V() }, aim: { value: V() }, beamUp: { value: V(0, 1, 0) }, lamps: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, skyGlow: { value: 1 } };
    if (lastLantern) {
      lightUniforms.lanternArc = lanternArc;
      lightUniforms.wordCenter = { value: new T.Vector4(0, 0, 0, 0) };
      lightUniforms.wordAxis = { value: new T.Vector4(1, 0, 0, 1) };
    }
    lightUniforms.fogSamples = { value: 6 };
    lightUniforms.unshadowedMist = { value: false };
    lightUniforms.cachedRay = { value: Array.from({ length: 6 }, () => new T.Vector4()) };
    const fogFrustum = new T.Frustum(), fogPV = new T.Matrix4(), fogSphere = new T.Sphere(new T.Vector3(), 13.2);
    function cacheFog(camera) {
      if (!detail.mobileDrive) return;
      camera.updateMatrixWorld(true);
      fogFrustum.setFromProjectionMatrix(fogPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const limit = lightUniforms.fogLimit.value, sky = lightUniforms.skyGlow.value;
      for (let i = 0; i < 6; i++) {
        const L = lightUniforms.lamps.value[i], R = lightUniforms.cachedRay.value[i], eye = camera.position;
        const radius = fogSphere.center.set(L.x, L.y, L.z).distanceTo(eye);
        const d = limit > 100 ? lampOpticalDistance(radius) : radius;
        if (L.w < 0 || d >= limit || !fogFrustum.intersectsSphere(fogSphere)) {
          R.set(0, 0, 0, 0);
          continue;
        }
        const tr2 = Math.exp(-d * (0.014 + 5e-3 * sky + 53e-6 * d)) * (1 - T.MathUtils.smoothstep(d, 0.765 * limit, limit));
        R.set(L.x - eye.x, L.y - eye.y, L.z - eye.z, tr2);
      }
    }
