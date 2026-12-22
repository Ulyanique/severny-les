
uniform sampler2D sweepLeft,sweepRight;
uniform vec4 sweepBoxL,sweepBoxR;
uniform vec2 sweepExposure;
uniform mat4 sweepProjection;
vec4 integrateWiper(sampler2D layer,vec4 rect,vec2 pivot,float angle,vec2 uv,vec2 glass){
  // Padded current bounds only. Do not fetch any glass or body colour.
  if(rect.z<=0.||any(lessThan(uv,rect.xy-vec2(.029,.049)))||
     any(greaterThan(uv,rect.xy+rect.zw+vec2(.029,.049))))return vec4(0.);
  vec2 rel=glass-pivot;
  if(dot(rel,rel)>