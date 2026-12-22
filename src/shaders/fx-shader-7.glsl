
   }

 }
 vec3 rgb=outside*(1.-interior.a)+interior.rgb;
 // Photographic rolloff on direct lights, preserving detail below middle grey.
 rgb=max(vec3(.0),rgb);
 rgb=mix(rgb*.76,rgb,interior.a);
 rgb=(rgb*(1.73*rgb+.21))/(rgb*(1.87*rgb+.925)+.147);
 rgb*=(1.-.49*rd)*(1.-actionLens*.39*r2*r2);
 if(rallyFlash>0.){
   float glow=rallyFlash*(.11+.89*smoothstep(.018,.40,dot(screen,screen)));
   rgb*=vec3(1.,1.-.24*glow,1.-.27*glow);
   rgb+=vec3(.055,.0012,.0007)*glow;
 }
 // Soft asymmetric eyelids. The upper lid travels farther and both
 // sides taper towards the temples. No extra textures or full-screen pass.
 if(eyelids>0.){
   float edge=4.*screen.x*screen.x;
   float gap=1.-eyelids;
   float seam=.435-.058*edge+.016*screen.x;
   float upper=seam+gap*(.77-.315*edge*eyelids);
   float lower=seam-gap*(.63-.23*edge*eyelids);
   float softness=.115+.055*gap;
   float light=(1.-smoothstep(upper-softness,upper+softness,v.y))*
               smoothstep(lower-softness,lower+softness,v.y)*smoothstep(.0,.24,gap);
   rgb*=light*light*(1.-.33*eyelids);
 }
 gl_FragColor=vec4(rgb,1.);
 if(directFinish>.5){
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(random2((gl_FragCoord.xy+vec2(0.,directFinish*noiseOrigin))+floor(tick*24.)*71.)-.5)*.028;
 }
}
