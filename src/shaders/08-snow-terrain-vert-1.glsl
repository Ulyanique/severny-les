
   attribute vec4 initial,transport,shape,mixing;
   varying vec2 offset;
   varying vec4 layers;
   void main(){
     float tau=mod(windTime+initial.w,initial.z);
     float phase=tau/initial.z;
     float eddy=transport.w;
     float life=smoothstep(.00,.155,phase)*(1.-smoothstep(.59,1.,phase));
     // Parcels pick up speed off the bank, spiral, then spread and settle.
     float age=tau-.18*(1.-exp(-tau*5.56));
     float wave=2.66*tau+eddy+.28*sin(1.5*windTime+initial.y*.17);
     float wind=age*(1.+.065*sin(.85*windTime+.22*initial.y));
     float x=initial.x+transport.x*wind+transport.z*age*age*.58
           +.33*(sin(wave)-sin(eddy))+.087*sin(mixing.x+6.*tau)*life;
     float src=initial.y;
     