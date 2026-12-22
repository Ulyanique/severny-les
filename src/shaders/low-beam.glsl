
 uniform highp sampler2D beamMap;
 float lampPair(vec3 d){
   float f=dot(aim,d);
   if(f<=.35)return 0.;
   float inv=1./max(1.7,f-.96);
   float x=dot(cross(aim,beamUp),d);
   float y=(dot(beamUp,d)+.19)*inv+.64;
   vec2 left=vec2(.5+((x+.67)*inv+.035)/2.6,y);
   vec2 right=vec2(.5+((x-.67)*inv-.057)/2.6,y-.002);
   float power=.49*textureLod(beamMap,left,0.).r+.51*textureLod(beamMap,right,0.).r;
   return power*smoothstep(.35,2.4,f);
 }
