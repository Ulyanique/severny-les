
uniform sampler2D bladeWater;
uniform vec3 wipeState;
float rubberWet(float side,float radius,float contact,float cycle,vec2 span) {
  if(cycle<0.)return .25;
  float pair=wipeState.z;
  if(contact>cycle) {
    contact=max(contact,