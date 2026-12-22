);
  // Slope is the gradient of the wet height map. Each meniscus bends
  // a slightly different ray. Small fixed beads carry their own gradients.
  vec2 deflect=slope*(1.55-.71*moist.b)+fine.xy*(1.-liquid)*.76;
  vec3 bent=normalize(ray+vec3(deflect.x,0.,0.)+upPane*deflect.y);
  vec3 shine=vec3(0.);
  for(int j=0;j<3;j++){
    if(wetSource[j].w<=0.)continue;
    vec3 toLamp=wetSource[j].xyz-point;
    vec3 L=toLamp*inversesqrt(max(.01,dot(toLamp,toLamp)));
    float incidence=smoothstep(.035,.65,dot(normal,L));
    float front=clamp(dot(ray,L),0.,1.);
    float wing=front*front;
    float align=max(0.,1.-dot(bent,L));
    float spot=1./(1.+126.*align);
    float off=max(0.,1.-front);
    float spread=1./(1.+8.*off);
    // The unresolved beads still have a bright crescent facing the lamp.
    vec2 side=vec2(L.x-ray.x,dot(upPane,L-ray));
    float arc=clamp(.5+dot(fine.xy,side)*inversesqrt(.005+dot(side,side)),0.,1.);
    float fleck=fine.z*(1.-liquid)*(.36+.87*arc*arc)*spread;
    float glint=fleck+bead*(.025*wing+.125*spread+1.25*spot*spot+.32*edge*spot);
    shine+=wetSpectrum[j].rgb*wetSource[j].w*(incidence*wing)*(glint+veil*spread);
  }
  return shine;
}
