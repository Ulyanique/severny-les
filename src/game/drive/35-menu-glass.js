// @module: стеклянный фон меню из живого кадра (первую строку build.mjs срезает; исходник — legacy v93)
    function createMenuGlass(T2, renderer2, canvas) {
      const camera = new T2.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const half = () => new T2.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false, type: T2.HalfFloatType });
      const near = half(), far = half();
      const U = {
        shot: { value: null },
        small: { value: near.texture },
        blurred: { value: far.texture },
        inside: { value: cockpit.texture },
        shape: u.actionLens,
        lightMeter: u.lightMeter,
        glows: u.glows,
        sensorCrop: u.sensorCrop,
        ...!phoneLayout ? { wetSource: u.wetSource, wetSpectrum: u.wetSpectrum } : {},
        film: u.film,
        eyePos: u.eyePos,
        localBeam: u.localBeam,
        pixel: { value: new T2.Vector2() },
        amount: { value: 1 }
      };
      const plane = new T2.PlaneGeometry(2, 2);
      function pass(fragmentShader) {
        const scene = new T2.Scene();
        const material = new T2.ShaderMaterial({
          depthWrite: false,
          depthTest: false,
          uniforms: U,
          vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
          fragmentShader: "varying vec2 v;uniform sampler2D shot,small,blurred;uniform vec2 pixel;uniform float amount;\n" + fragmentShader
        });
        const quad = new T2.Mesh(plane, material);
        quad.frustumCulled = false;
        scene.add(quad);
        return scene;
      }
      const down = pass(`__GLSL_35_MENU_GLASS_FRAG__`);
      const lens = pass(`__GLSL_35_MENU_GLASS_FRAG_46_1__`);
      const optics2 = `__GLSL_OPTICS2__`;
      const screen = pass(optics2 + `
 ${paneLightGLSL}__GLSL_35_MENU_GLASS_FRAG_1__${cos(paneTilt)},S=${sin(paneTilt)};
     float reach=(${paneZ}__GLSL_35_MENU_GLASS_FRAG_2__${phoneLayout ? `         for(int i=0;i<6;i++){
           if(glows[i].w<=0.)continue;
           vec2 d=(p-glows[i].xy)*vec2(1.77778,1.)*sensorCrop;
           if(dot(d,d)>.7)continue;
           vec3 l=texelFetch(lightMeter,ivec2(i,0),0).rgb;
           vec3 src=l/(.19+max(l.r,max(l.g,l.b)));
           vec2 k=n*2.7-d*1.35;
           float hit=dot(k,k);
           float arc=clamp(dot(normalize(n+vec2(0.,-.001)),normalize(d+vec2(.006,-.03))),0.,1.);
           beadColor+=src*(1.55*exp(-hit/.028)+.53*edge*pow(arc,9.))/(1.+3.*dot(d,d));
         }
` : `         vec3 glint=wetLight(wp,dir,-n,vec3(0.),bead,0.,0.);
         beadColor+=1.1*glint/(.57+glint);
`}__GLSL_35_MENU_GLASS_FRAG_3__`);
      return function menuGlass(seconds, focus = 1) {
        if (!(focus > 0)) return;
        const W = canvas.width, H = canvas.height;
        if (!U.shot.value || W !== U.shot.value.image.width || H !== U.shot.value.image.height) {
          U.shot.value?.dispose();
          U.shot.value = new T2.FramebufferTexture(W, H);
          U.shot.value.magFilter = U.shot.value.minFilter = T2.LinearFilter;
          U.pixel.value.set(1 / W, 1 / H);
          near.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
          far.setSize(Math.ceil(W / 4), Math.ceil(H / 4));
        }
        U.amount.value = Math.min(1, focus);
        renderer2.copyFramebufferToTexture(U.shot.value);
        try {
          renderer2.setRenderTarget(near);
          renderer2.render(down, camera);
          renderer2.setRenderTarget(far);
          renderer2.render(lens, camera);
          renderer2.setRenderTarget(null);
          renderer2.render(screen, camera);
        } finally {
          if (renderer2.getRenderTarget()) renderer2.setRenderTarget(null);
        }
      };
    }
