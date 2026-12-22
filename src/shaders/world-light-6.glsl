
vec3 winterFog(vec3 c,vec3 p) {
 vec3 ray=p-cameraPosition;
 float len=length(ray); vec3 r=ray/max(.001,len);
 float scatter=max(0.,dot(aim,r));
 vec3 haze=vec3(.028,.026,.023)*pow(scatter,34.)*(1.-exp(-len*.044));
 for(int i=0;i<6;i++)haze+=fogAtLamp(i,r,len);
 