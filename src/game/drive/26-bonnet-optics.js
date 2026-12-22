// @module: капот, затвор и оптика камеры (первую строку build.mjs срезает; исходник — legacy v93)
    const optics = `
uniform sampler2D lightMeter;
vec3 cameraScatter(vec2 uv,vec2 grain,float streak,float grit${phoneLayout ? "" : ",bool pane"}__GLSL_OPTICS_1__${phoneLayout ? "" : "if(pane&&i<3)wet*=1.-wetSpectrum[i].w;"}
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
        vertexShader: `__GLSL_26_BONNET_OPTICS_VERT__`,
        fragmentShader: WORLD_SHADOWS + `
   ${STREET_LAMP_GLSL}__GLSL_26_BONNET_OPTICS_FRAG_1__`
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
    const bonnetSampling = `__GLSL_BONNET_SAMPLING__`;
    const driverShutter = `__GLSL_DRIVER_SHUTTER__`;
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
          vertexShader: `__GLSL_26_BONNET_OPTICS_VERT_233_1__`,
          fragmentShader: `__GLSL_26_BONNET_OPTICS_FRAG__`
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
