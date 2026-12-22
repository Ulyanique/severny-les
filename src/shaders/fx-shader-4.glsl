+S*(eyePos.y-.943)-C*(eyePos.z+1.077))/min(-.05,C*dir.z-S*dir.y);
   vec3 wp=eyePos+dir*reach;
   vec2 glass=vec2(wp.x,C*(wp.y-.943)+S*(wp.z+1.077));
   bool windshield=wp.x>-.474&&wp.x<1.135;
   if(windshield)interior=exposeWipers(interior,uv,glass);
   if(!windshield){
    float side=(dir.x<0.?-.49:1.13);
    vec3 pane=eyePos+dir*(side-eyePos.x)/dir.x;
    glass=vec2(-pane.z,pane.y-.935);
   }
   vec4 state=vec4(0.),marks=vec4(0.);
   vec2 slope=vec2(0.);
   float grad=valueNoise(glass*30.);
   float grit=0.;
   vec3 drops=vec3(0.);
   if(windshield){
     vec2 local=(glass+vec2(.5,.041))/vec2(1.656,.621);
     vec2 eps=vec2(1./2304.,1./864.);
     state=texture2D(film,local);
     float hx=texture2D(film,local-vec2(eps.x,0.)).r-texture2D(film,local+vec2(eps.x,0.)).r;
     float hy=texture2D(film,local-vec2(0.,eps.y)).r-texture2D(film,local+vec2(0.,eps.y)).r;
     slope=vec2(hx,hy);
     marks=wipeMarks(glass);
     float frost=max(smoothstep(.382,.503,glass.y+.027*(grad-.5)),max(
       1.-smoothstep(-.46,-.337,glass.x),smoothstep(.866,1.099,glass.x)));
     frost*=1.-marks.w*.76;
     grit=frost*(.093+.706*valueNoise(glass*263.)*grad);
     drops=glassGrain(glass,155.,.022+.37*frost);
   }else{
     float wet=dir.x<0.?sideWet.x:sideWet.y;
     drops=glassGrain(glass,46.,.019+.106*wet)+glassGrain(glass,137.,.056+.212*wet);
   }
   vec4 slush=vec4(0.);
   vec2 flow=vec2(0.);
   if(slushOn>.5&&peek<.5){
     vec2 grid=windshield?(glass+vec2(.5,.041))*(2304./1.656):
               (glass+vec2(.12,.06))*960.;
     vec2 span=windshield?vec2(2304.,864.):vec2(1152.,512.);
     if(all(greaterThan(grid,vec2(1.5)))&&all(lessThan(grid,span-1.5))){
       vec2 delta=1./vec2(2304.,1376.);
       vec2 atlasUV=(grid+(windshield?vec2(.0):vec2(dir.x<0.?0.:1152.,864.)))*delta;
       slush=texture2D(slushMap,atlasUV);
       if(dot(slush,vec4(1.))>.001){
         flow=vec2(texture2D(slushMap,atlasUV-vec2(delta.x,0.)).r-texture2D(slushMap,atlasUV+vec2(delta.x,0.)).r,
                   texture2D(slushMap,atlasUV-vec2(0.,delta.y)).r-texture2D(slushMap,atlasUV+vec2(0.,delta.y)).r);
         if(!windshield&&dir.x>0.)flow.x=-flow.x;
       }
     }
   }
   vec2 ripple=vec2(grad-.4,grad-.65);
   vec2 bent=slope*vec2(.018,.029)*(1.-state.b*.72)
        +flow*vec2(.023,.037)*(1.-slush.b*.73);
   vec2 refracted=uv+(1.-peek)*(.0055*drops.xy+.0013*grit*ripple+
                     bent+(.0012*marks.x+.0036*marks.y+.0042*marks.z)*ripple);

   float z=texture2D(depth,readUV(uv)).r;
   vec4 src=previous*vec4(uv*2.-1.,z*2.-1.,1.);
   vec2 dv=(src.xy/src.w*.5+.5-uv);
   vel=length(dv);dv*=min(1.,.049/max(.0001,vel));
   float jitter=random2((gl_FragCoord.xy+vec2(0.,directFinish*noiseOrigin))+tick*213.)-.5;
   vec3 smear=vec3(0.);
   for(int i=0;i<13;i++){
     float u=(float(i)-6.+jitter)/12.;
     smear+=sceneRead(tex,clamp(refracted+u*dv,vec2(.0002),vec2(.9998))).rgb;
   }
   smear/=13.;
   outside=overBody(smear,refracted);

   float streak=clamp(drops.z*.71-drops.y*.68,.0,1.3);
   float rim=clamp(length(slope)*1.81,0.,1.);
   float wetSpark=max(0.,-.89*slope.y+.28*slope.x);
   float filmGlint=wetSpark*.42+state.b*.076+.032*state.a+.052*marks.y+.043*marks.x;
