   if(windshield&&peek<.5){
     // The tiny image inside a bead samples the actual scene. No constant
     // white sprites or light source attached to the camera.
     vec3 nearRoad=sceneRead(tex,clamp(vec2(uv.x+.037*slope.x,.45+.074*slope.y),vec2(.002),vec2(.998))).rgb;
     vec3 behind=overBody(sceneRead(tex,uv).rgb,uv);
     vec2 softUV=clamp(uv+.007*ripple,vec2(.002),vec2(.998));
     vec3 softened=overBody(sceneRead(tex,softUV).rgb,softUV);
     float smearFilm=clamp(.142*marks.x+.156*marks.y+.126*marks.z,0.,.32);
     outside=mix(outside,softened,smearFilm);
     outside*=1.-.071*state.a-.31*rim-.155*max(.0,slope.y)-.07*state.g;
     outside+=min(nearRoad,vec3(1.6))*(.245*wetSpark+.037*state.a+.036*marks.y+.016*marks.x);
     outside+=behind*(.063*marks.x+.14*marks.y+.125*marks.z);
     vec3 frostColor=min(vec3(1.65),mix(softened,nearRoad,.44)*vec3(.95,.986,1.02));
     outside=mix(outside,frostColor,state.b*.52);
     