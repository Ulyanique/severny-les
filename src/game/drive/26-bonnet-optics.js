// @module: капот, затвор и оптика камеры (первую строку build.mjs срезает; исходник — legacy v93)
    const optics = `
uniform sampler2D lightMeter;
vec3 cameraScatter(vec2 uv,vec2 grain,float streak,float grit${phoneLayout ? "" : ",bool pane"}){
 vec2 aspect=vec2(1.777778,1.)*sensorCrop;
 vec3 result=vec3(0.);
 for(int i=0;i<6;i++) {
   vec4 lamp=glows[i];
   if(lamp.w==0.)continue;
   vec3 meter=texelFetch(lightMeter,ivec2(i,0),0).rgb;
   float energy=dot(meter,vec3(.22,.69,.09));
   if(energy<.00005)continue;
   vec2 axis=(lamp.xy-.5)*aspect;
   vec2 p=(uv-lamp.xy)*aspect;
   float magnify=clamp(125.*lamp.z*sensorCrop.x,.28,1.35);
   float vis=magnify/(.75+.42*energy);
   float r=length(p);
   float core=1.38/(1.+r*r*8350.)+.056*exp(-r*13.);
   // A narrow diffraction streak, longer in the red wavelength band.
   float along=abs(p.x),across=abs(p.y+.017*p.x);
   vec3 streaks=exp(-along*vec3(8.5,10.5,13.))*
           (.65*exp(-across*480.)+.125*exp(-across*99.));
   float rays=abs(p.y*.642+p.x*.766);
   float rayB=abs(p.y*.642-p.x*.766);
   vec3 star=vec3(.36*(exp(-rays*545.)+exp(-rayB*545.))*exp(-r*24.));
   // Defocused internal reflection on the optical axis with slight
   // lateral chromatic aberration. The camera body rolls with this frame.
   vec2 q=(uv-.5)*aspect;
   vec3 ghost=vec3(length(q+axis*.46),length(q+axis*.48),length(q+axis*.50));
   vec3 ring=(ghost-.052)*69.;
   vec3 echo = vec3(length(q-axis*.34),length(q-axis*.36),length(q-axis*.38));
   vec3 inner = vec3(.018,.035,.038)*exp(-echo*echo*1180.);
   vec3 opticsGhost=vec3(.007,.021,.018)*exp(-ring*ring)+
               vec3(.006,.009,.012)*exp(-dot(q+axis*.91,q+axis*.91)*105.);
   vec2 refracted=p+grain*.015;
   float wet=(streak*2.7+.82*grit)/(1.+148.*dot(refracted,refracted));
   ${phoneLayout ? "" : "if(pane&&i<3)wet*=1.-wetSpectrum[i].w;"}
   result+=meter*vis*(vec3(core+wet*(1.-peek))+streaks+star+opticsGhost+inner);
 }
 return result;
}`;
    function makeBonnet(T2, renderer2, cam2, wc2, uniforms, cockpit2) {
      const shell = new T2.Scene(), centre = 0.326, half = 0.8755, track = 0.735;
      const axle = -1.666, bumper = axle - 0.846, lip = bumper + 0.104;
      const transform = new T2.Matrix4();
      const paint = new T2.ShaderMaterial({
        uniforms: { ...lightUniforms, intoWorld: { value: transform } },
        vertexShader: `
   uniform mat4 intoWorld;
   varying vec3 pos,N,V;
   varying vec2 panel;
   void main(){
     mat3 R=mat3(intoWorld);
     pos=(intoWorld*vec4(position,1.)).xyz;
     V=R*(cameraPosition-position);
     N=R*normal;
     panel=position.xz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
        fragmentShader: WORLD_SHADOWS + `
   ${STREET_LAMP_GLSL}
   varying vec3 pos,N,V;
   varying vec2 panel;
   uniform vec4 lamps[6];
   void main(){
     vec3 n=normalize(N),v=normalize(V);
     float nv=max(.0005,dot(n,v));
     float d=abs(panel.x-.326);
     float fold=.699+.054*(panel.y+1.66);
     float seam=1.-smoothstep(.0012,.004+fwidth(d)*.48,abs(d-fold));
     // Damp dark graphite, a softened clear coat over a diffuse base.
     vec3 pigment=vec3(.042,.046,.050)*(1.-.86*seam);
     float a=.088+.078*seam;
     float a2=a*a;
     vec3 radiance=vec3(0.);
     for(int i=0;i<6;i++){
       vec4 src=lamps[i];
       vec3 to=src.xyz-pos;
       float r=dot(to,to)+.1;
       if(r>=1250.)continue;
       vec3 l=to*inversesqrt(r);
       float nl=max(dot(n,l),0.);
       if(nl<=0.)continue;
       vec3 h=normalize(l+v);
       float nh=max(dot(n,h),0.);
       float f=.04+.96*pow(1.-clamp(dot(h,v),0.,1.),5.);
       float den=1.-nh*nh*(1.-a2);
       float D=a2/(3.14159265*den*den);
       float gv=nl*sqrt(nv*nv*(1.-a2)+a2);
       float gl=nv*sqrt(nl*nl*(1.-a2)+a2);
       float spec=.5*f*D/max(gv+gl,.0001);
       float beam=(.35+.65*smoothstep(-.05,.8,l.y))*60./(r+5.);
       vec3 E=lampSurfaceColor(src.w);
       E*=nl*beam*(1.-smoothstep(230.,1250.,r))*lampShadow(i,pos,n);
       radiance+=E*(pigment*(1.-f)+spec*(1.-.8*seam));
     }
     gl_FragColor=vec4(radiance,1.);
   }`
      });
      const profile = [
        [0, 0.911],
        [0.045, 0.918],
        [0.21, 0.903],
        [0.43, 0.882],
        [0.68, 0.852],
        [0.92, 0.814],
        [1.1, 0.775],
        [1.18, 0.748],
        [1.225, 0.711],
        [1.3, 0.615]
      ];
      const mesh = mouldMesh(shell, paint, "Bonnet and fender crowns", 256, 56, (u2, t) => {
        const dx = (2 * u2 - 1) * half * (1 - 0.038 * t * t);
        const x = centre + dx, d = abs(dx), p = d / half;
        const rear = -1.17 + 0.046 * p * p, front = lip + 0.09 * p ** 4;
        const z = mix(rear, front, t);
        const offset = -z - 1.17;
        const roll = curve(profile, max(0, offset)) - 0.083 * max(0, t - 0.86) ** 2 * 50;
        const crease = 0.409 - 0.227 * t;
        const centrePad = 5e-3 * (1 - T2.MathUtils.smoothstep(d, crease - 0.023, crease + 0.032));
        const ridge = 35e-4 * bell(d, crease, 0.022);
        const shoulder = 0.017 * bell(d, track, 0.075) * bell(z, axle, 0.493);
        const hem = 2e-3 * bell(d, 0.699 + 0.054 * (z + 1.66), 6e-3);
        const y = roll + centrePad + ridge - 0.021 * p * p - 0.131 * p ** 26 + shoulder - hem;
        return [x, y, z];
      });
      const target = new T2.WebGLRenderTarget(cockpit2.width, Math.ceil(cockpit2.height * 0.25), { type: T2.HalfFloatType, samples: Math.min(2, cockpit2.samples), resolveDepthBuffer: !handheld });
      const bodyCam = new T2.PerspectiveCamera(), clip = new T2.Matrix4(), crop = new T2.Matrix4();
      const region = new T2.Vector2(), point = V();
      uniforms.bonnetTex = { value: target.texture };
      uniforms.bonnetRect = { value: region };
      const attr = mesh.geometry.attributes.position, anchors = [];
      for (let i = 0; i <= 256; i += 8) for (let j of [0, 4, 12, 24, 32, 44, 50, 56])
        anchors.push(V().fromBufferAttribute(attr, i * 57 + j));
      return function renderBonnet(peek2) {
        region.set(0, 0);
        if (peek2) return;
        transform.multiplyMatrices(wc2.matrixWorld, cam2.matrixWorldInverse);
        clip.multiplyMatrices(cam2.projectionMatrix, cam2.matrixWorldInverse);
        let lo = 1, hi = 0;
        for (const v of anchors) {
          point.copy(v).applyMatrix4(clip);
          if (abs(point.x) > 1.24 || point.z > 1 || point.z < -1) continue;
          const y = 0.5 + 0.5 * point.y;
          lo = min(lo, y);
          hi = max(hi, y);
        }
        if (lo > hi || hi < -0.04 || lo > 1.04) return;
        const width = cockpit2.width, height = cockpit2.sensorHeight || cockpit2.height, rows = Math.ceil(height * 0.25);
        const aa = Math.min(2, cockpit2.samples);
        if (target.samples !== aa) {
          target.dispose();
          target.samples = aa;
        }
        target.setSize(width, rows);
        const start = max(0, Math.floor(lo * height) - 12);
        const end = min(height, Math.ceil(hi * height) + 12);
        const size = max(rows, end - start);
        if (start >= height || end <= 0) return;
        const origin = min(height - size, start) / height, span = size / height;
        region.set(origin, span);
        crop.set(1, 0, 0, 0, 0, 1 / span, 0, (1 - 2 * origin - span) / span, 0, 0, 1, 0, 0, 0, 0, 1);
        bodyCam.copy(cam2, false);
        bodyCam.projectionMatrix.multiplyMatrices(crop, cam2.projectionMatrix);
        bodyCam.projectionMatrixInverse.copy(bodyCam.projectionMatrix).invert();
        renderer2.setRenderTarget(target);
        renderer2.render(shell, bodyCam);
      };
    }
    const bonnetSampling = `
 uniform sampler2D bonnetTex;
 uniform vec2 bonnetRect;
 vec3 overBody(vec3 road,vec2 coord){
   float row=(coord.y-bonnetRect.x)/max(.0001,bonnetRect.y);
   if(bonnetRect.y<=0.||row<=0.||row>=1.)return road;
   vec4 paint=texture2D(bonnetTex,vec2(coord.x,row));
   return paint.rgb+(1.-paint.a)*road;
 }
`;
    const driverShutter = `
uniform sampler2D driverFlow;
uniform float driverExposure;
vec4 driverPixel(vec2 uv) {
  vec4 mid=sceneRead(inside,uv);
  if(driverExposure<.01)return mid;
  vec4 mainFlow=textureLod(driverFlow,uv,0.);
  vec4 field=textureLod(driverFlow,uv,1.42);
  if(mainFlow.a+field.a<.004)return mid;
  vec4 f=mix(field,mainFlow,smoothstep(.04,.40,mainFlow.a));
  vec2 du=f.xy*driverExposure/max(f.a,.001);
  float span=length(du*vec2(1920.,1080.));
  if(span<.7)return mid;
  du*=min(1.,32./span);
  // A motion silhouette can extend a few pixels past the glove. For a
  // stationary centre only gather samples actually covered by that mesh.
  float moving=smoothstep(.0,.56,mainFlow.a);
  vec4 sum=mid; float total=1.;
  for(int j=-5;j<=5;j++){
    if(j==0)continue;
    float t=float(j)/11.;
    vec2 sampleUV=uv+du*t;
    vec4 reach=textureLod(driverFlow,sampleUV,0.);
    float insideMoving=smoothstep(.07,.82,reach.a);
    float valid=mix(insideMoving,1.,moving);
    float w=1.-1.48*t*t;
    // At a solid pixel an empty tap beyond the windshield sill has no
    // cabin colour to contribute. Keep the opaque backing there. Motion
    // over the glass can still extend the glove silhouette outwards.
    vec4 tap=sceneRead(inside,sampleUV);
    tap+=mid*((1.-tap.a)*smoothstep(.97,.999,mid.a));
    sum+=mix(mid,tap,valid)*w;
    total+=w;
  }
  return mix(mid,sum/total,smoothstep(.7,2.4,span));
}
`;
    function driverShutterPass(T2, renderer2, cam2, rig, uniforms) {
      const flow = new T2.WebGLRenderTarget(640, 360, {
        type: T2.HalfFloatType,
        depthBuffer: true,
        generateMipmaps: true,
        minFilter: T2.LinearMipMapLinearFilter,
        magFilter: T2.LinearFilter
      });
      const scene = new T2.Scene();
      uniforms.driverFlow = { value: flow.texture };
      uniforms.driverExposure = { value: 0 };
      const inverse = new T2.Matrix4();
      const parts = rig.movingParts.map((root) => {
        const transform = new T2.Matrix4(), before = new T2.Matrix4(), pairs = [];
        const mat = new T2.ShaderMaterial({
          uniforms: { past: { value: transform } },
          vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      uniform mat4 past;
      varying vec4 priorClip;
      void main(){
        #include <begin_vertex>
        #include <morphtarget_vertex>
        vec4 world=modelMatrix*vec4(transformed,1.);
        gl_Position=projectionMatrix*viewMatrix*world;
        priorClip=projectionMatrix*viewMatrix*past*world;
      }`,
          fragmentShader: `
      varying vec4 priorClip;
      void main(){
        vec2 uv=gl_FragCoord.xy/vec2(640.,360.);
        vec2 offset=uv-(.5*priorClip.xy/max(.017,priorClip.w)+.5);
        gl_FragColor=vec4(clamp(offset,vec2(-.08),vec2(.08)),0.,1.);
      }`
        });
        root.traverse((ob) => {
          if (!ob.isMesh) return;
          if (root === rig.movingParts[0] && /Trim|seams|stitches|bezel|reveal|recess/i.test(ob.name)) return;
          const geo = ob.name === "Hand-finished rim" ? new T2.TorusGeometry(0.178, 0.018, 10, 84) : ob.geometry;
          const proxy = new T2.Mesh(geo, mat);
          proxy.matrixAutoUpdate = false;
          if (ob.morphTargetInfluences) proxy.morphTargetInfluences = ob.morphTargetInfluences;
          scene.add(proxy);
          pairs.push([ob, proxy]);
        });
        return { root, before, transform, pairs };
      });
      function begin(st, prior) {
        uniforms.driverExposure.value = 0;
        if (abs(st.angle - prior.angle) < 45e-4 && (abs(st.angle) < 0.55 || abs(st.gripMotion - prior.gripMotion) < 0.09) && abs(st.hbReach - prior.hbReach) < 8e-4 && abs(st.hbLift - prior.hbLift) < 1e-3 && abs(st.shift - prior.shift) < 1e-4 && abs(st.leftHold - prior.leftHold) < 1e-3 && abs(st.leftGrip - prior.leftGrip) < 45e-4) return;
        rig.pose(prior);
        for (const p of parts) {
          p.root.updateWorldMatrix(true, false);
          p.before.copy(p.root.matrixWorld);
        }
        uniforms.driverExposure.value = 0.7;
      }
      function draw() {
        if (!uniforms.driverExposure.value) return;
        for (const p of parts) {
          p.transform.multiplyMatrices(p.before, inverse.copy(p.root.matrixWorld).invert());
          for (const [ob, proxy] of p.pairs) proxy.matrix.copy(ob.matrixWorld);
        }
        renderer2.setRenderTarget(flow);
        renderer2.render(scene, cam2);
      }
      return { begin, draw };
    }
