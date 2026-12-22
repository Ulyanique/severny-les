
      lit=driftOverRoad(lit,P);
#ifdef WAVE_HORIZON
      float outer=smoothstep(65.,94.,abs(vRoadData.x));
      vec3 fogPoint=mix(P,rimPoint,outer);
      vec3 dome=cameraPosition+normalize(rimPoint-cameraPosition)*112.;
      vec3 haze=winterFog(vec3(0.),dome);
      lit+=base*vec3(.034,.042,.057)*outer;
      gl_FragColor=vec4(mix(winterFog(lit,fogPoint),haze,smoothstep(91.,126.,abs(vRoadData.x))),1.);
#else
      gl_FragColor=vec4(winterFog(lit,P),1.);
#endif
      #include <colorspace_fragment>
    }