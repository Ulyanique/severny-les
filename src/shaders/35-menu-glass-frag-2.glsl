+S*(eyePos.y-.943)-C*(eyePos.z+1.077))/min(-.05,C*dir.z-S*dir.y);
     vec3 wp=eyePos+dir*reach;
     vec2 surface=vec2(wp.x,C*(wp.y-.943)+S*(wp.z+1.077));
     vec2 local=(surface+vec2(.5,.041))/vec2(1.656,.621);
     if(surface.x>-.474&&surface.x<1.135&&surface.y>-.018&&surface.y<.545){
       vec4 bead=texture2D(film,local);
       vec2 eps=1./vec2(2304.,864.);
       vec2 n=vec2(texture2D(film,local+vec2(eps.x,0.)).r-texture2D(film,local-vec2(eps.x,0.)).r,
                   texture2D(film,local+vec2(0.,eps.y)).r-texture2D(film,local-vec2(0.,eps.y)).r);
       float coverage=clamp(bead.g+bead.b+.44*bead.a+1.3*length(n),0.,1.);
       if(coverage>.001){
         vec2 ray=clamp(v*.63+vec2(.185,.16)+n*vec2(.72,1.14)/sensorCrop,vec2(.002),vec2(.998));
         vec3 bent=sqrt(texture2D(small,ray).rgb);
         vec3 tint=mix(vec3(.64,.74,.87),b+.45,.62);
         float edge=clamp(length(n)*2.1,0.,1.);
         vec3 beadColor=mix(base,bent,.45)*(1.-.58*edge);
         beadColor+=tint*(.13*bead.b+.075*bead.a+.59*max(-n.y,0.)+.09*edge);
