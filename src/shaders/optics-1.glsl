){
 vec2 aspect=vec2(1.777778,1.)*sensorCrop;
 vec3 result=vec3(0.);
 for(int i=0;i<6;i++) {
   vec4 lamp=glows[i];
   if(lamp.w==0.)continue;
   vec3 meter=texelFetch(lightMeter,ivec2(i,0),0).rgb;
   float energy=dot(meter,vec3(.22,.69,.09));
   if(energy<.00005)continue;
   vec2 axis=(lamp.xy-.5)*aspect;
   vec2 p=(uv-lamp.xy)*aspect;
   float magnify=clamp(125.*lamp.z*sensorCrop.x,.28,1.35);
   float vis=magnify/(.75+.42*energy);
   float r=length(p);
   float core=1.38/(1.+r*r*8350.)+.056*exp(-r*13.);
   // A narrow diffraction streak, longer in the red wavelength band.
   float along=abs(p.x),across=abs(p.y+.017*p.x);
   vec3 streaks=exp(-along*vec3(8.5,10.5,13.))*
           (.65*exp(-across*480.)+.125*exp(-across*99.));
   float rays=abs(p.y*.642+p.x*.766);
   float rayB=abs(p.y*.642-p.x*.766);
   vec3 star=vec3(.36*(exp(-rays*545.)+exp(-rayB*545.))*exp(-r*24.));
   // Defocused internal reflection on the optical axis with slight
   // lateral chromatic aberration. The camera body rolls with this frame.
   vec2 q=(uv-.5)*aspect;
   vec3 ghost=vec3(length(q+axis*.46),length(q+axis*.48),length(q+axis*.50));
   vec3 ring=(ghost-.052)*69.;
   vec3 echo = vec3(length(q-axis*.34),length(q-axis*.36),length(q-axis*.38));
   vec3 inner = vec3(.018,.035,.038)*exp(-echo*echo*1180.);
   vec3 opticsGhost=vec3(.007,.021,.018)*exp(-ring*ring)+
               vec3(.006,.009,.012)*exp(-dot(q+axis*.91,q+axis*.91)*105.);
   vec2 refracted=p+grain*.015;
   float wet=(streak*2.7+.82*grit)/(1.+148.*dot(refracted,refracted));
   