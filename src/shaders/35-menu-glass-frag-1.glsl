
 uniform sampler2D inside,film;
 uniform mat4 localBeam;
 uniform vec3 eyePos;
 void main(){
   vec3 b=texture2D(blurred,v).rgb;
   vec2 p=sensor(v);
   for(int i=0;i<6;i++){
     if(glows[i].w<=0.)continue;
     vec2 d=(p-glows[i].xy)*vec2(1.777778,1.)*sensorCrop;
     float x=length(d)/(.019*max(.1,amount));
     if(x<1.6){
       vec3 l=texelFetch(lightMeter,ivec2(i,0),0).rgb;
       float aperture=1.-smoothstep(.78,1.13,x);
       vec3 power=l/(.35+max(l.r,max(l.g,l.b)));
       b+=power*(.23*aperture+.09*exp(-48.*(x-.89)*(x-.89)))*(1.-b);
     }
   }
   // Refocus on the *live* film on the physical pane. One solver supplies
   // every impact, melting flake, bead and rising trail to both lenses.
   vec3 base=texture2D(shot,v).rgb;
   float interior=texture2D(inside,p).a;
   vec3 graded=b*vec3(.98,1.,1.05)+vec3(.003,.007,.012);
   float weight=.84-.44*interior;
   vec3 color=mix(base,graded,smoothstep(.0,.86,amount)*weight);
   if(interior<.995){
     vec3 dir=normalize((localBeam*vec4(p*2.-1.,1.,1.)).xyz);
     const float C=