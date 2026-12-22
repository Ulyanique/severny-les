
        #include <normal_fragment_maps>
        // Use the physical panel axes, since the reflected camera crop is
        // mirrored horizontally and has a different aspect from the panel.
        vec3 xAxis=normalize(dFdx(-vViewPosition)*dFdy(mirrorMm.y)-
                             dFdy(-vViewPosition)*dFdx(mirrorMm.y));
        vec3 yAxis=normalize(cross(normal,xAxis));
        vec3 capN=normalize(normal+slope.x*xAxis+slope.y*yAxis);
        vec3 incident=-normalize(vViewPosition);
        vec3 transmitted=refract(incident,capN,1./1.333);
        vec3 flatRay=refract(incident,normal,1./1.333);
        vec3 bend=transmitted-flatRay;
        vec2 delta=vec2(dot(bend,xAxis),dot(bend,yAxis));
        // The reflected scene is far behind the small water lens. Sample a
        // wide ray bundle so the treeline can be inverted inside the bead,
        // even at the bottom of the reflected road. All taps use the live map.
        vec2 offset=delta*vec2(-.66,2.11)/(1.+1.47*length(delta));
        vec2 samplePoint=clamp(vMapUv+offset,vec2(.002),vec2(.998));
        vec3 refracted=texture2D(map,samplePoint).rgb;
        vec3 peripheral=texture2D(map,clamp(samplePoint+.23*offset,vec2(.002),vec2(.998))).rgb;
        refracted=mix(refracted,peripheral,.22);
        float coverage=smoothstep(.014,.69,cap.a);
        float fresnelWet=.0204+.9796*pow(1.-clamp(dot(-incident,capN),0.,1.),5.);
        float edgeDistance=min(mirrorSize.x-abs(mirrorMm.x),mirrorSize.y-abs(mirrorMm.y));
        float seal=.83+.17*smoothstep(.0001,.0036,edgeDistance);
        // Deposits scatter the reflection and absorb a little more blue.
        vec3 softMirror=.25*(
          texture2D(map,vMapUv+vec2(.005,.021)).rgb+
          texture2D(map,vMapUv-vec2(.005,.021)).rgb+
          texture2D(map,vMapUv+vec2(.009,-.013)).rgb+
          texture2D(map,vMapUv-vec2(.009,-.013)).rgb);
        float deposits=clamp(.91*traceWater.r+.33*traceWater.g,0.,1.);
        vec3 stained=mix(plainMirror,softMirror,clamp(.51*traceWater.g+.24*deposits,0.,.61));
        stained*=vec3(1.)-vec3(.39,.46,.54)*deposits;
        float contact=clamp(.49*traceWater.b+.12*traceWater.a,0.,.64);
        vec3 returningRay=mix(stained,refracted*(1.-fresnelWet),coverage)
                          *glassTint*seal*(1.-contact);
        normal=capN;
        // The roughness floor broadens subpixel glints while lamp intensity,
        // angle of incidence and occlusion remain controlled by the scene.
        roughnessFactor=mix(.32,.204,cap.b);
      