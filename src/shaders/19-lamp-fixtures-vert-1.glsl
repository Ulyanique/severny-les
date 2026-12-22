
 attribute vec2 detail;
 varying vec3 P,N,L;
 varying vec2 data;
 void main(){
   vec3 local=position;
   local.y+=detail.x*.59*position.x*smoothstep(.83,.959,position.y);
   vec3 n=normal;
   n.x-=detail.x*.59*n.y*step(.85,position.y);
   P=(instanceMatrix*vec4(local,1.)).xyz;
   N=mat3(instanceMatrix)*n;
   L=local;data=detail;
   gl_Position=projectionMatrix*viewMatrix*vec4(