
   }
   if(dot(slush,vec4(1.))>.001){
     float lensEdge=clamp(1.6*length(flow),0.,1.);
     float spark=max(0.,-.94*flow.y+.22*flow.x);
     vec3 bounce=sceneRead(tex,clamp(vec2(uv.x+.026*flow.x,.427+.042*flow.y),vec2(.002),vec2(.998))).rgb;
     bounce=min(vec3(.48),bounce);
     float water=slush.g+.33*slush.a;
     outside*=1.-.093*water-.31*lensEdge-.125*max(0.,flow.y);
     // The lower meniscus picks up a narrow reflection of the illuminated
     // snow beneath the car. A dark treeline should not swallow the trail.
     vec2 groundUV=vec2(.5+.18*(uv.x-.5)+.047*flow.x,.423+.028*flow.y);
     vec3 under=min(vec3(.48),sceneRead(tex,groundUV).rgb);
     vec3 glint=mix(bounce,under,windshield?.23:.77)+.71*slushTint;
     float trace=slush.a*(.46+.33*valueNoise(glass*231.)+.48*lensEdge);
     outside+=glint*(.48*spark+.118*trace+.029*water+.052*slush.g*lensEdge)
               *(1.-.86*slush.b);
     // From the cabin the wet core is backlit. Let the moving scene show
     // through its irregular depth, with weak reflected light on wet grains.
     float transmission=mix(1.,exp(-1.34*slush.b),.5);
     vec3 incident=.76*slushTint+.24*bounce;
     vec3 scatter=incident/(1.+8.*dot(incident,vec3(.24,.65,.11)));
     vec3 crystal=scatter*(.105+.078*(1.-slush.b)+.26*spark);
     outside=mix(crystal,outside,transmission);
   }
   if(windshield&&peek<.5){
     