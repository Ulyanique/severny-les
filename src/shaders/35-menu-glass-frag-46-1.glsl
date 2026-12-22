
 uniform vec2 sensorCrop;
 void main(){
   vec3 c=texture2D(small,v).rgb;
   vec2 axis=vec2(1.,0.);
   for(int j=0;j<45;j++){
     float r=sqrt((float(j)+.5)/45.);
     c+=texture2D(small,v+axis*r*amount*vec2(.0082,.01458)/sensorCrop).rgb;
     axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
   }
   c=sqrt(c/46.);
   gl_FragColor=vec4(c/(1.+max(c-.7,0.)*.78),1.);
 }