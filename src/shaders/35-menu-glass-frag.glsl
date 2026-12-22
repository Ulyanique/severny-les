
 vec3 light(vec2 o){
   vec3 c=texture2D(shot,v+o*pixel).rgb;
   float peak=max(c.r,max(c.g,c.b));
   return c*c*(1.+8.*smoothstep(.72,1.,peak)*smoothstep(.85,1.,peak));
 }
 void main(){
   gl_FragColor=vec4((light(vec2(-1,-1))+light(vec2(1,-1))+light(vec2(-1,1))+light(vec2(1,1)))*.25,1.);
 }