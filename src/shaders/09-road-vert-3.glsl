)*7.6;
      p.x+=sign(roadData)*outward;
#endif
      ivec2 texel=ivec2(2*(row%256),row/256);
      vec4 tracks=texelFetch(roadProfile,texel,0);
      vec4 verges=texelFetch(roadProfile,texel+ivec2(1,0),0);
      vGlade=roadData<0.?verges.z:verges.w;
      float edge=roadData<0.?verges.x:verges.y;
      vRoadData=vec4(roadData,abs(roadData)-edge,tracks.xy);
#ifdef WAVE_HORIZON
      vRoadData.xy+=vec2(sign(roadData),1.)*outward;
      vGlade+=outward;
#endif
      vWear=tracks.zw;
      vSnowPosition=p.xyz;
      if(rearWindOff){
        driftSection=vec3(1.,0.,0.);
        beamTransmission=1.;
      }else beamTransmission=underWind(p.xyz,vRoadData.x);
      gl_Position=projectionMatrix * viewMatrix * p;
#ifdef LANTERN_CURVE
          