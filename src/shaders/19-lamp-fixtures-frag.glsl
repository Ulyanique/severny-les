
 varying vec3 P,N,L;
 varying vec2 data;
 float grain(vec2 p){
   vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   k+=dot(k,k.yzx+33.33);
   return fract((k.x+k.y)*k.z);
 }
 void main(){
   vec3 n=normalize(N);
   vec2 xy=vec2(L.x*data.x,L.y);
   vec2 pixel=max(fwidth(xy),vec2(.0001));
   float slant=xy.y-.59*xy.x;
   float aa=max(.0004,.52*fwidth(slant));
   float band=1.-smoothstep(.15-aa,.15+aa,abs(slant-.643));
   float seed=data.y;
   float chip=grain(floor((L.xy+seed)*390.));
   float stain=sin(95.*L.x+seed*57.)*sin(74.*L.y+seed*31.);
   float soil=1.-smoothstep(.02,.35+seed*.12,L.y+stain*.052);
   vec3 plastic=mix(vec3(.57,.565,.528),vec3(.009,.010,.013),band);
   plastic*=.91+.08*seed+.11*(chip-.5)+.018*stain;
   plastic=mix(plastic,vec3(.24,.205,.168),soil*(.51+.16*chip));
   float cap=slant+.0028*stain+.003*chip;
   float snow=smoothstep(.968-.015*seed-aa,.969-.015*seed+aa,cap);
   snow=max(snow,1.-smoothstep(.011,.082,L.y+.022*stain+.036*chip));
   plastic=mix(plastic,vec3(.80,.82,.865),snow);
   float beam;
   vec3 irradiance=winterLightingParts(P,n,1.,0.,beam);
   vec3 shade=plastic*irradiance;
   // Antialias the finite width of the prismatic strip. The return is
   // illuminated only by the incident, shadow-tested headlight beam.
   if(L.z>.023&&L.y>.44&&L.y<.85){
     vec2 uv=xy-vec2(0.,.642);
     vec2 r=abs(uv)-vec2(.021,.088);
     float sd=length(max(r,vec2(0.)))+min(max(r.x,r.y),0.)-.006;
     float f=max(.0001,.55*max(pixel.x,pixel.y));
     float frame=1.-smoothstep(.005-f,.005+f,sd);
     float lens=1.-smoothstep(-f,f,sd);
     float ridge=exp(-abs(sd+.001)*790.);
     float cells=.5+.5*cos(uv.x*829.)*cos(uv.y*829.);
     float prism=mix(.89,.67+.42*cells,1.-smoothstep(.001,.006,f));
     vec3 toCar=normalize(car-P),toEye=normalize(cameraPosition-P);
     vec3 offset=toEye-toCar;
     float incidence=smoothstep(.30,.91,dot(n,toCar));
     float alignment=1./(1.+85.*dot(offset,offset));
     float returned=beam*alignment*incidence*prism*(.91+.09*seed);
     shade=mix(shade,vec3(.022,.019,.018)*irradiance,frame);
     vec3 substrate=vec3(.29,.006,.003)*irradiance;
     vec3 reflex=returned*vec3(7.7,.043,.009);
     shade=mix(shade,substrate+reflex+ridge*irradiance*.062,lens);
   }
   gl_FragColor=vec4(winterFog(shade,P),1.);
 }