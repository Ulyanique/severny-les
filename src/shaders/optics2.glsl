
 uniform vec4 glows[6];
 uniform sampler2D lightMeter;
 uniform float shape;
 uniform vec2 sensorCrop;
 vec2 sensor(vec2 v){
   vec2 d=v-.5,plane=d*sensorCrop,p=plane*vec2(1.777778,1.);
   float theta=max(.0001,1.06*length(p)/1.01986);
   float f=.998*(1.06/tan(1.06))*tan(theta)/theta;
   return .5+d*mix(1.+.04*(dot(plane,plane)-.5),f,shape);
 }