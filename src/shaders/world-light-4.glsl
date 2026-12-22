.:0.))return vec3(0.);
 float span=sqrt(radius*radius-h2);
 float start=max(-along,-span),finish=min(span,endT-along);
 if(start>=finish)return vec3(0.);
 // Equiangular quadrature. Clipping the integration to the nearest
 // opaque surface leaves only the air between that surface and the eye.
 float b=sqrt(h2+.105);
 float lo=atan(start/b),hi=atan(finish/b);
 float integral=0.;
 int taps=fogSamples;
 for(int k=0;k<6;k++){
   if(k>=taps)break;
   float z=b*tan(mix(lo,hi,(float(k)+.5)/float(taps)));
   vec3 toLamp=h-z*r;
   float len2=dot(toLamp,toLamp);
   float inv=inversesqrt(len2+.01);
   float cone=smoothstep(-.12,.73,toLamp.y*inv);
   float phase=1./(1.13+.62*z*inv);
   float falloff=1.-smoothstep(20.,radius*radius,len2);
   // Mobile integrates the glow in air without projecting a pole shadow.
   // The road, car and boughs still sample the original surface shadows.
   float lit=1.;
   if(!unshadowedMist){
    vec3 pos=lamp.xyz-toLamp;
    vec4 q=lampClips[i]*vec4(pos,1.);
    if(q.w>.30 && max(abs(q.x),abs(q.y))<q.w){
     vec3 ndc=q.xyz/q.w;
     vec4 rect=lampTiles[i];
     vec2 uv=rect.xy+clamp(.5+.5*ndc.xy,vec2(.004),vec2(.996))*rect.zw;
     float visibility=texture(winterDepth,vec3(uv,ndc.z*.5+.4998));
     lit=mix(visibility,1.,smoothstep(.84,1.,max(abs(ndc.x),abs(ndc.y))));
    }
   }
   integral+=lit*falloff*phase*(.40+.87*cone);
 }
 vec3 p=lamp.xyz-h;
 float density=1.+.115*sin(dot(p,vec3(.71,.91,.31))-.55*airTime)
                   +.07*sin(dot(p,vec3(-1.3,1.08,.63))-.33*airTime);
 vec3 tint=lamp.w>1.5?