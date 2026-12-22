
uniform vec4 lamps[6];
uniform float skyGlow,clearing;
vec3 winterLightingParts(vec3 p,vec3 n,float beamThrough,float air,out float directBeam) {
 vec3 d=p-car;

 float d2=max(dot(d,d),0.01);
 vec3 front=-d*inversesqrt(d2);
 float nd=clamp(dot(n,front),0.,1.);
 float head=lampPair(d);
 head*=beamThrough*min(1.3,350./d2)*mix(min(1.33,nd*11.),.876,air);
 if(head>.001) head*=headShadow(p,n);
 directBeam=head;
 vec3 light=head*vec3(1.,.84,.706);
 for(int i=0;i<6;i++) {
   vec4 L=lamps[i];
   if(L.w<0.)continue;
   vec3 v=L.xyz-p;
   float rad=dot(v,v)+.1;
   if(rad>=1250.)continue;
   float inv=inversesqrt(rad);
   float vis=mix(clamp(dot(v*inv,n),.0,1.),.92,air);
   float cone=smoothstep(-.05,.8,v.y*inv);
   float k=(.35+.65*cone)*vis*60./(rad+5.)*(1.-smoothstep(230.,1250.,rad));
   if(k>.001) k*=lampShadow(i,p,n);
   light+=k*lampSurfaceColor(L.w);
 }
 