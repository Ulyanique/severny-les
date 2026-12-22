
 uniform highp sampler2D centreline;
 vec4 snowPath(float s){
   int i=int(floor(s))+128;
   int n=textureSize(centreline,0).y*1024;
   int ia=(i+n)%n,ib=(ia+1)%n;
   vec4 a=texelFetch(centreline,ivec2(ia%1024,ia/1024),0);
   vec4 b=texelFetch(centreline,ivec2(ib%1024,ib/1024),0);
   return mix(a,b,fract(s));
 }
 float snowBase(vec2 xz){
   vec4 row=snowPath(-xz.y);
   float off=xz.x-row.x;
   if(abs(off)>8.)off=sign(off)*(8.+4.*tanh((abs(off)-8.)*.25));
   return row.y+row.z*off;
 }
