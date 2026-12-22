// @module: линза, рендерер, render targets и размер кадра (первую строку build.mjs срезает; исходник — legacy v93)
    function finishLens(T2, w2, h2, renderer2, eyeQuad2, u2) {
      u2.directFinish = { value: 0 };
      const target = new T2.WebGLRenderTarget(w2, h2, {
        type: T2.HalfFloatType,
        depthBuffer: false,
        stencilBuffer: false,
        minFilter: T2.LinearFilter,
        magFilter: T2.LinearFilter
      });
      const stage = new T2.Scene();
      const material = new T2.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { capture: { value: target.texture }, fringe: u2.fringe, softEdge: u2.softEdge, tick: u2.tick, sensorCrop: u2.sensorCrop },
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
  uniform sampler2D capture;
  uniform vec2 sensorCrop;
  uniform float fringe,softEdge,tick;
  varying vec2 v;
  float noise(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  vec3 splitSample(vec2 uv,vec2 offset){
    if(fringe<.001)return texture2D(capture,uv).rgb;
    return vec3(texture2D(capture,uv+offset).r,texture2D(capture,uv).g,texture2D(capture,uv-offset*.89).b);
  }
  void main(){
    vec2 d=v-.5;
    vec2 optical=d*sensorCrop*vec2(1.7777778,1.);
    float r=length(optical)/.5;
    float edge=smoothstep(.70,2.09,r);
    vec2 shift=d*(.00835*fringe*edge);
    vec3 rgb;
    if(edge<.003||max(fringe,softEdge)<.001){
      rgb=texture2D(capture,v).rgb;
    }else{
      rgb=splitSample(v,shift);
      if(softEdge*edge>.003){
        vec2 radial=normalize(optical);
        vec2 radius=vec2(1./1920.,1./1080.)*softEdge*edge*5.8/sensorCrop;
        vec2 major=radius*radial,minor=radius*.69*vec2(-radial.y,radial.x);
        rgb*=.22;
        for(int i=0;i<8;i++){
          float theta=float(i)*2.39996323;
          vec2 b=(cos(theta)*major+sin(theta)*minor)*sqrt((float(i)+.5)*.125);
          rgb+=splitSample(v+b,shift)*.0975;
        }
      }
    }
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise(gl_FragCoord.xy+floor(tick*24.)*71.)-.5)*.028;
  }`
      });
      stage.add(new T2.Mesh(new T2.PlaneGeometry(2, 2), material));
      function present(scene, width, height, crop) {
        renderer2.setRenderTarget(null);
        if (outputRect) {
          renderer2.setViewport(0, -outputRect.y, width, height);
          try {
            renderer2.render(scene, eyeQuad2);
          } finally {
            renderer2.setViewport(0, 0, width, outputRect.viewHeight);
          }
          return;
        }
        if (!crop) {
          renderer2.render(scene, eyeQuad2);
          return;
        }
        const x = Math.max(0, Math.floor(crop.x * width) - 2), y = Math.max(0, Math.floor(crop.y * height) - 2);
        const top = Math.max(0, Math.floor(crop.top * height) - 2);
        renderer2.setScissor(x, y, width - 2 * x, height - top - y);
        renderer2.setScissorTest(true);
        try {
          renderer2.render(scene, eyeQuad2);
        } finally {
          renderer2.setScissorTest(false);
          renderer2.setScissor(0, 0, width, height);
        }
      }
      return (fx2, width, height, crop) => {
        const direct = Math.max(u2.fringe.value, u2.softEdge.value) < 1e-3;
        u2.directFinish.value = direct ? 1 : 0;
        if (direct) {
          present(fx2, width, height, crop);
          return;
        }
        target.setSize(width, height);
        clipDrive(target, 0.013, crop);
        renderer2.setRenderTarget(target);
        renderer2.render(fx2, eyeQuad2);
        present(stage, width, height, crop);
      };
    }
    const driverCamera = { lean: 1, shake: 1, focal: 18, x: 0, y: 0, forward: 0, pitch: Number(document.getElementById("seatPitch").defaultValue) };
    const speedLens = { enabled: true, start: 75, end: 120, wide: 16 };
    let previewKmh = null, activeFocal = 18;
    function focalAtSpeed(kmh) {
      const base = driverCamera.focal;
      if (!speedLens.enabled) return base;
      const t = smoothEdge(speedLens.start, speedLens.end, kmh);
      return mix(base, min(base, speedLens.wide), t);
    }
    let userYaw = 0, lookUp = 0, userRoll = 0, peek = false, offline = false;
    let inspectMirror = 0;
    const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance", alpha: true });
    document.getElementById("stage").append(renderer.domElement);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setClearColor(0, 0);
    const graphicsKey = "minus34.v1.graphics.mode";
    const handheld = document.documentElement.classList.contains("handheld");
    const displayModes = {
      native: { label: "Full HD", width: 1920 },
      hd: { label: "720p", width: 1280 },
      compact: { label: "684p", width: 1216 }
    };
    let displayMode = lightPhone ? "compact" : handheld ? "hd" : "native";
    try {
      const saved = localStorage.getItem(graphicsKey);
      if (Object.hasOwn(displayModes, saved)) displayMode = saved;
      else if (saved === "auto") localStorage.setItem(graphicsKey, displayMode);
    } catch {
    }
    const prefs = handheld ? "minus34.v1.mobile." : "minus34.v1.desktop.", legacyPrefs = handheld ? "sever.mobile." : "sever.desktop.";
    const readPref = (name, fallback) => {
      try {
        return localStorage.getItem(prefs + name) ?? localStorage.getItem(legacyPrefs + name) ?? fallback;
      } catch {
        return fallback;
      }
    };
    const writePref = (name, value) => {
      try {
        localStorage.setItem(prefs + name, value);
      } catch {
      }
    };
    const phonePixels = (percent) => Math.round(percent * 1.2) * 16;
    let desktopPercent = handheld ? Math.round(displayModes[displayMode].width / 19.2) : 80;
    {
      const saved = Number(readPref("percent", desktopPercent));
      if (saved >= 50 && saved <= 100) desktopPercent = Math.round(saved);
    }
    function desktopRenderSize(percent = desktopPercent) {
      const cssWidth = Math.max(1, window.innerWidth), cssHeight = Math.max(1, window.innerHeight);
      const scale = Math.min(100, Math.max(50, Number(percent) || 50)) / 100;
      const longest = Math.max(cssWidth, cssHeight);
      const pixels = Math.max(1, Math.floor(Math.min(1920, longest * (window.devicePixelRatio || 1)) * scale));
      return {
        width: Math.max(1, Math.round(pixels * cssWidth / longest)),
        height: Math.max(1, Math.round(pixels * cssHeight / longest))
      };
    }
    function resizeDesktopRender(percent = desktopPercent) {
      if (handheld) return { width: renderer.domElement.width, height: renderer.domElement.height };
      const size = desktopRenderSize(percent);
      sizeDrive(size.width, size.height);
      return size;
    }
    const initialScreen = handheld ? null : desktopRenderSize();
    const w = initialScreen?.width ?? phonePixels(desktopPercent), h = initialScreen?.height ?? w * 9 / 16;
    renderer.setSize(w, h, false);
    const updateShadows = setupWorldShadows(T, renderer, world, lightUniforms), updateCar = buildInterior();
    const landscape = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(w, h) }), cockpit = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: offline ? 4 : 0, resolveDepthBuffer: !handheld });
    const fx = new T.Scene(), eyeQuad = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    const lensInputs = ["barrel", "fringe", "edgeBlur"].map((name) => document.getElementById(name));
    const lensDefaults = lensInputs.map((input) => Number(input.defaultValue));
    const u = { readRows: { value: new T.Vector4(1, 0, 0, h) }, noiseOrigin: { value: 0 }, actionLens: { value: 0 }, fringe: { value: 0 }, softEdge: { value: 0 }, previous: { value: new T.Matrix4() }, localBeam: { value: new T.Matrix4() }, eyePos: { value: cam.position }, tex: { value: landscape.texture }, inside: { value: cockpit.texture }, depth: { value: landscape.depthTexture }, tick: { value: 0 }, view: { value: 0 }, peek: { value: 0 }, spray: { value: new T.Vector2() }, glows: { value: Array.from({ length: 6 }, () => new T.Vector4()) } };
    u.sensorCrop = { value: new T.Vector2(1, 1) };
    u.rallyFlash = { value: 0 };
    u.eyelids = { value: 0 };
    let outputRect = null;
    function sizeDrive(width, height = width * 9 / 16) {
      const wide = lightPhone && width === 1216 && visibleFrame.x === 0 && visibleFrame.y > 0;
      height = Math.max(1, Math.round(handheld ? width * 9 / 16 : height));
      if (!handheld) {
        const aspect2 = width / height, relative = aspect2 / (16 / 9);
        cam.aspect = wc.aspect = aspect2;
        u.sensorCrop.value.set(Math.min(1, relative), Math.min(1, 1 / relative));
        applyDriveProjection(activeFocal);
      }
      const viewHeight = wide ? Math.round(height * (1 - visibleFrame.y - visibleFrame.top)) : height;
      const y = wide ? Math.round(height * visibleFrame.y) : 0;
      const pad = Math.ceil(height * 0.028) + 2;
      const drop = Math.max(0, y - pad), end = Math.min(height, y + viewHeight + pad), rows = end - drop;
      outputRect = wide ? { y, height, viewHeight, width } : null;
      renderer.domElement.classList.toggle("screenRows", wide);
      u.readRows.value.set(height / rows, -drop / rows, drop, height);
      u.noiseOrigin.value = y;
      for (const layer of [landscape, cockpit]) {
        layer.setSize(width, rows);
        layer.viewport.set(0, -drop, width, height);
        layer.sensorHeight = height;
      }
      if (renderer.domElement.width !== width || renderer.domElement.height !== viewHeight)
        renderer.setSize(width, viewHeight, false);
    }
    const belowDash = piece(
      world,
      new T.PlaneGeometry(1.476, 1.58),
      new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, depthWrite: true })
    );
    belowDash.geometry.rotateX(-PI * 0.5);
    belowDash.geometry.translate(0.307, 0.786, -0.907 + 0.79);
    belowDash.renderOrder = -100;
    belowDash.visible = false;
    const rotationInv = new T.Quaternion(), offsetEye = V();
    const handShutter = driverShutterPass(T, renderer, cam, updateCar, u);
    const drawCockpit = makeBladeBlur(T, renderer, room, cam, cockpit, u);
    const updateMeter = makeMeter(), flushFilm = buildGlassFilm();
    const drawBonnet = makeBonnet(T, renderer, cam, wc, u, cockpit);
    const screenMaterial = new T.ShaderMaterial({ uniforms: u, depthWrite: false, depthTest: false, vertexShader: `
varying vec2 v;void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: FX_SHADER });
    piece(fx, new T.PlaneGeometry(2, 2), screenMaterial);
    const captureLens = finishLens(T, w, h, renderer, eyeQuad, u);
    function applyLens(values) {
      const [shape, fringe, blur] = values.map((t) => t * 0.01);
      u.actionLens.value = shape;
      u.fringe.value = fringe;
      u.softEdge.value = blur;
      setDriveFocal(0, true);
    }
    function setDriveFocal(kmh, force = false) {
      const focal = window.pioneer.focus ? 79 : inspectMirror < 0 ? 45 : inspectMirror > 0 ? 62 : focalAtSpeed(previewKmh ?? kmh);
      if (!force && activeFocal === focal) return;
      activeFocal = focal;
      applyDriveProjection(focal);
    }
    function applyDriveProjection(focal) {
      const shape = u.actionLens.value, center = mix(0.98, 0.998 * 1.06 / Math.tan(1.06), shape);
      cam.fov = wc.fov = 360 / PI * Math.atan(Math.tan(PI / 6) * (17.5 / focal) * 0.98 * (1 - 0.134 * shape) / center * u.sensorCrop.value.y);
      cam.updateProjectionMatrix();
      wc.updateProjectionMatrix();
    }
    applyLens(lensDefaults);
    if (!handheld) sizeDrive(w, h);
