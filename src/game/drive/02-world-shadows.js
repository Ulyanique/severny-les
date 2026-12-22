// @module: мировые тени: GLSL-атлас и настройка рендера (первую строку build.mjs срезает; исходник — legacy v93)
    const WORLD_SHADOWS = `
uniform highp sampler2DShadow winterDepth;
uniform mat4 beamClip;
uniform float beamSpan;
uniform mat4 lampClips[6];
uniform vec4 lampTiles[6];
uniform vec2 shadowStep;
uniform float shadowOn;
float winterPCF(vec4 pos,vec4 rect,float strength) {
  if(pos.w<=0.0) return 1.;
  vec3 ndc=pos.xyz/pos.w;
  float edge=max(abs(ndc.x),abs(ndc.y));
  if(edge>=.999 || abs(ndc.z)>=1.) return 1.;
  vec2 texel=shadowStep;
  vec2 uv=rect.xy+(ndc.xy*.5+.5)*rect.zw;
  uv=clamp(uv,rect.xy+2.*texel,rect.xy+rect.zw-2.*texel);
  float z=ndc.z*.5+.5-.000009-.00068/pos.w;
  // Four rotated bilinear comparison taps. Do not mix across atlas boundaries.
  float vis=texture(winterDepth,vec3(uv+vec2(-.76,-.28)*texel,z));
  vis+=texture(winterDepth,vec3(uv+vec2(.28,-.76)*texel,z));
  vis+=texture(winterDepth,vec3(uv+vec2(.76,.28)*texel,z));
  vis+=texture(winterDepth,vec3(uv+vec2(-.28,.76)*texel,z));
  return 1.-strength*(1.-vis*.25)*(1.-smoothstep(.83,1.,edge));
}
float headShadow(vec3 p,vec3 n) {
  if(shadowOn<.5) return 1.;
  vec4 q=beamClip*vec4(p,1.);
  if(q.w<.4 || q.w>=60.)return 1.;
  q+=beamClip*vec4(n*(.006+.0025*q.w),0.);
  return winterPCF(q,vec4(0.,0.,beamSpan,beamSpan),.89*(1.-smoothstep(42.,60.,q.w)));
}
float lampShadow(int i,vec3 p,vec3 n) {
  if(shadowOn<.5)return 1.;
  vec4 q=lampClips[i]*vec4(p+(.055*n),1.);
  return winterPCF(q,lampTiles[i],.86);
}`;
    function addShadowUniforms(THREE, u2) {
      u2.winterDepth = { value: null };
      u2.beamClip = { value: new THREE.Matrix4() };
      u2.beamSpan = { value: 0.5 };
      u2.lampClips = { value: Array.from({ length: 6 }, () => new THREE.Matrix4()) };
      u2.lampTiles = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) };
      u2.shadowStep = { value: new THREE.Vector2() };
      u2.shadowOn = { value: 0 };
      return u2;
    }
    function setupWorldShadows(THREE, renderer2, world2, lightUniforms2) {
      const T2 = THREE, U = lightUniforms2, N = 640, W = N * 4, H = N * 2;
      const depth = new T2.DepthTexture(W, H, T2.UnsignedIntType);
      depth.minFilter = depth.magFilter = T2.LinearFilter;
      depth.compareFunction = T2.LessEqualCompare;
      const atlas = new T2.WebGLRenderTarget(W, H, {
        depthTexture: depth,
        depthBuffer: true,
        stencilBuffer: false,
        type: T2.UnsignedByteType,
        format: T2.RedFormat,
        minFilter: T2.NearestFilter,
        magFilter: T2.NearestFilter
      });
      atlas.texture.name = "Shadow atlas auxiliary channel";
      atlas.scissorTest = true;
      U.winterDepth.value = depth;
      U.shadowStep.value.set(1 / W, 1 / H);
      const scene = new T2.Scene(), cache = /* @__PURE__ */ new Map(), terrain = [], chunks = [], moving = [];
      function depthMaterial(tex) {
        if (cache.has(tex)) return cache.get(tex);
        const m = new T2.ShaderMaterial({
          uniforms: tex ? { leafMap: { value: tex } } : {},
          colorWrite: false,
          depthWrite: true,
          side: T2.DoubleSide,
          vertexShader: `
        ${tex ? "varying vec2 vUV;" : ""}
        void main(){
          ${tex ? "vUV=uv;" : ""}
          vec4 p=vec4(position,1.);
          #ifdef USE_INSTANCING
            p=instanceMatrix*p;
          #endif
          gl_Position=projectionMatrix*modelViewMatrix*p;
        }`,
          fragmentShader: `
        ${tex ? "varying vec2 vUV; uniform sampler2D leafMap;" : ""}
        void main(){
          ${tex ? "if(texture2D(leafMap,vUV).a<.39) discard;" : ""}
          gl_FragColor=vec4(1.);
        }`
        });
        cache.set(tex, m);
        return m;
      }
      const fixturesByRoot = new Map(poleFixtures.map((f) => [f.root, f]));
      world2.updateMatrixWorld(true);
      world2.traverse((o) => {
        if (!o.isMesh || !o.geometry || Array.isArray(o.material)) return;
        const forest = o.material.uniforms?.forestAlbedo?.value;
        const road = !!o.geometry.attributes.roadData;
        const fixture = fixturesByRoot.get(o.parent);
        const post = o.userData.delineators || o.geometry.type === "CylinderGeometry" && (fixture || o.geometry.parameters?.height > 3);
        if (!forest && !road && !post) return;
        const material = depthMaterial(forest && o.material.side === T2.DoubleSide ? forest : null);
        let g = o.geometry, copy;
        if (road) {
          const positions = g.attributes.position;
          let colsN = 1;
          while (colsN < positions.count && Math.abs(positions.getZ(colsN) - positions.getZ(0)) < 0.01) colsN++;
          const rowsN = Math.floor(positions.count / colsN);
          if (rowsN < 4) return;
          const idx = [];
          for (let j = 0; j < rowsN - 3; j += 3) {
            for (let i = 0; i < colsN - 1; ) {
              let k = Math.min(i + (Math.abs(i - (colsN - 1) * 0.5) < 28 ? 5 : 1), colsN - 1);
              const a = j * colsN + i, b = a + 3 * colsN, c = j * colsN + k;
              idx.push(a, c, b, b, c, c + 3 * colsN);
              i = k;
            }
          }
          g = new T2.BufferGeometry();
          g.setAttribute("position", o.geometry.attributes.position);
          g.setIndex(idx);
          const stride = idx.length / Math.floor((rowsN - 1) / 3);
          terrain.push({ g, stride, start: -g.attributes.position.getZ(0), scale: 1 / (g.attributes.position.getZ(0) - g.attributes.position.getZ(colsN * 3)) });
        }
        if (o.isInstancedMesh) {
          copy = new T2.InstancedMesh(g, material, 0);
          copy.instanceMatrix = o.instanceMatrix;
          copy.count = o.count;
          if (forest) {
            const start = Number(o.parent.name.split(" ").pop());
            if (Number.isFinite(start)) chunks.push([copy, start, o]);
          }
        } else copy = new T2.Mesh(g, material);
        if (post) moving.push([copy, o, fixture]);
        if (endless && forest) copy.boundingSphere = o.boundingSphere;
        copy.matrixAutoUpdate = false;
        copy.matrix.copy(o.matrixWorld);
        copy.frustumCulled = !road;
        scene.add(copy);
      });
      const lampCam = new T2.PerspectiveCamera(136, 1, 0.29, 23);
      lampCam.up.set(0, 0, -1);
      const beamCam = new T2.PerspectiveCamera(55, 2, 0.34, 65);
      const target = new T2.Vector3(), beamMatrix = U.beamClip.value;
      const slots = Array.from({ length: 6 }, (_, i) => {
        const x = (i + 2) % 4, y = i < 2 ? 0 : 1;
        return { key: null, x: x * N, y: y * N, matrix: new T2.Matrix4(), rect: new T2.Vector4(x / 4, y / 2, 0.25, 0.5) };
      });
      const terrainCorner = new T2.Vector3();
      function renderTile(cam2, out, x, y, w2, h2, nearS, farS) {
        for (const [mesh, initial, o] of chunks) {
          const start = endless ? o.parent.userData.forestStart : initial;
          if (endless) {
            mesh.count = o.count;
            mesh.boundingSphere = o.boundingSphere;
          }
          const alt = o.geometry.userData;
          if (alt.beamDepth) {
            const use = cam2 === beamCam && detail.mobileDrive;
            mesh.geometry = use ? alt.beamDepth : o.geometry;
          }
          mesh.visible = mesh.count > 0 && start <= farS && start + 36 >= nearS;
        }
        cam2.updateMatrixWorld(true);
        if (cam2 === beamCam && detail.mobileDrive) {
          let lo = Infinity, hi = -Infinity;
          for (let j = 0; j < 8; j++) {
            const s = -terrainCorner.set(j & 1 ? 1 : -1, j & 2 ? 1 : -1, j & 4 ? 1 : -1).unproject(cam2).z;
            lo = Math.min(lo, s);
            hi = Math.max(hi, s);
          }
          nearS = Math.max(nearS, lo - 1);
          farS = Math.min(farS, hi + 1);
        }
        for (const t of terrain) {
          if (endless) {
            t.start = -t.g.attributes.position.getZ(0);
            t.scale = 7 / 3;
          }
          const from = Math.max(0, Math.floor((nearS - t.start) * t.scale) - 1);
          const last = Math.ceil((farS - t.start) * t.scale) + 1;
          t.g.setDrawRange(from * t.stride, Math.max(0, last - from) * t.stride);
        }
        out.multiplyMatrices(cam2.projectionMatrix, cam2.matrixWorldInverse);
        atlas.viewport.set(x, y, w2, h2);
        atlas.scissor.set(x, y, w2, h2);
        renderer2.setRenderTarget(atlas);
        renderer2.clear(false, true, false);
        renderer2.render(scene, cam2);
      }
      const lampKeys = Array(6);
      return function updateShadows2(state) {
        const oldTarget = renderer2.getRenderTarget(), auto = renderer2.autoClear;
        const oldXr = renderer2.xr.enabled;
        renderer2.xr.enabled = false;
        renderer2.autoClear = false;
        const lamps = U.lamps.value;
        try {
          if (state.prime) {
            renderer2.setRenderTarget(atlas);
            renderer2.compile(scene, beamCam);
          }
          for (const [copy, source, fixture] of moving) {
            copy.visible = source.visible && source.parent.visible && fixture?.active !== false;
            if (!copy.visible) continue;
            source.updateWorldMatrix(true, false);
            copy.matrix.copy(source.matrixWorld);
            copy.matrixWorldNeedsUpdate = true;
            if (source.isInstancedMesh) {
              copy.count = source.count;
              copy.frustumCulled = false;
            }
          }
          for (let i = 0; i < 6; i++) lampKeys[i] = lamps[i].z;
          for (const slot of slots) {
            if (slot.key !== null && poleImpacts.shadowDirty(-slot.key)) slot.key = null;
          }
          roadside.refreshShadows(slots);
          for (let i = 0; i < 6; i++) {
            const L = lamps[i], key = lampKeys[i];
            if (L.w < 0) {
              U.lampClips.value[i].identity();
              U.lampTiles.value[i].set(0, 0, 0, 0);
              continue;
            }
            if (endless && Math.abs(state.s + L.z) > 161) continue;
            let slot = slots.find((t) => t.key === key);
            if (!slot) {
              slot = slots.find((t) => t.key === null || !lampKeys.includes(t.key));
              lampCam.position.set(L.x, L.y, L.z);
              lampCam.lookAt(L.x, L.y - 1, L.z);
              renderTile(lampCam, slot.matrix, slot.x, slot.y, N, N, -L.z - 24, -L.z + 24);
              slot.key = key;
            }
            U.lampClips.value[i].copy(slot.matrix);
            U.lampTiles.value[i].copy(slot.rect);
          }
          beamCam.position.copy(U.car.value);
          target.copy(beamCam.position).add(U.aim.value);
          target.y += 0.045;
          beamCam.lookAt(target);
          const size = detail.compactShadows ? 480 : N;
          U.beamSpan.value = size / H;
          renderTile(beamCam, beamMatrix, 0, 0, size * 2, size, state.s - 73, state.s + 73);
          U.shadowOn.value = 1;
        } finally {
          renderer2.setRenderTarget(oldTarget);
          renderer2.autoClear = auto;
          renderer2.xr.enabled = oldXr;
        }
      };
    }
    const { tr, langCode, unitText, localNumber } = northLocale;
