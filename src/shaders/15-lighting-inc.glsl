
uniform vec4 wordCenter,wordAxis;
const vec3 wordHue=vec3(1.,.012,.024);
vec3 lightFromWords(vec3 p,vec3 n,float air){
  vec3 v=wordCenter.xyz-p;
  float x=dot(v,wordAxis.xyz);
  v-=wordAxis.xyz*clamp(x,-wordAxis.w,wordAxis.w);
  float d2=dot(v,v)+.16*x*x;
  float face=max(0.,dot(n,v)*inversesqrt(dot(v,v)+.09));
  float k=(1.-smoothstep(54.,236.,d2))*mix(.09+.91*face,.88,air);
  return wordHue*(wordCenter.w*k*16./(d2+6.5));
}
