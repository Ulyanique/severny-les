
 varying float beamTransmission;
 uniform vec3 car,aim;
 float underWind(vec3 p,float across){
   vec3 path=car-p;float d=length(path);
   driftSection=vec3(1.,0.,0.);
   if(d>66.||abs(across)>22.)return 1.;
   // Fit the height above the banked road over the first 22 m towards
   // the eye. The fragment loop reuses this curve for all twelve samples.
   vec3 delta=cameraPosition-p;
   float fraction=min(1.,22./max(.001,length(delta)));
   vec3 v=delta*fraction;
   float a=p.y-snowBase(p.xz);
   float b=p.y+.5*v.y-snowBase(p.xz+.5*v.xz);
   float c=p.y+v.y-snowBase(p.xz+v.xz);
   float bend=2.*(a-2.*b+c);
   driftSection=vec3(a,c-a-bend,bend);
   if(abs(across)>6.75||d>52.||dot(-path,aim)<2.||a>.59)return 1.;
   // Headlamps sit below the driver's eye. Sample their ray at the
   // corresponding distances along the same local terrain profile.
   float dy=car.y-cameraPosition.y;
   float shade=suspension(mix(p.xz,car.xz,.095),driftHeight(.095/fraction)+.095*dy)
        +.87*suspension(mix(p.xz,car.xz,.26),driftHeight(.26/fraction)+.26*dy)
        +.53*suspension(mix(p.xz,car.xz,.41),driftHeight(.41/fraction)+.41*dy);
   return exp(-.47*shade*smoothstep(3.5,7.,d));
 }
