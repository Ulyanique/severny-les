// @module: сцены world/room и 3D-хелперы piece/group/emitter (первую строку build.mjs срезает; исходник — legacy v93)
    const world = new T.Scene(), wc = new T.PerspectiveCamera(60, 16 / 9, 0.06, 121 + forwardLampExtra);
    const room = new T.Scene(), cam = new T.PerspectiveCamera(60, 16 / 9, 0.025, 12), cabin = new T.Group();
    room.add(cabin);
    const rnd = /* @__PURE__ */ (() => {
      let a = 287;
      return () => (a = Math.imul(a, 1664525) + 1013904223 >>> 0) / 4294967296;
    })();
    function piece(g, geom, mat, x = 0, y = 0, z = 0) {
      let m = new T.Mesh(geom, mat);
      g.add(m);
      m.position.set(x, y, z);
      return m;
    }
    function group(g, x = 0, y = 0, z = 0) {
      let o = new T.Group();
      g.add(o);
      o.position.set(x, y, z);
      return o;
    }
    function line3(g, pts, r, m, steps = 12, seg = 6) {
      const crv = new T.CatmullRomCurve3(pts.map((a) => V(...a)));
      return piece(g, new T.TubeGeometry(crv, steps, r, seg, false), m);
    }
    addShadowUniforms(T, lightUniforms);
    function emitter(col) {
      return new T.ShaderMaterial({
        uniforms: { ...lightUniforms, radiance: { value: new T.Color(...col) } },
        transparent: true,
        depthWrite: true,
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneMinusSrcAlphaFactor,
        vertexShader: `
    ${LANTERN_VERTEX}
    varying vec3 centreRay,localPoint;
    void main(){
      centreRay=${lanternPoint("modelMatrix[3].xyz")}-cameraPosition;
      float farMix=smoothstep(29.,47.,length(centreRay));
      localPoint=mat3(modelMatrix)*position*(1.+farMix*2.35);
      // Conservative raster bounds only. The coverage below determines the
      // physical size and aperture. Keep foreground occluders in the depth test.
      vec3 rel=centreRay+localPoint;
      vec3 viewPoint=mat3(viewMatrix)*rel;
      gl_Position=projectionMatrix*vec4(viewPoint,1.);
    }`,
        fragmentShader: WORLD_LIGHT + `
    varying vec3 centreRay,localPoint;
    uniform vec3 radiance;
    void main(){
      float dist=length(centreRay);
      if(dist<=29.){
        gl_FragColor=vec4(radiance*transmittance(length(centreRay+localPoint)),1.);
        return;
      }
      float pathLength=lampDistance(dist);
      if(pathLength>=fogLimit)discard;
      vec3 dir=centreRay/dist;
      vec3 lateral=normalize(vec3(-dir.z,0.,dir.x)),vertical=cross(lateral,dir);
      vec2 q=vec2(dot(localPoint,lateral),dot(localPoint,vertical))*
             (dist/(dist+dot(localPoint,dir)));
      // Project the original .21 m ellipsoid onto its local tangent plane.
      // Clip at the underside of the steel case, 5 mm below its centre.
      const vec3 radii=vec3(.3465,.1113,.1554);
      vec3 across=lateral*radii,above=vertical*radii;
      float invW2=1./dot(across,across),tilt=dot(across,above)*invW2;
      float height=length(above-across*tilt);
      float cap=sign(dir.y)*length((above-across*tilt).xz);
      vec2 px=max(vec2(.0001),fwidth(q)*smoothstep(29.,47.,dist));
      float coverage=0.;
      // Four columns, each integrated vertically over the whole pixel.
      for(int i=0;i<4;i++){
        float x=q.x+((float(i)+.5)*.25-.5)*px.x;
        float reach=sqrt(max(0.,1.-x*x*invW2));
        float low=tilt*x-height*reach;
        float high=tilt*x+cap*reach-.005*vertical.y;
        coverage+=clamp((min(q.y+.5*px.y,high)-max(q.y-.5*px.y,low))/px.y,0.,1.);
      }
      float visible=.25*coverage*(1.-smoothstep(.63*fogLimit,fogLimit,pathLength));
      if(visible<.00001)discard;
      float air=exp(-pathLength*(.014+.005*skyGlow+.000053*pathLength));
      gl_FragColor=vec4(radiance*air,visible);
    }`
      });
    }
    const white = emitter([8, 8.35, 8.7]), amber = emitter([12, 5.6, 1.77]);
    const pink = emitter(roseLampColor.clone().multiplyScalar(11.35).toArray());
    const redEmitters = [];
    function lampEmitter(w2) {
      if (w2 < 3) return w2 === 2 ? pink : w2 === 1 ? amber : white;
      const i = w2 - 3;
      return redEmitters[i] || (redEmitters[i] = emitter(lanternColors[i].clone().multiplyScalar(11.35).toArray()));
    }
    const poleMat = new T.ShaderMaterial({ uniforms: { ...lightUniforms }, vertexShader: LANTERN_VERTEX + `varying vec3 P,N;void main(){ P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(${lanternPoint("P")},1.);}`, fragmentShader: WORLD_LIGHT + `
varying vec3 P,N;void main(){gl_FragColor=vec4(winterFog(vec3(.113,.087,.074)*winterLight(P,normalize(N)),P),1.);}` });
