// @module: пост-обработка FX и зимние частицы снега (первую строку build.mjs срезает; исходник — legacy v93)
    const FX_SHADER = `__GLSL_FX_SHADER_1__${paneLightGLSL}
${optics}
${bonnetSampling}__GLSL_FX_SHADER_2__${wetGlass}
${bladeBlurGLSL}
${driverShutter}__GLSL_FX_SHADER_3__${cos(paneTilt)},S=${sin(paneTilt)};
   float reach=(${paneZ}__GLSL_FX_SHADER_4__${phoneLayout ? `   vec3 through=outside+cameraScatter(uv,drops.xy+slope*.58,streak+filmGlint,grit);
   float luma=dot(through,vec3(.24,.65,.11));
   outside=through+(1.-peek)*((vec3(luma*.97)-through)*grit+vec3(luma)*(1.36*grit+streak*1.72)-through*.28*max(0.,drops.y));
` : `   vec3 through=outside+cameraScatter(uv,drops.xy+slope*.58,streak+filmGlint,grit,windshield);
   // Direct flares belong to the lens. Avoid imprinting their disappearance
   // onto all the droplets at the cabin header. Retain the road's hue.
   vec3 scattered=windshield?outside:through;
   float luma=dot(scattered,vec3(.24,.65,.11));
   vec3 glassColor=windshield?mix(vec3(luma),scattered,.7):vec3(luma);
   outside=through+(1.-peek)*((vec3(luma*.97)-scattered)*grit+glassColor*(1.36*grit+streak*1.72)-scattered*.28*max(0.,drops.y));
`}__GLSL_FX_SHADER_5__${phoneLayout ? "" : "outside+=wetLight(wp,dir,slope,drops,state,marks.y+marks.x,grit);"}__GLSL_FX_SHADER_6__${interlayer}__GLSL_FX_SHADER_7__`;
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
 ${INSCRIPTION_LIGHT}__GLSL_27_FX_PARTICLES_VERT_1__${lastLantern ? "streetHue(lamps[i].w)" : "roseLamp"}*1.36:mix(vec3(.86,.917,1.),vec3(1.56,.72,.24),lamps[i].w);
    illumination+=tint*90./(dot(l,l)+1.);
  }
  ${lastLantern ? "if(wordCenter.w>0.)illumination+=lightFromWords(q,vec3(0.),1.);" : ""}__GLSL_27_FX_PARTICLES_VERT_2__`, fragmentShader: `__GLSL_27_FX_PARTICLES_FRAG__` }));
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
