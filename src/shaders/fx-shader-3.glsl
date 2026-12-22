
vec3 glassGrain(vec2 p,float frequency,float density){
 vec2 q=frequency*p;
 vec2 id=floor(q);float h=random2(id);
 vec2 a=(fract(q)-.5)+vec2(random2(id+6.),random2(id+2.))*.61-.305;
 a.y*=.82+random2(id+4.)*.52;
 float r=length(a)/(.078+.172*h);
 float aa=max(.12,fwidth(r)*.38);
 float m=(1.-smoothstep(1.-aa,1.+aa,r))*smoothstep(1.-density,1.02,h);
 return vec3(a*4.,1.)*m;
}
void main(){
 vec2 uv=v,screen=v-.5;
 vec2 optical=screen*sensorCrop;
 float rd=dot(optical,optical);
 // Inverse equidistant projection of the two synchronized perspective
 // cameras. Use physical image radius, not square-normalized uv distance.
 vec2 sensor=optical*vec2(1.7777778,1.);
 float r2=dot(sensor,sensor)/1.04012346;
 const float maxAngle=1.06;
 float theta=max(.0001,maxAngle*sqrt(r2));
 float factor=.998*(maxAngle/tan(maxAngle))*tan(theta)/theta;
 uv=.5+screen*mix(1.+.04*(rd-.5),factor,actionLens);
 vec4 interior=driverPixel(uv)*(1.-peek);
 vec3 outside=vec3(0.);
 float vel=0.;
 if(interior.a<.999){
   vec3 dir=normalize((localBeam*vec4(uv*2.-1.,1.,1.)).xyz);

   // Intersect the actual sloping contact plane of the wipers. Projecting
   // through the cockpit camera also pins water to the glass while looking around.
   const float C=