
float transmittance(float meters){
  return exp(-meters*(.014+.005*skyGlow+.000053*meters))*
     (1.-smoothstep(.765*fogLimit,fogLimit,meters));
}
vec3 fogAtLamp(int i,vec3 r,float endT){
 vec4 lamp=lamps[i];
 if(lamp.w<0. || (unshadowedMist && cachedRay[i].w<=0.))return vec3(0.);
 vec3 rel=unshadowedMist?cachedRay[i].xyz:lamp.xyz-cameraPosition;
 float along=dot(rel,r);
 const float radius=13.;
 if(along+radius<0. || along-radius>endT)return vec3(0.);
 vec3 h=rel-r*along;
 float h2=dot(h,h),dist=length(rel);
 if(h2>=radius*radius || dist>=fogLimit+(fogLimit>100.?