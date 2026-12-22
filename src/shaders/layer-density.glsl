
 uniform sampler2D powderGrid;
 uniform float windOrigin,windCentre;
 varying vec3 driftSection;
 float driftHeight(float t){
   return driftSection.x+t*(driftSection.y+t*driftSection.z);
 }
 float suspension(vec2 xz,float height){
   vec4 layer=texture2D(powderGrid,vec2(.5+(xz.x-windCentre)/54.4,(-xz.y-windOrigin)/80.));
   vec4 h=(height-vec4(.04,.14,.27,.43))/vec4(.077,.086,.102,.115);
   return dot(layer,exp2(-1.29*h*h));
 }
