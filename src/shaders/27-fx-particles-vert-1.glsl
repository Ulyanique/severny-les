
 uniform vec4 lamps[6];
 varying vec2 coord;
 varying vec3 illumination;
 varying float alpha,kind,shift;
 // Approximate streamlines around a moving nose. The undisturbed
 // world positions stay independent of the camera and its orientation.
 vec3 bowFlow(vec3 rel,vec2 flow,vec2 right,float pressure){
   float along=dot(rel.xz,flow);
   float across=dot(rel.xz,right);
   float zone=smoothstep(-2.8,-.25,along)*(1.-smoothstep(.42,4.7,along));
   float influence=zone*pressure*exp(-.50*across*across-.69*(rel.y-.12)*(rel.y-.12));
   float up=.56+.12*abs(across);
   vec2 spread=right*(across*.79)+flow*.105;
   return vec3(spread.x,up,spread.y)*influence;
 }
 void main(){
  kind=seed.w;coord=uv-.5;shift=seed.y;vec3 q;float radius=0.;
  float x=seed.x,y=seed.y,z=seed.z;
  vec3 travel=vec3(0.);
  if(kind<1.5){
    float age=time-originTime.w;
    float life=kind<.5?.39+.17*z:.45+.24*y;
    if(launch.w<=0.||age<0.||age>=life){gl_Position=vec4(3.,3.,1.,1.);return;}
    // Light powder sheds its forward momentum sooner than the icy chips.
    float drag=kind<.5?4.7+y:1.75+1.85*(1.-z);
    float retained=exp(-drag*age);
    float flight=(1.-retained)/drag;
    q=originTime.xyz+launch.xyz*flight;
    q.y-=9.81*(age-flight)/drag;
    float clearance=q.y-snowBase(q.xz);
    if(clearance<=.01){gl_Position=vec4(3.,3.,1.,1.);return;}
    travel=launch.xyz*retained-carVelocity;
    travel.y-=9.81*flight;
    float f=age/life;
    float fade=smoothstep(.005,.056,age)*(1.-smoothstep(.37,1.,f))*smoothstep(.01,.18,clearance);
    if(kind<.5){
      radius=.135+.19*x+min(.58,age*(1.55+1.08*z));
      alpha=fade*(.135+.105*y)*launch.w;
    }else{
      radius=.010+.013*x+.036*pow(z,4.);
      alpha=fade*(.72+.24*y)*launch.w;
    }
  }else{
    // Pick a periodic image of a fixed flake. The camera only chooses
    // which cell to draw. It never advances the flake inside that cell.
    float fall=.62+.72*fract(71.11*z);
    float phase=11.*y+time*(.79+.44*z);
    bool nearFlake=kind>2.5;
    vec3 cell=nearFlake?vec3(21.,7.,23.):vec3(48.,13.,65.);
    q=vec3(x*cell.x+time*.384+.40*sin(phase),y*cell.y-time*fall,cell.z*z);
    q.x+=cell.x*floor((car.x-q.x+.5*cell.x)/cell.x);
    q.z+=cell.z*floor((car.z-q.z+(nearFlake?7.:16.))/cell.z);
    // Choose the vertical repeat above this flake's own patch of road.
    // Gravity stays vertical even as the vehicle crests a steep climb.
    float ground=snowBase(q.xz);
    q.y=ground+mod(q.y-ground,cell.y);
    vec3 drift=vec3(.384+.40*(.79+.44*z)*cos(phase),-fall,0.)-carVelocity;
    vec2 flow=-drift.xz/max(.01,length(drift.xz));
    vec2 right=vec2(-flow.y,flow.x);
    float pressure=smoothstep(1.7,22.,velocity)*(.70+.30*z);
    vec3 rel=q-car;
    vec3 warp=bowFlow(rel,flow,right,pressure);
    vec3 later=bowFlow(rel+drift*.008,flow,right,pressure);
    travel=drift+(later-warp)*125.;
    q+=warp;
    float forward=dot(q.xz-car.xz,aim.xz);
    float side=abs(dot(q.xz-car.xz,vec2(-aim.z,aim.x)));
    float clear=max(smoothstep(.35,1.08,forward),smoothstep(.93,1.4,side));
    clear=max(clear,1.-smoothstep(-3.9,-2.8,forward));
    radius=.009+.018*fract(z*879.);
    alpha=.46*smoothstep(.0,.6,q.y-ground)*(1.-smoothstep(27.,48.,length(q-car)))*clear;
    alpha*=1.-smoothstep(10.,16.,q.z-car.z);
    if(nearFlake) {
      radius*=.81;
      alpha*=.76*(1.-smoothstep(6.7,10.,abs(q.x-car.x)))*
         (1.-smoothstep(9.,15.7,car.z-q.z))*(1.-smoothstep(4.,6.8,q.z-car.z))*
         (1.-smoothstep(5.5,6.99,q.y-ground));
    }
  }
  vec3 ray=q-car;float head=max(0.,dot(normalize(ray),aim));
  illumination=vec3(.95,.83,.68)*(.19*pow(head,6.)+.81*lampPair(ray))*min(1.2,218./max(.1,dot(ray,ray)));
  for(int i=0;i<6;i++){
    if(lamps[i].w<0.)continue;
    vec3 l=lamps[i].xyz-q;
    vec3 tint=lamps[i].w>1.5?