// @module: небо, свет на стекле и экспозамер кадра (первую строку build.mjs срезает; исходник — legacy v93)
    function skyDome() {
      const sky = piece(world, new T.SphereGeometry(114, 52, 24), new T.ShaderMaterial({
        uniforms: { ...lightUniforms },
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 cloud;void main(){ cloud=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w;}`,
        fragmentShader: WORLD_LIGHT + `
  varying vec3 cloud;
  // No painted skyline. The sky is the same column of air as a
  // distant tree, evaluated just beyond the fog cutoff.
  void main(){
   vec3 d=normalize(cloud);
   gl_FragColor=vec4(winterFog(vec3(0.),cameraPosition+d*(fogLimit>100.?${112 + forwardLampExtra}.:112.)),1.);
  }`
      }));
      sky.frustumCulled = false;
      sky.renderOrder = 10;
    }
    skyDome();
    const paneLightGLSL = phoneLayout ? "" : `
uniform vec4 wetSource[3];
uniform vec4 wetSpectrum[3];
vec3 wetLight(vec3 point,vec3 ray,vec2 slope,vec3 fine,vec4 moist,float trace,float frost){
  float edge=min(1.,length(slope)*2.65);
  float liquid=min(1.,moist.g+.58*moist.b+edge);
  float bead=min(1.,liquid+fine.z);
  float veil=.085*frost+.086*moist.a+.06*trace;
  if(bead+veil<.001)return vec3(0.);
  const vec3 upPane=vec3(0.,${cos(paneTilt)},${sin(paneTilt)});
  const vec3 normal=vec3(0.,${sin(paneTilt)},-${cos(paneTilt)});
  // Slope is the gradient of the wet height map. Each meniscus bends
  // a slightly different ray. Small fixed beads carry their own gradients.
  vec2 deflect=slope*(1.55-.71*moist.b)+fine.xy*(1.-liquid)*.76;
  vec3 bent=normalize(ray+vec3(deflect.x,0.,0.)+upPane*deflect.y);
  vec3 shine=vec3(0.);
  for(int j=0;j<3;j++){
    if(wetSource[j].w<=0.)continue;
    vec3 toLamp=wetSource[j].xyz-point;
    vec3 L=toLamp*inversesqrt(max(.01,dot(toLamp,toLamp)));
    float incidence=smoothstep(.035,.65,dot(normal,L));
    float front=clamp(dot(ray,L),0.,1.);
    float wing=front*front;
    float align=max(0.,1.-dot(bent,L));
    float spot=1./(1.+126.*align);
    float off=max(0.,1.-front);
    float spread=1./(1.+8.*off);
    // The unresolved beads still have a bright crescent facing the lamp.
    vec2 side=vec2(L.x-ray.x,dot(upPane,L-ray));
    float arc=clamp(.5+dot(fine.xy,side)*inversesqrt(.005+dot(side,side)),0.,1.);
    float fleck=fine.z*(1.-liquid)*(.36+.87*arc*arc)*spread;
    float glint=fleck+bead*(.025*wing+.125*spread+1.25*spot*spot+.32*edge*spot);
    shine+=wetSpectrum[j].rgb*wetSource[j].w*(incidence*wing)*(glint+veil*spread);
  }
  return shine;
}
`;
    function paneLights() {
      const wetSource = Array.from({ length: 3 }, () => new T.Vector4(0, 0, 0, 0));
      const wetSpectrum = Array.from({ length: 3 }, () => new T.Vector4());
      u.wetSource = { value: wetSource };
      u.wetSpectrum = { value: wetSpectrum };
      const local = V(), toCabin = new T.Matrix4();
      return (st) => {
        toCabin.multiplyMatrices(cam.matrixWorld, wc.matrixWorldInverse);
        for (let j = 0; j < 3; j++) {
          const lamp = st.sorted[j], slot = wetSource[j];
          slot.w = 0;
          wetSpectrum[j].w = 0;
          if (!lamp || lamp.w < 0 || lamp.disabled || abs(lamp.z + st.s) > 44) continue;
          local.set(lamp.x, lamp.y + 0.055, lamp.z);
          lanternOpticalCentre(local).applyMatrix4(toCabin);
          const d2 = (local.x - 0.33) ** 2 + (local.y - 1.12) ** 2 + (local.z + 0.91) ** 2;
          if (d2 >= 1600) continue;
          const c = lampEmitter(lamp.w).uniforms.radiance.value;
          const peak = max(1e-3, c.r, c.g, c.b);
          const d = sqrt(d2), air = exp(-d * (0.014 + 5e-3 * lightUniforms.skyGlow.value + 53e-6 * d));
          const near = 1 - smoothEdge(24, 40, d);
          wetSpectrum[j].set((c.r / peak) ** 1.26, (c.g / peak) ** 1.26, (c.b / peak) ** 1.26, near);
          const brightness = min(1.95, sqrt(peak / 9));
          slot.set(local.x, local.y, local.z, brightness * air * near * 285 / (d2 + 95));
        }
      };
    }
    function makeMeter() {
      const illuminatePane = phoneLayout ? null : paneLights();
      const meter = new T.Scene(), target = new T.WebGLRenderTarget(6, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter
      });
      u.lightMeter = { value: target.texture };
      const diffuser = Array.from({ length: 6 }, () => new T.Vector4());
      const material = new T.ShaderMaterial({
        uniforms: {
          readRows: u.readRows,
          diffuser: { value: diffuser },
          tex: u.tex,
          inside: u.inside,
          peek: u.peek,
          glows: u.glows,
          localBeam: u.localBeam,
          eyePos: u.eyePos,
          sweepLeft: u.sweepLeft,
          sweepRight: u.sweepRight,
          sweepBoxL: u.sweepBoxL,
          sweepBoxR: u.sweepBoxR,
          sweepExposure: u.sweepExposure,
          sweepProjection: u.sweepProjection
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: `
    void main(){gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
    uniform sampler2D tex,inside;
uniform vec4 readRows;
vec2 readUV(vec2 p){return vec2(p.x,p.y*readRows.x+readRows.y);}
vec4 sceneRead(sampler2D t,vec2 p){return texture2D(t,readUV(p));}

    uniform vec4 glows[6],diffuser[6];
    uniform float peek;
    uniform mat4 localBeam;
    uniform vec3 eyePos;
    ${bladeBlurGLSL}
    float visibleThroughGlass(vec2 pos){
          vec4 shade=sceneRead(inside,pos);
          if(abs(sweepExposure.x)>.000001){
            const float C=${cos(paneTilt)},S=${sin(paneTilt)};
            vec3 dir=normalize((localBeam*vec4(pos*2.-1.,1.,1.)).xyz);
            float reach=(${paneZ}+S*(eyePos.y-.943)-C*(eyePos.z+1.077))/min(-.05,C*dir.z-S*dir.y);
            vec3 wp=eyePos+dir*reach;
            vec2 glass=vec2(wp.x,C*(wp.y-.943)+S*(wp.z+1.077));
            shade=exposeWipers(shade,pos,glass);
          }
          return 1.-shade.a*(1.-peek);
    }
    // With subpixel lamps, bilinear filtering of both radiance and the mask
    // squares the coverage and makes a steady light flicker. Integrate the
    // actual surviving emitter area once per texel, using its HDR intensity.
    vec3 distantPower(vec4 lamp,vec3 intensity){
      vec2 size=vec2(textureSize(tex,0).x,readRows.w),r=lamp.zw*size;
      vec2 p=lamp.xy*size;
      ivec2 lo=max(ivec2(0),ivec2(floor(p-r))-ivec2(2));
      ivec2 hi=min(ivec2(size),ivec2(ceil(p+r))+ivec2(2));
      float area=0.;
      for(int y=lo.y;y<hi.y;y++)for(int x=lo.x;x<hi.x;x++){
        int iy=y-int(readRows.z);
        if(iy<0||iy>=textureSize(tex,0).y)continue;
        float coverage=1.-texelFetch(tex,ivec2(x,iy),0).a;
        if(coverage>0.)area+=coverage*visibleThroughGlass((vec2(x,y)+.5)/size);
      }
      return intensity*(area/max(.001,4.*r.x*r.y));
    }
    void main(){
      vec4 lamp=glows[int(gl_FragCoord.x)];
      vec3 power=vec3(0.);
      vec4 distant=diffuser[int(gl_FragCoord.x)];
      if(lamp.w>0.&&distant.a<1.){
        // Integrate over the projected diffuser's width and thickness.
        for(int j=-4;j<=4;j++)for(int k=-7;k<=7;k++){
          vec2 offset=vec2(float(k)/7.,float(j)/4.);
          vec2 pos=lamp.xy+offset*lamp.zw;
          if(any(lessThan(pos,vec2(0.)))||any(greaterThan(pos,vec2(1.))))continue;
          vec2 at=readUV(pos);if(at.y<0.||at.y>1.)continue;vec4 tap=texture2D(tex,at);
          float open=visibleThroughGlass(pos);
          power+=max(tap.rgb,vec3(0.))*(1.-tap.a)*open;
        }
      }
      power/=135.;
      if(lamp.w>0.&&distant.a>0.)power=mix(power,distantPower(lamp,distant.rgb),distant.a);
      gl_FragColor=vec4(power/2.25,1.);
    }`
      });
      piece(meter, new T.PlaneGeometry(2, 2), material);
      return (st) => {
        illuminatePane?.(st);
        for (let j = 0; j < 6; j++) {
          const p = st.sorted[j], proj = u.glows.value[j];
          proj.set(0, 0, 0, 0);
          if (p.w < 0) {
            diffuser[j].set(0, 0, 0, 0);
            continue;
          }
          const v = lanternOpticalCentre(V(p.x, p.y + 0.055, p.z)).applyMatrix4(wc.matrixWorldInverse), z = -v.z;
          if (z <= 0.2 || z >= forwardLampRange) continue;
          const a = wc.projectionMatrix.elements[5] * 0.5 / z;
          const x = 0.5 + v.x * a / wc.aspect, y = 0.5 + v.y * a;
          if (x < -0.06 || x > 1.06 || y < -0.06 || y > 1.06) continue;
          proj.set(x, y, a * 0.344 / wc.aspect, a * (0.113 + 0.15 * Math.min(0.5, Math.abs(v.y / z))));
          const dist = lampOpticalDistance(v.length()), lit = lampEmitter(p.w).uniforms.radiance.value;
          const air = Math.exp(-dist * (0.014 + 5e-3 * lightUniforms.skyGlow.value + 53e-6 * dist));
          diffuser[j].set(lit.r * air, lit.g * air, lit.b * air, smoothEdge(39, 61, z));
        }
        renderer.setRenderTarget(target);
        renderer.render(meter, eyeQuad);
      };
    }
