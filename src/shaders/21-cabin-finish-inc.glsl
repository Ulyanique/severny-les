
        vec2 wetUV=.5+.5*mirrorMm/mirrorSize;
        vec4 cap=texture2D(roughnessMap,wetUV,-.37);
        vec4 traceWater=texture2D(metalnessMap,wetUV,-.28);
        vec2 slope=(cap.rg-vec2(128./255.))*2.04;
        vec3 plainMirror=texture2D(map,vMapUv).rgb;
        vec3 glassTint=diffuseColor.rgb;
        diffuseColor.rgb=vec3(0.);
      