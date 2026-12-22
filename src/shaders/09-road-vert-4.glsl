
#endif
#ifdef WAVE_HORIZON
      // The bowl begins beyond the last ordinary column. Its slope is
      // zero at the join and the far side dissolves into the sky dome.
      rimPoint=lanternProject(p.xyz);
      rimPoint.y+=amount*.030*outward*outward/(1.+.017*outward);
      gl_Position=projectionMatrix*viewMatrix*vec4(rimPoint,1.);
#endif
    }