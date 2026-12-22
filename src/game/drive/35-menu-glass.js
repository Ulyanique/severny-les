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
      const down = pass(`
 vec3 light(vec2 o){
   vec3 c=texture2D(shot,v+o*pixel).rgb;
   float peak=max(c.r,max(c.g,c.b));
   return c*c*(1.+8.*smoothstep(.72,1.,peak)*smoothstep(.85,1.,peak));
 }
 void main(){
   gl_FragColor=vec4((light(vec2(-1,-1))+light(vec2(1,-1))+light(vec2(-1,1))+light(vec2(1,1)))*.25,1.);
 }`);
      const lens = pass(`
 uniform vec2 sensorCrop;
 void main(){
   vec3 c=texture2D(small,v).rgb;
   vec2 axis=vec2(1.,0.);
   for(int j=0;j<45;j++){
     float r=sqrt((float(j)+.5)/45.);
     c+=texture2D(small,v+axis*r*amount*vec2(.0082,.01458)/sensorCrop).rgb;
     axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
   }
   c=sqrt(c/46.);
   gl_FragColor=vec4(c/(1.+max(c-.7,0.)*.78),1.);
 }`);
      const optics2 = `
 uniform vec4 glows[6];
 uniform sampler2D lightMeter;
 uniform float shape;
 uniform vec2 sensorCrop;
 vec2 sensor(vec2 v){
   vec2 d=v-.5,plane=d*sensorCrop,p=plane*vec2(1.777778,1.);
   float theta=max(.0001,1.06*length(p)/1.01986);
   float f=.998*(1.06/tan(1.06))*tan(theta)/theta;
   return .5+d*mix(1.+.04*(dot(plane,plane)-.5),f,shape);
 }`;
      const screen = pass(optics2 + `
 ${paneLightGLSL}
 uniform sampler2D inside,film;
 uniform mat4 localBeam;
 uniform vec3 eyePos;
 void main(){
   vec3 b=texture2D(blurred,v).rgb;
   vec2 p=sensor(v);
   for(int i=0;i<6;i++){
     if(glows[i].w<=0.)continue;
     vec2 d=(p-glows[i].xy)*vec2(1.777778,1.)*sensorCrop;
     float x=length(d)/(.019*max(.1,amount));
     if(x<1.6){
       vec3 l=texelFetch(lightMeter,ivec2(i,0),0).rgb;
       float aperture=1.-smoothstep(.78,1.13,x);
       vec3 power=l/(.35+max(l.r,max(l.g,l.b)));
       b+=power*(.23*aperture+.09*exp(-48.*(x-.89)*(x-.89)))*(1.-b);
     }
   }
   // Refocus on the *live* film on the physical pane. One solver supplies
   // every impact, melting flake, bead and rising trail to both lenses.
   vec3 base=texture2D(shot,v).rgb;
   float interior=texture2D(inside,p).a;
   vec3 graded=b*vec3(.98,1.,1.05)+vec3(.003,.007,.012);
   float weight=.84-.44*interior;
   vec3 color=mix(base,graded,smoothstep(.0,.86,amount)*weight);
   if(interior<.995){
     vec3 dir=normalize((localBeam*vec4(p*2.-1.,1.,1.)).xyz);
     const float C=${cos(paneTilt)},S=${sin(paneTilt)};
     float reach=(${paneZ}+S*(eyePos.y-.943)-C*(eyePos.z+1.077))/min(-.05,C*dir.z-S*dir.y);
     vec3 wp=eyePos+dir*reach;
     vec2 surface=vec2(wp.x,C*(wp.y-.943)+S*(wp.z+1.077));
     vec2 local=(surface+vec2(.5,.041))/vec2(1.656,.621);
     if(surface.x>-.474&&surface.x<1.135&&surface.y>-.018&&surface.y<.545){
       vec4 bead=texture2D(film,local);
       vec2 eps=1./vec2(2304.,864.);
       vec2 n=vec2(texture2D(film,local+vec2(eps.x,0.)).r-texture2D(film,local-vec2(eps.x,0.)).r,
                   texture2D(film,local+vec2(0.,eps.y)).r-texture2D(film,local-vec2(0.,eps.y)).r);
       float coverage=clamp(bead.g+bead.b+.44*bead.a+1.3*length(n),0.,1.);
       if(coverage>.001){
         vec2 ray=clamp(v*.63+vec2(.185,.16)+n*vec2(.72,1.14)/sensorCrop,vec2(.002),vec2(.998));
         vec3 bent=sqrt(texture2D(small,ray).rgb);
         vec3 tint=mix(vec3(.64,.74,.87),b+.45,.62);
         float edge=clamp(length(n)*2.1,0.,1.);
         vec3 beadColor=mix(base,bent,.45)*(1.-.58*edge);
         beadColor+=tint*(.13*bead.b+.075*bead.a+.59*max(-n.y,0.)+.09*edge);
${phoneLayout ? `         for(int i=0;i<6;i++){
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
`}         color=mix(color,beadColor,coverage*(1.-interior)*amount);
       }
     }
   }
   gl_FragColor=vec4(color,1.);
 }`);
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
