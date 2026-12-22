// @module: небо, свет на стекле и экспозамер кадра (первую строку build.mjs срезает; исходник — legacy v93)
    function skyDome() {
      const sky = piece(world, new T.SphereGeometry(114, 52, 24), new T.ShaderMaterial({
        uniforms: { ...lightUniforms },
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `__GLSL_25_SKY_PANE_METER_VERT__`,
        fragmentShader: WORLD_LIGHT + `__GLSL_25_SKY_PANE_METER_FRAG_1__${112 + forwardLampExtra}.:112.)),1.);
  }`
      }));
      sky.frustumCulled = false;
      sky.renderOrder = 10;
    }
    skyDome();
    const paneLightGLSL = phoneLayout ? "" : `__GLSL_25_SKY_PANE_METER_INC_1__${cos(paneTilt)},${sin(paneTilt)});
  const vec3 normal=vec3(0.,${sin(paneTilt)},-${cos(paneTilt)}__GLSL_25_SKY_PANE_METER_INC_2__`;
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
        fragmentShader: `__GLSL_25_SKY_PANE_METER_FRAG_116_1__${bladeBlurGLSL}__GLSL_25_SKY_PANE_METER_FRAG_2__${cos(paneTilt)},S=${sin(paneTilt)};
            vec3 dir=normalize((localBeam*vec4(pos*2.-1.,1.,1.)).xyz);
            float reach=(${paneZ}__GLSL_25_SKY_PANE_METER_FRAG_3__`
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
