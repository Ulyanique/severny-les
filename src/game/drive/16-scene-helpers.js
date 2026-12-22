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
      centreRay=${lanternPoint("modelMatrix[3].xyz")}__GLSL_16_SCENE_HELPERS_VERT_1__`,
        fragmentShader: WORLD_LIGHT + `__GLSL_16_SCENE_HELPERS_FRAG__`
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
    const poleMat = new T.ShaderMaterial({ uniforms: { ...lightUniforms }, vertexShader: LANTERN_VERTEX + `__GLSL_16_SCENE_HELPERS_VERT_96_1__${lanternPoint("P")},1.);}`, fragmentShader: WORLD_LIGHT + `
varying vec3 P,N;void main(){gl_FragColor=vec4(winterFog(vec3(.113,.087,.074)*winterLight(P,normalize(N)),P),1.);}` });
