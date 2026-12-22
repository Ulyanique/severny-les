
 varying vec3 P,N,L;
 varying float frontPanel;
 void main(){
   vec3 n=normalize(N);
   float beam;
   vec3 irradiance=winterLightingParts(P,n,1.,0.,beam)+vec3(.007,.009,.014);
   vec2 xy=L.xy;
   float f=max(.0001,.55*max(fwidth(xy.x),fwidth(xy.y)));
   float d=abs(xy.x+1.01*abs(xy.y)-.19)-.18;
   float aa=max(.0001,.55*fwidth(d));
   float arrow=1.-smoothstep(-aa,aa,d);
   vec3 steel=vec3(.255,.274,.29);
   vec3 shade=steel*irradiance;
   if(frontPanel>.5){
     // The printed film points right in local space. The instance sign
     // reverses the print on a left bend without reversing the normals.
     vec3 ink=mix(vec3(.63,.006,.003),vec3(.83,.86,.89),arrow);
     vec3 toCar=normalize(car-P),offset=toCar-normalize(cameraPosition-P);
     float alignment=smoothstep(.22,.85,dot(n,toCar))/(1.+110.*dot(offset,offset));
     float cells=1.+.10*cos(870.*xy.x)*cos(870.*xy.y)*(1.-smoothstep(.001,.005,f));
     float reflex=alignment*cells*beam/(.005+beam);
     vec3 retro=mix(vec3(1.13,.007,.003),vec3(2.44,2.21,1.95),arrow);
     shade=ink*irradiance+retro*reflex;
     float bolt=length(vec2(abs(xy.x)-.48,xy.y));
     float screw=1.-smoothstep(.012-f,.012+f,bolt);
     shade=mix(shade,steel*irradiance,screw*(1.-smoothstep(.008,.025,f)));
   }
   float crust=.46+.005*sin(45.*xy.x)+.003*cos(92.*xy.x);
   float snow=smoothstep(crust-.004,crust+.006,xy.y);
   gl_FragColor=vec4(winterFog(mix(shade,vec3(.78,.82,.86)*irradiance,snow),P),1.);
 }