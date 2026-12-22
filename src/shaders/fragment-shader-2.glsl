
    float snowBand(float d,float w,float feather) {
      return 1.-smoothstep(w-feather,w+feather,abs(d));
    }
    void main(){
      vec3 P=vSnowPosition;
      vec3 N=normalize(vSnowNormal);
      // Tiny shared rear capture. Keep the actual banks, tyre tracks,
      // lit snow and silhouettes. Skip frost sparkle and the blowing powder.
      if(fogLimit<50.){
        float rut=1.-smoothstep(.10,.34,abs(abs(vRoadData.x-vRoadData.z)-.783));
        vec3 base=vec3(.82,.84,.86)*(1.-.18*rut)*(1.-.6*smoothstep(1.,6.,vRoadData.y-vGlade));
        vec3 lit=winterLight(P,N)*base;
        gl_FragColor=vec4(winterFog(lit,P),1.);
        #include <colorspace_fragment>
        return;
      }
      vec2 uv=vec2(vRoadData.x,-P.z);
      float shoulder=vRoadData.y;
      float bank=smoothstep(-.28,.36,shoulder);
      float foot=1.-smoothstep(.0,.91,abs(shoulder-.29));
      float forest=smoothstep(1.22,5.1,shoulder-vGlade);
      vec2 worldUV=P.xz+vec2(.36,-.5)*P.y;
      vec4 crust=texture2D(snowGrain,worldUV*.1421)-.5;
      vec4 fine=texture2D(snowGrain,worldUV*.654)-.5;
      vec4 lumps=texture2D(snowGrain,worldUV*.0347)-.5;
      vec4 scuff=texture2D(snowGrain,uv*vec2(.42,.027))-.5;
      vec4 scrape=texture2D(snowGrain,vec2(uv.x+.14*lumps.b,uv.y)*vec2(.137,.0083))-.5;
      float distortion=crust.b*.073+fine.b*.031+lumps.b*.075;
      float x=uv.x+distortion;
      float car1=abs(x-vRoadData.z)-.783;
      float car2=abs(x-vRoadData.w)-.803;
      float car3=abs(x-vWear.x)-.764;
      float fade=1.-bank;
      float granular=crust.b*.5+scuff.b*.46+fine.a*.14;
      float ws=max(.001,fwidth(car1));
      float rw=.135+granular*.123;
      float rut=snowBand(car1,rw,.054+ws);
      float tire2=snowBand(car2,.139,.068+ws);
      float tire3=snowBand(car3,.156,.085+ws);
      float trench=snowBand(car1,.30,.191+ws);
      float oldRuts=tire2*(.72+crust.b)+tire3*(.64+lumps.b*.75);
      float pressure=clamp((rut*vWear.y+.29*trench+.74*oldRuts)*fade,0.,1.);
      float fray=snowBand(abs(car1)-.183,.022,.018+ws)*fade;
      float slush=smoothstep(.03,.31,granular+.047)*(.56+crust.a*.7);
      float treadPhase=uv.y*8.15+abs(car1)*5.75+scuff.b*.63;
      float tread=(1.-smoothstep(.14,.34,abs(fract(treadPhase)-.5)))
                  *(1.-smoothstep(.22,.62,fwidth(treadPhase)));
      float grating=pressure*scuff.b*.26+fade*(scuff.b*.201+scrape.b*.185);
      float dirty=pressure*(.26+granular*.35+lumps.b*.39+slush*.20+.07*tread)
                 +.092*fray+grating+.094*fade;
      dirty+=fade*(.12*crust.b+.067*fine.a+.086*lumps.b);
      vec3 base=vec3(.82,.84,.86)*mix(vec3(1.),vec3(.47,.409,.362),clamp(dirty*1.57,0.,1.));
      float woodsAO=forest*(.19+.23*lumps.b+.075*crust.b);
      float groundAO=foot*(.13+.21*crust.b-.12*scuff.b);
      float powderTone=1.+(.072+.094*bank)*crust.b+.15*lumps.b+.085*fine.b;
      float slopeAO=1.-.33*clamp(1.-N.y,0.,1.);
      base*=powderTone*slopeAO*(1.-woodsAO-groundAO);
      vec2 roughness=(.088+.23*foot+.043*forest)*crust.rg+
                     (.082+.093*foot)*fine.rg+.085*lumps.rg;
      roughness.x+=fade*scuff.r*(.085+.15*pressure);
      // The grid widens past the bank. Reduce the influence of long,
      // thin triangles on grazing headlights without changing tyre contact.
      float crest=smoothstep(.59,1.31,shoulder);
      float verge=smoothstep(-.36,.1,shoulder);
      vec3 broad=normalize(vec3(-sign(vRoadData.x)*.50*(1.-crest),1.,0.));
      vec3 slope=mix(N,broad,verge*mix(.79,.90,crest));
      roughness*=1.-.56*verge;
      vec3 normalSnow=normalize(slope+vec3(roughness.x,0.,roughness.y));
      float scatter=.24*verge*(1.-smoothstep(1.3,3.8,shoulder));
      vec3 lit=winterIncident(P,normalSnow,beamTransmission,scatter)*base;
      float openSnow=smoothstep(2.,21.,vGlade)*smoothstep(.4,5.,shoulder)*(1.-.88*forest);
      lit+=base*vec3(.014,.020,.030)*openSnow*max(normalSnow.y,0.);
      // Smooth ice in ruts only catches a lamp at grazing incidence.
      vec3 eye=normalize(cameraPosition-P);
      float shine=0.;
      for(int i=0;i<6;i++) {
        vec3 l=lamps[i].xyz-P;
        float len2=max(dot(l,l),.01);
        if(len2>=1250.)continue;
        vec3 h=normalize(eye+l*inversesqrt(len2));
        float angle=max(dot(normalSnow,h),0.);
        shine+=pow(angle,62.)*min(1.,132./len2)*(1.-smoothstep(230.,1250.,len2));
      }
      float micro=smoothstep(.32,.498,fine.a)*smoothstep(.10,.36,crust.b);
      lit*=1.+(.042+.28*pressure)*shine+micro*.33;
      