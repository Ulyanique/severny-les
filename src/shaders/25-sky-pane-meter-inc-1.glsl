
uniform vec4 wetSource[3];
uniform vec4 wetSpectrum[3];
vec3 wetLight(vec3 point,vec3 ray,vec2 slope,vec3 fine,vec4 moist,float trace,float frost){
  float edge=min(1.,length(slope)*2.65);
  float liquid=min(1.,moist.g+.58*moist.b+edge);
  float bead=min(1.,liquid+fine.z);
  float veil=.085*frost+.086*moist.a+.06*trace;
  if(bead+veil<.001)return vec3(0.);
  const vec3 upPane=vec3(0.,