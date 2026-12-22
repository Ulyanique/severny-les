+extra||life<.0005){
       gl_Position=vec4(3.,3.,1.,1.);layers=vec4(0.);offset=vec2(0.);return;
     }
     float lift=shape.z*sin(3.14159265*phase)*(.77+.27*cos(wave*1.41));
     float h=.025+lift+.043*life*sin(5.7*tau+mixing.x);
     // A shallow vertical gust catches the faster particles. Older snow
     // loses speed to neighbouring air and its edges diffuse.
     vec4 row=snowPath(s);
     vec2 tangent=normalize(vec2(transport.x+1.1*cos(wave)+transport.z*age+
               transport.y*row.w+mixing.z,transport.y));
     vec2 normal=vec2(-tangent.y,tangent.x);
     float stretch=.72+.68*phase;
     vec2 pos=vec2(row.x+x,s)+tangent*position.x*shape.y*stretch+
                                      normal*position.y*shape.x*(.78+1.20*phase);
     offset=position.xy;
     float spread=(.062+.057*phase)*mixing.y;
     vec4 delta=(vec4(.04,.14,.27,.43)-h)/spread;
     float feed=life*shape.w*(1.-smoothstep(